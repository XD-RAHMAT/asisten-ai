import Anthropic from '@anthropic-ai/sdk';
import OpenAI from 'openai';

export type ProviderId =
  | 'gemini'
  | 'groq'
  | 'openrouter'
  | 'anthropic'
  | 'openai'
  | 'ollama'
  | 'custom';

export type ChatHistoryItem = {
  role: 'user' | 'assistant';
  content: string;
};

export type ImageAttachment = {
  name: string;
  mimeType: 'image/png' | 'image/jpeg' | 'image/webp';
  base64: string;
};

type ProviderSpec = {
  id: ProviderId;
  label: string;
  protocol: 'anthropic' | 'gemini' | 'openai';
  defaultModel: string;
  suggestedModels: string[];
  defaultBaseUrl?: string;
  requiresApiKey: boolean;
  supportsBaseUrl: boolean;
  keyEnv: string;
  modelEnv: string;
  fallbackModelEnv?: string;
  baseUrlEnv?: string;
  keyPlaceholder: string;
  badge: string;
  hint: string;
};

export const PROVIDER_SPECS: Record<ProviderId, ProviderSpec> = {
  gemini: {
    id: 'gemini',
    label: 'Google Gemini',
    protocol: 'gemini',
    defaultModel: 'gemini-2.5-flash',
    suggestedModels: ['gemini-2.5-flash', 'gemini-2.5-pro', 'gemini-2.0-flash'],
    requiresApiKey: true,
    supportsBaseUrl: false,
    keyEnv: 'GEMINI_API_KEY',
    modelEnv: 'GEMINI_MODEL',
    keyPlaceholder: 'AIza...',
    badge: 'Gratis (Free Tier)',
    hint: 'Mendukung teks & gambar. Dapatkan API key gratis di Google AI Studio (aistudio.google.com).',
  },
  groq: {
    id: 'groq',
    label: 'Groq',
    protocol: 'openai',
    defaultModel: 'llama-3.3-70b-versatile',
    suggestedModels: [
      'llama-3.3-70b-versatile',
      'llama-3.1-8b-instant',
      'meta-llama/llama-4-scout-17b-16e-instruct',
    ],
    defaultBaseUrl: 'https://api.groq.com/openai/v1',
    requiresApiKey: true,
    supportsBaseUrl: false,
    keyEnv: 'GROQ_API_KEY',
    modelEnv: 'GROQ_MODEL',
    keyPlaceholder: 'gsk_...',
    badge: 'Gratis (Free Tier)',
    hint: 'Sangat cepat & ada tier gratis di console.groq.com. Pilih model Llama 4 Scout jika ingin mengirim gambar.',
  },
  openrouter: {
    id: 'openrouter',
    label: 'OpenRouter',
    protocol: 'openai',
    defaultModel: 'meta-llama/llama-3.3-70b-instruct:free',
    suggestedModels: [
      'meta-llama/llama-3.3-70b-instruct:free',
      'google/gemma-3-27b-it:free',
      'qwen/qwen-2.5-72b-instruct:free',
    ],
    defaultBaseUrl: 'https://openrouter.ai/api/v1',
    requiresApiKey: true,
    supportsBaseUrl: false,
    keyEnv: 'OPENROUTER_API_KEY',
    modelEnv: 'OPENROUTER_MODEL',
    keyPlaceholder: 'sk-or-...',
    badge: 'Banyak Model :free',
    hint: 'Satu key untuk banyak model (termasuk model berakhiran :free) dari openrouter.ai.',
  },
  ollama: {
    id: 'ollama',
    label: 'Ollama (Lokal)',
    protocol: 'openai',
    defaultModel: 'llama3.2',
    suggestedModels: ['llama3.2', 'qwen2.5', 'gemma3', 'llava'],
    defaultBaseUrl: 'http://localhost:11434/v1',
    requiresApiKey: false,
    supportsBaseUrl: true,
    keyEnv: 'OLLAMA_API_KEY',
    modelEnv: 'OLLAMA_MODEL',
    baseUrlEnv: 'OLLAMA_BASE_URL',
    keyPlaceholder: '(opsional, kosongkan untuk lokal)',
    badge: '100% Gratis (Lokal)',
    hint: 'Berjalan lokal di komputer Anda via Ollama tanpa API key.',
  },
  anthropic: {
    id: 'anthropic',
    label: 'Anthropic Claude',
    protocol: 'anthropic',
    defaultModel: 'claude-3-5-sonnet-20241022',
    suggestedModels: [
      'claude-sonnet-4-20250514',
      'claude-3-5-sonnet-20241022',
      'claude-3-5-haiku-20241022',
    ],
    requiresApiKey: true,
    supportsBaseUrl: true,
    keyEnv: 'ANTHROPIC_API_KEY',
    modelEnv: 'ANTHROPIC_MODEL',
    fallbackModelEnv: 'CLAUDE_MODEL',
    baseUrlEnv: 'ANTHROPIC_BASE_URL',
    keyPlaceholder: 'sk-ant-...',
    badge: 'Anthropic API',
    hint: 'Gunakan API key dari console.anthropic.com (atau isi Base URL jika memakai proxy kompatibel Anthropic).',
  },
  openai: {
    id: 'openai',
    label: 'OpenAI',
    protocol: 'openai',
    defaultModel: 'gpt-4o-mini',
    suggestedModels: ['gpt-4o-mini', 'gpt-4o', 'gpt-4.1-mini'],
    defaultBaseUrl: 'https://api.openai.com/v1',
    requiresApiKey: true,
    supportsBaseUrl: true,
    keyEnv: 'OPENAI_API_KEY',
    modelEnv: 'OPENAI_MODEL',
    baseUrlEnv: 'OPENAI_BASE_URL',
    keyPlaceholder: 'sk-...',
    badge: 'OpenAI API',
    hint: 'Gunakan API key dari platform.openai.com.',
  },
  custom: {
    id: 'custom',
    label: 'Custom (OpenAI-Compatible)',
    protocol: 'openai',
    defaultModel: 'gpt-4o-mini',
    suggestedModels: [],
    defaultBaseUrl: '',
    requiresApiKey: false,
    supportsBaseUrl: true,
    keyEnv: 'CUSTOM_API_KEY',
    modelEnv: 'CUSTOM_MODEL',
    baseUrlEnv: 'CUSTOM_BASE_URL',
    keyPlaceholder: 'API key (opsional jika endpoint lokal)',
    badge: 'Fleksibel',
    hint: 'Untuk DeepSeek, Mistral, Together, LM Studio, vLLM, atau gateway OpenAI-compatible lainnya.',
  },
};

export const PROVIDER_ORDER: ProviderId[] = [
  'gemini',
  'groq',
  'openrouter',
  'ollama',
  'anthropic',
  'openai',
  'custom',
];

export type PublicProviderInfo = {
  id: ProviderId;
  label: string;
  defaultModel: string;
  suggestedModels: string[];
  defaultBaseUrl: string;
  requiresApiKey: boolean;
  supportsBaseUrl: boolean;
  keyPlaceholder: string;
  badge: string;
  hint: string;
  hasServerKey: boolean;
  serverModel: string;
  serverBaseUrl: string;
};

export type ResolvedConfig = {
  spec: ProviderSpec;
  apiKey: string;
  model: string;
  baseUrl: string;
};

export class ProviderConfigError extends Error {
  statusCode: number;
  constructor(message: string, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
  }
}

function readEnv(name?: string): string {
  return name ? (process.env[name] || '').trim() : '';
}

export function isProviderId(value: string): value is ProviderId {
  return value in PROVIDER_SPECS;
}

/**
 * Determine the default provider from server environment variables.
 */
export function getDefaultProviderId(): ProviderId {
  const configured = readEnv('AI_PROVIDER').toLowerCase();
  if (configured && isProviderId(configured)) return configured;

  // Pick the first provider that already has an API key configured in .env.
  for (const id of PROVIDER_ORDER) {
    const spec = PROVIDER_SPECS[id];
    if (spec.requiresApiKey && readEnv(spec.keyEnv)) return id;
  }
  return 'gemini';
}

/**
 * Return public-safe provider metadata (never exposing raw API keys).
 */
export function getPublicProviders(): {
  defaultProvider: ProviderId;
  providers: PublicProviderInfo[];
} {
  const defaultProvider = getDefaultProviderId();
  const providers: PublicProviderInfo[] = PROVIDER_ORDER.map((id) => {
    const spec = PROVIDER_SPECS[id];
    const serverKey = readEnv(spec.keyEnv) || (id === defaultProvider ? readEnv('AI_API_KEY') : '');
    const serverModel =
      readEnv(spec.modelEnv) ||
      readEnv(spec.fallbackModelEnv) ||
      (id === defaultProvider ? readEnv('AI_MODEL') : '') ||
      spec.defaultModel;
    const serverBaseUrl =
      readEnv(spec.baseUrlEnv) ||
      (id === defaultProvider ? readEnv('AI_BASE_URL') : '') ||
      spec.defaultBaseUrl ||
      '';

    return {
      id: spec.id,
      label: spec.label,
      defaultModel: spec.defaultModel,
      suggestedModels: spec.suggestedModels,
      defaultBaseUrl: spec.defaultBaseUrl || '',
      requiresApiKey: spec.requiresApiKey,
      supportsBaseUrl: spec.supportsBaseUrl,
      keyPlaceholder: spec.keyPlaceholder,
      badge: spec.badge,
      hint: spec.hint,
      hasServerKey: Boolean(serverKey),
      serverModel,
      serverBaseUrl,
    };
  });

  return { defaultProvider, providers };
}

/**
 * Resolve active provider credentials and settings from request inputs and .env.
 */
export function resolveProviderConfig(input: {
  provider?: string;
  apiKey?: string;
  model?: string;
  baseUrl?: string;
}): ResolvedConfig {
  const rawProvider = (input.provider || '').trim().toLowerCase();
  const providerId: ProviderId = rawProvider
    ? isProviderId(rawProvider)
      ? rawProvider
      : (() => {
          throw new ProviderConfigError(`Provider "${rawProvider}" tidak dikenal.`);
        })()
    : getDefaultProviderId();

  const spec = PROVIDER_SPECS[providerId];
  const defaultProvider = getDefaultProviderId();

  const apiKey =
    (input.apiKey || '').trim() ||
    readEnv(spec.keyEnv) ||
    (providerId === defaultProvider ? readEnv('AI_API_KEY') : '');

  const model =
    (input.model || '').trim() ||
    readEnv(spec.modelEnv) ||
    readEnv(spec.fallbackModelEnv) ||
    (providerId === defaultProvider ? readEnv('AI_MODEL') : '') ||
    spec.defaultModel;

  const baseUrl =
    (input.baseUrl || '').trim() ||
    readEnv(spec.baseUrlEnv) ||
    (providerId === defaultProvider ? readEnv('AI_BASE_URL') : '') ||
    spec.defaultBaseUrl ||
    '';

  if (spec.requiresApiKey && !apiKey) {
    throw new ProviderConfigError(
      `API key untuk ${spec.label} belum disetel. Masukkan di Pengaturan atau isi ${spec.keyEnv} pada server/.env.`
    );
  }

  if (providerId === 'custom' && !baseUrl) {
    throw new ProviderConfigError(
      'Base URL wajib diisi untuk provider Custom (OpenAI-Compatible), misalnya http://localhost:1234/v1.'
    );
  }

  return { spec, apiKey, model, baseUrl };
}

type GenerateInput = {
  systemPrompt: string;
  history: ChatHistoryItem[];
  userText: string;
  images: ImageAttachment[];
  clientOrigin: string;
};

/**
 * Dispatch a chat completion request to the configured AI provider.
 */
export async function generateProviderReply(
  config: ResolvedConfig,
  input: GenerateInput
): Promise<string> {
  switch (config.spec.protocol) {
    case 'anthropic':
      return callAnthropic(config, input);
    case 'gemini':
      return callGemini(config, input);
    case 'openai':
      return callOpenAICompatible(config, input);
  }
}

async function callAnthropic(config: ResolvedConfig, input: GenerateInput): Promise<string> {
  const client = new Anthropic({
    apiKey: config.apiKey,
    ...(config.baseUrl ? { baseURL: config.baseUrl } : {}),
  });

  const userContent: Anthropic.MessageParam['content'] = [
    { type: 'text', text: input.userText },
    ...input.images.map((img) => ({
      type: 'image' as const,
      source: {
        type: 'base64' as const,
        media_type: img.mimeType,
        data: img.base64,
      },
    })),
  ];

  const messages: Anthropic.MessageParam[] = [
    ...input.history.map((h) => ({ role: h.role, content: h.content })),
    { role: 'user', content: userContent },
  ];

  const response = await client.messages.create({
    model: config.model,
    max_tokens: 2048,
    system: input.systemPrompt,
    messages,
  });

  const reply = response.content
    .filter((block): block is Anthropic.TextBlock => block.type === 'text')
    .map((block) => block.text)
    .join('\n')
    .trim();

  return reply || '(Tidak ada respons teks dari model.)';
}

async function callGemini(config: ResolvedConfig, input: GenerateInput): Promise<string> {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    config.model
  )}:generateContent`;

  const contents = [
    ...input.history.map((h) => ({
      role: h.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: h.content }],
    })),
    {
      role: 'user',
      parts: [
        { text: input.userText },
        ...input.images.map((img) => ({
          inlineData: {
            mimeType: img.mimeType,
            data: img.base64,
          },
        })),
      ],
    },
  ];

  const resp = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': config.apiKey,
    },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: input.systemPrompt }] },
      contents,
    }),
  });

  const data = (await resp.json().catch(() => ({}))) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    error?: { message?: string };
  };

  if (!resp.ok) {
    throw new Error(data.error?.message || `Gemini API error (${resp.status} ${resp.statusText})`);
  }

  const parts = data.candidates?.[0]?.content?.parts || [];
  const reply = parts
    .map((p) => p.text || '')
    .join('')
    .trim();

  return reply || '(Tidak ada respons teks dari model Gemini.)';
}

async function callOpenAICompatible(
  config: ResolvedConfig,
  input: GenerateInput
): Promise<string> {
  const defaultHeaders =
    config.spec.id === 'openrouter'
      ? { 'HTTP-Referer': input.clientOrigin, 'X-Title': 'Asisten AI' }
      : undefined;

  const client = new OpenAI({
    apiKey: config.apiKey || 'not-needed',
    baseURL: config.baseUrl,
    defaultHeaders,
  });

  const userParts: OpenAI.Chat.Completions.ChatCompletionContentPart[] = [
    { type: 'text', text: input.userText },
    ...input.images.map((img) => ({
      type: 'image_url' as const,
      image_url: { url: `data:${img.mimeType};base64,${img.base64}` },
    })),
  ];

  const messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
    { role: 'system', content: input.systemPrompt },
    ...input.history.map((h) => ({ role: h.role, content: h.content })),
    {
      role: 'user',
      // Send a plain string when no images are attached for widest compatibility across local/free models.
      content: input.images.length > 0 ? userParts : input.userText,
    },
  ];

  const completion = await client.chat.completions.create({
    model: config.model,
    messages,
  });

  const content = completion.choices[0]?.message?.content;
  if (typeof content === 'string') {
    return content.trim() || '(Tidak ada respons teks dari model.)';
  }
  if (Array.isArray(content)) {
    const parts = content as Array<{ text?: string }>;
    return (
      parts
        .map((p) => p.text || '')
        .join('')
        .trim() || '(Tidak ada respons teks dari model.)'
    );
  }
  return '(Tidak ada respons teks dari model.)';
}
