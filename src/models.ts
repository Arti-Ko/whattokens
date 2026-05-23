/**
 * Approximate "chars per token" ratios for popular LLMs (English/mixed text).
 * Numbers come from public benchmarks and tokenizer comparisons —
 * accuracy is roughly ±5% for English prose, more variance on code/CJK.
 *
 * Higher ratio = more characters fit per token = fewer tokens for same text.
 */

export interface ModelSpec {
  id: string;
  name: string;
  vendor: string;
  family: 'OpenAI' | 'Anthropic' | 'Google' | 'Meta' | 'Mistral' | 'DeepSeek' | 'xAI' | 'Alibaba';
  charsPerToken: number;
  contextWindow: number;
}

export const MODELS: ModelSpec[] = [
  // Anthropic — own BPE tokenizer, slightly denser tokens than GPT (more tokens per char)
  { id: 'claude-opus-4-7', name: 'Claude Opus 4.7', vendor: 'Anthropic', family: 'Anthropic', charsPerToken: 3.6, contextWindow: 1_000_000 },
  { id: 'claude-sonnet-4-6', name: 'Claude Sonnet 4.6', vendor: 'Anthropic', family: 'Anthropic', charsPerToken: 3.6, contextWindow: 1_000_000 },
  { id: 'claude-haiku-4-5', name: 'Claude Haiku 4.5', vendor: 'Anthropic', family: 'Anthropic', charsPerToken: 3.6, contextWindow: 200_000 },

  // OpenAI — o200k_base (GPT-4o / GPT-5 family) is ~12% more efficient than cl100k_base
  { id: 'gpt-5', name: 'GPT-5', vendor: 'OpenAI', family: 'OpenAI', charsPerToken: 4.5, contextWindow: 400_000 },
  { id: 'gpt-4o', name: 'GPT-4o', vendor: 'OpenAI', family: 'OpenAI', charsPerToken: 4.5, contextWindow: 128_000 },
  { id: 'o3', name: 'o3', vendor: 'OpenAI', family: 'OpenAI', charsPerToken: 4.5, contextWindow: 200_000 },
  { id: 'gpt-4-turbo', name: 'GPT-4 Turbo', vendor: 'OpenAI', family: 'OpenAI', charsPerToken: 4.0, contextWindow: 128_000 },

  // Google — SentencePiece, comparable to cl100k for English, very efficient context
  { id: 'gemini-2-5-pro', name: 'Gemini 2.5 Pro', vendor: 'Google', family: 'Google', charsPerToken: 4.1, contextWindow: 2_000_000 },
  { id: 'gemini-2-5-flash', name: 'Gemini 2.5 Flash', vendor: 'Google', family: 'Google', charsPerToken: 4.1, contextWindow: 1_000_000 },

  // Meta Llama 3+ — 128k vocab tiktoken-like
  { id: 'llama-3-3-70b', name: 'Llama 3.3 70B', vendor: 'Meta', family: 'Meta', charsPerToken: 3.9, contextWindow: 128_000 },

  // Mistral
  { id: 'mistral-large-2', name: 'Mistral Large 2', vendor: 'Mistral', family: 'Mistral', charsPerToken: 3.8, contextWindow: 128_000 },

  // DeepSeek
  { id: 'deepseek-v3', name: 'DeepSeek V3', vendor: 'DeepSeek', family: 'DeepSeek', charsPerToken: 4.2, contextWindow: 128_000 },
  { id: 'deepseek-r1', name: 'DeepSeek R1', vendor: 'DeepSeek', family: 'DeepSeek', charsPerToken: 4.2, contextWindow: 128_000 },

  // xAI
  { id: 'grok-4', name: 'Grok 4', vendor: 'xAI', family: 'xAI', charsPerToken: 4.0, contextWindow: 256_000 },

  // Alibaba
  { id: 'qwen-3', name: 'Qwen 3', vendor: 'Alibaba', family: 'Alibaba', charsPerToken: 3.9, contextWindow: 128_000 },
];

export function estimateTokens(chars: number, charsPerToken: number): number {
  return Math.ceil(chars / charsPerToken);
}

export function generalEstimate(chars: number): number {
  return Math.ceil(chars / 4);
}
