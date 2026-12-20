import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { formatWorkspaceContext } from '@/lib/ai';
import { AIProviderId, ChecklistItem, Dataset, Paper } from '@/lib/types';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface AskBody {
  workspaceId?: string;
  paperId?: string;
  question?: string;
  messages?: ChatMessage[];
}

const SYSTEM_PROMPT =
  'You are a concise, rigorous academic research assistant analyzing ONLY the provided workspace literature review notes and datasets. Answer exclusively using the provided workspace data. Format your answers cleanly with Markdown headings, bullet points, and bold labels where helpful. If a detail is not present in the provided notes or datasets, state clearly that it is not available in this workspace. Do not invent facts or reference papers outside this workspace.';

function sseToTextStream(
  upstreamBody: ReadableStream<Uint8Array>,
  extractText: (jsonLine: string) => string | null
): ReadableStream<Uint8Array> {
  const decoder = new TextDecoder();
  const encoder = new TextEncoder();
  let buffer = '';

  return new ReadableStream<Uint8Array>({
    async start(controller) {
      const reader = upstreamBody.getReader();
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          const lines = buffer.split(/\r?\n/);
          buffer = lines.pop() ?? '';

          for (const rawLine of lines) {
            const line = rawLine.trim();
            if (!line.startsWith('data:')) continue;
            const payload = line.slice(5).trim();
            if (!payload || payload === '[DONE]') continue;
            const text = extractText(payload);
            if (text) {
              controller.enqueue(encoder.encode(text));
            }
          }
        }

        if (buffer.trim().startsWith('data:')) {
          const payload = buffer.trim().slice(5).trim();
          if (payload && payload !== '[DONE]') {
            const text = extractText(payload);
            if (text) controller.enqueue(encoder.encode(text));
          }
        }
        controller.close();
      } catch (err) {
        controller.error(err);
      } finally {
        reader.releaseLock();
      }
    },
  });
}

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { error: 'Please sign in or register to use Ask AI.' },
        { status: 401 }
      );
    }

    const body = (await req.json()) as AskBody;
    const workspaceId = (body.workspaceId ?? '').trim();
    const paperId = (body.paperId ?? '').trim();

    const incomingMessages: ChatMessage[] = Array.isArray(body.messages)
      ? body.messages
          .filter(
            (m): m is ChatMessage =>
              (m?.role === 'user' || m?.role === 'assistant') &&
              typeof m?.content === 'string' &&
              m.content.trim().length > 0
          )
          .slice(-20)
      : body.question?.trim()
      ? [{ role: 'user', content: body.question.trim() }]
      : [];

    if (!workspaceId || incomingMessages.length === 0) {
      return NextResponse.json(
        { error: 'Workspace ID and at least one message are required.' },
        { status: 400 }
      );
    }

    // Verify workspace exists, is NOT template, and user is a member
    const { data: workspace, error: wsError } = await supabase
      .from('workspaces')
      .select('id, name, kind')
      .eq('id', workspaceId)
      .maybeSingle();

    if (wsError || !workspace) {
      return NextResponse.json(
        { error: 'Workspace not found or access denied.' },
        { status: 403 }
      );
    }

    if (workspace.kind === 'template') {
      return NextResponse.json(
        {
          error:
            'Ask AI is disabled on the Open Template. Clone it to your Personal or Team workspace first.',
        },
        { status: 403 }
      );
    }

    const { data: membership } = await supabase
      .from('workspace_members')
      .select('id')
      .eq('workspace_id', workspaceId)
      .eq('user_id', user.id)
      .maybeSingle();

    if (!membership) {
      return NextResponse.json(
        { error: 'You must be a member of this workspace to use Ask AI.' },
        { status: 403 }
      );
    }

    const { data: aiConfig, error: aiError } = await supabase
      .from('user_ai_settings')
      .select('provider, model, api_key, base_url')
      .eq('user_id', user.id)
      .maybeSingle();

    if (aiError) {
      return NextResponse.json({ error: aiError.message }, { status: 500 });
    }

    const apiKey = (aiConfig?.api_key ?? '').trim();
    const provider = (aiConfig?.provider ?? 'gemini') as AIProviderId;
    const model = (aiConfig?.model ?? '').trim();
    const baseUrl = (aiConfig?.base_url ?? '').trim().replace(/\/+$/, '');

    if (!apiKey || !model) {
      return NextResponse.json(
        {
          error:
            'No personal API key saved in your account. Open API Key settings to add one.',
        },
        { status: 400 }
      );
    }

    const papersQuery = supabase
      .from('papers')
      .select('*')
      .eq('workspace_id', workspaceId)
      .order('created_at', { ascending: false });

    const [papersRes, checklistRes, datasetsRes] = await Promise.all([
      paperId ? papersQuery.eq('id', paperId) : papersQuery,
      supabase
        .from('checklist_items')
        .select('*')
        .eq('workspace_id', workspaceId)
        .order('sort_order', { ascending: true }),
      paperId
        ? Promise.resolve({ data: [] })
        : supabase
            .from('datasets')
            .select('*')
            .eq('workspace_id', workspaceId)
            .order('name', { ascending: true }),
    ]);

    const scopedPapers = (papersRes.data ?? []) as Paper[];
    if (paperId && scopedPapers.length === 0) {
      return NextResponse.json(
        { error: 'Paper not found in this workspace.' },
        { status: 404 }
      );
    }

    const context = formatWorkspaceContext(
      workspace.name,
      workspace.kind,
      scopedPapers,
      (checklistRes.data ?? []) as ChecklistItem[],
      (datasetsRes.data ?? []) as Dataset[]
    );

    const systemWithContext = `${SYSTEM_PROMPT}\n\n---\nWORKSPACE DATA:\n${context}`;

    const streamHeaders = {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
    };

    if (provider === 'gemini') {
      const cleanModel = model.replace(/^models\//, '');
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        cleanModel
      )}:streamGenerateContent?alt=sse&key=${encodeURIComponent(apiKey)}`;

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemWithContext }] },
          contents: incomingMessages.map((m) => ({
            role: m.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: m.content }],
          })),
        }),
      });

      if (!res.ok || !res.body) {
        const data = await res.json().catch(() => ({}));
        return NextResponse.json(
          { error: data?.error?.message || 'Gemini API request failed.' },
          { status: res.status || 500 }
        );
      }

      const stream = sseToTextStream(res.body, (jsonLine) => {
        try {
          const parsed = JSON.parse(jsonLine);
          const parts = parsed?.candidates?.[0]?.content?.parts;
          if (!Array.isArray(parts)) return null;
          return parts.map((p: { text?: string }) => p.text ?? '').join('') || null;
        } catch {
          return null;
        }
      });

      return new Response(stream, { headers: streamHeaders });
    }

    if (provider === 'anthropic') {
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model,
          max_tokens: 1800,
          stream: true,
          system: systemWithContext,
          messages: incomingMessages.map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      });

      if (!res.ok || !res.body) {
        const data = await res.json().catch(() => ({}));
        return NextResponse.json(
          { error: data?.error?.message || 'Anthropic API request failed.' },
          { status: res.status || 500 }
        );
      }

      const stream = sseToTextStream(res.body, (jsonLine) => {
        try {
          const parsed = JSON.parse(jsonLine);
          if (parsed?.type === 'content_block_delta') {
            return parsed?.delta?.text ?? null;
          }
          return null;
        } catch {
          return null;
        }
      });

      return new Response(stream, { headers: streamHeaders });
    }

    let chatUrl = 'https://api.openai.com/v1/chat/completions';
    const extraHeaders: Record<string, string> = {};

    if (provider === 'openrouter') {
      chatUrl = 'https://openrouter.ai/api/v1/chat/completions';
      extraHeaders['HTTP-Referer'] = req.nextUrl.origin;
      extraHeaders['X-Title'] = 'Paper Tracker';
    } else if (provider === 'custom') {
      if (!baseUrl) {
        return NextResponse.json(
          { error: 'Base URL is required for custom OpenAI-compatible providers.' },
          { status: 400 }
        );
      }
      chatUrl = baseUrl.endsWith('/chat/completions')
        ? baseUrl
        : `${baseUrl}/chat/completions`;
    }

    const res = await fetch(chatUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
        ...extraHeaders,
      },
      body: JSON.stringify({
        model,
        stream: true,
        messages: [
          { role: 'system', content: systemWithContext },
          ...incomingMessages.map((m) => ({
            role: m.role,
            content: m.content,
          })),
        ],
      }),
    });

    if (!res.ok || !res.body) {
      const data = await res.json().catch(() => ({}));
      return NextResponse.json(
        { error: data?.error?.message || 'Provider API request failed.' },
        { status: res.status || 500 }
      );
    }

    const stream = sseToTextStream(res.body, (jsonLine) => {
      try {
        const parsed = JSON.parse(jsonLine);
        return parsed?.choices?.[0]?.delta?.content ?? null;
      } catch {
        return null;
      }
    });

    return new Response(stream, { headers: streamHeaders });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : 'Unexpected server error calling AI API.',
      },
      { status: 500 }
    );
  }
}
