// Extremely simple placeholder policy filter. Expand with proper moderation as needed.
const banned = [
  'terrorism',
  'child abuse',
  'explosive making',
  'self harm instructions'
];

export function violatesPolicy(text: string): string | null {
  const lower = text.toLowerCase();
  for (const term of banned) {
    if (lower.includes(term)) return term;
  }
  return null;
}
