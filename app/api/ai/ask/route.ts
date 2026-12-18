import { NextRequest, NextResponse } from 'next/server';
import { AIProviderId } from '@/lib/types';

interface AskBody {
  provider: AIProviderId;
  model: string;
  apiKey: string;
  baseUrl?: string;
  question: string;
  context: string;
}

const SYSTEM_PROMPT =
  'You are a concise, rigorous academic research assistant helping a researcher analyze their literature review notes. Answer strictly based on the provided paper notes when referencing them, and clearly note if something is missing from the notes.';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as Partial<AskBody>;
    const provider = body.provider;
    const model = (body.model ?? '').trim();
    const apiKey = (body.apiKey ?? '').trim();
    const baseUrl = (body.baseUrl ?? '').trim().replace(/\/+$/, '');
    const question = (body.question ?? '').trim();
    const context = (body.context ?? '').trim();

    if (!provider || !model || !apiKey || !question) {
      return NextResponse.json(
        { error: 'Provider, model, API key, and question are required.' },
        { status: 400 }
      );
    }

    const userContent = context
      ? `Literature Review Notes:\n\n${context}\n\nQuestion: ${question}`
      : question;

    if (provider === 'gemini') {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        model
      )}:generateContent?key=${encodeURIComponent(apiKey)}`;

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
          contents: [{ role: 'user', parts: [{ text: userContent }] }],
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        return NextResponse.json(
          { error: data?.error?.message || 'Gemini API request failed.' },
          { status: res.status }
        );
      }

      const answer =
        data?.candidates?.[0]?.content?.parts
          ?.map((p: { text?: string }) => p.text ?? '')
          .join('') || 'No response returned.';
      return NextResponse.json({ answer });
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
          max_tokens: 1500,
          system: SYSTEM_PROMPT,
          messages: [{ role: 'user', content: userContent }],
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        return NextResponse.json(
          { error: data?.error?.message || 'Anthropic API request failed.' },
          { status: res.status }
        );
      }

      const answer =
        data?.content
          ?.map((c: { text?: string }) => c.text ?? '')
          .join('') || 'No response returned.';
      return NextResponse.json({ answer });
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
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: userContent },
        ],
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      return NextResponse.json(
        { error: data?.error?.message || 'Provider API request failed.' },
        { status: res.status }
      );
    }

    const answer =
      data?.choices?.[0]?.message?.content || 'No response returned.';
    return NextResponse.json({ answer });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : 'Unexpected server error calling AI API.',
      },
      { status: 500 }
    );
  }
}
