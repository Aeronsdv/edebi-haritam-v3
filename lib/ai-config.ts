import { OpenRouter } from '@openrouter/sdk';

export const AI_MODELS = [
  'openai/gpt-4o-mini',
  'deepseek/deepseek-chat',
  'meta-llama/llama-3.3-70b-instruct',
  'mistralai/mistral-small-24b-instruct-2501',
  'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free',
  'minimax/minimax-m2.7:free',
  'meta-llama/llama-3.1-8b-instruct',
] as const;

export const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1/chat/completions';

export function getOpenRouterClient() {
  return new OpenRouter({
    apiKey: process.env.OPENROUTER_API_KEY,
    httpReferer: 'https://edebiharitam.com.tr',
    xTitle: 'Edebi Haritam',
  });
}
