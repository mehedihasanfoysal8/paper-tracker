import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { AI_PROVIDER_PRESETS, DEFAULT_AI_SETTINGS, maskApiKey } from '@/lib/ai';
import { AIProviderId } from '@/lib/types';

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { error: 'Authentication required.' },
      { status: 401 }
    );
  }

  const { data, error } = await supabase
    .from('user_ai_settings')
    .select('provider, model, base_url, api_key')
    .eq('user_id', user.id)
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  if (!data) {
    return NextResponse.json(DEFAULT_AI_SETTINGS);
  }

  const provider = (
    data.provider in AI_PROVIDER_PRESETS ? data.provider : 'gemini'
  ) as AIProviderId;

  return NextResponse.json({
    provider,
    model: data.model || AI_PROVIDER_PRESETS[provider].defaultModel,
    baseUrl: data.base_url || '',
    hasApiKey: Boolean(data.api_key?.trim()),
    keyPreview: maskApiKey(data.api_key),
  });
}

export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { error: 'Authentication required to save your API key.' },
      { status: 401 }
    );
  }

  try {
    const body = (await req.json()) as {
      provider?: AIProviderId;
      model?: string;
      baseUrl?: string;
      apiKey?: string;
      clearKey?: boolean;
    };

    const provider: AIProviderId =
      body.provider && body.provider in AI_PROVIDER_PRESETS
        ? body.provider
        : 'gemini';
    const model =
      (body.model ?? '').trim() || AI_PROVIDER_PRESETS[provider].defaultModel;
    const baseUrl = (body.baseUrl ?? '').trim();
    const incomingKey = (body.apiKey ?? '').trim();

    const { data: existing } = await supabase
      .from('user_ai_settings')
      .select('api_key')
      .eq('user_id', user.id)
      .maybeSingle();

    const finalKey = body.clearKey
      ? ''
      : incomingKey || existing?.api_key || '';

    const { data, error } = await supabase
      .from('user_ai_settings')
      .upsert(
        {
          user_id: user.id,
          provider,
          model,
          base_url: baseUrl || null,
          api_key: finalKey,
        },
        { onConflict: 'user_id' }
      )
      .select('provider, model, base_url, api_key')
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      provider: data.provider,
      model: data.model,
      baseUrl: data.base_url || '',
      hasApiKey: Boolean(data.api_key?.trim()),
      keyPreview: maskApiKey(data.api_key),
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : 'Failed to save AI settings.',
      },
      { status: 500 }
    );
  }
}
