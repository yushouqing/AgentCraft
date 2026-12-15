import type { ByokProvider } from '@/store/key-store';

export interface PublicProviderMeta {
  id: ByokProvider;
  label: string;
  defaultModel: string;
}

export const PUBLIC_LLM_PROVIDERS: PublicProviderMeta[] = [
  { id: 'openai', label: 'OpenAI (api.openai.com)', defaultModel: 'gpt-4o-mini' },
  { id: 'deepseek', label: 'DeepSeek (api.deepseek.com)', defaultModel: 'deepseek-chat' },
  { id: 'anthropic', label: 'Anthropic (api.anthropic.com)', defaultModel: 'claude-sonnet-4-5' },
  { id: 'gemini', label: 'Google Gemini (OpenAI 兼容)', defaultModel: 'gemini-2.5-flash' },
  { id: 'openrouter', label: 'OpenRouter (openrouter.ai)', defaultModel: 'openai/gpt-4o-mini' },
];
