import OpenAI from 'openai';

if (!process.env.OPENAI_API_KEY) {
  // Do not throw during build; runtime endpoints will validate.
  console.warn('OPENAI_API_KEY not set. API endpoints will fail until provided.');
}

export const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export function ensureOpenAIKey() {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error('Missing OPENAI_API_KEY');
  }
}
