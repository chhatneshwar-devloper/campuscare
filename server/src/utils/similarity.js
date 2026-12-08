const STOP_WORDS = new Set([
  'the', 'is', 'at', 'which', 'on', 'a', 'an', 'and', 'or', 'in', 'to', 'of',
  'for', 'with', 'not', 'working', 'broken', 'issue', 'problem', 'please',
  'there', 'are', 'was', 'were', 'has', 'have', 'been', 'this', 'that', 'from',
  'near', 'room', 'block', 'floor', 'campus', 'very', 'since', 'days', 'hai', 'nahi',
]);

export function tokenize(text = '') {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP_WORDS.has(w));
}

export function jaccardSimilarity(tokensA, tokensB) {
  if (!tokensA.length || !tokensB.length) return 0;
  const setA = new Set(tokensA);
  const setB = new Set(tokensB);
  let intersection = 0;
  for (const t of setA) {
    if (setB.has(t)) intersection += 1;
  }
  const union = new Set([...setA, ...setB]).size;
  return union === 0 ? 0 : intersection / union;
}

export function computeComplaintSimilarity(draft, existing) {
  const draftTokens = tokenize(`${draft.title || ''} ${draft.description || ''} ${draft.building || ''}`);
  const existingTokens = tokenize(
    `${existing.title || ''} ${existing.description || ''} ${existing.building || ''}`
  );

  let score = jaccardSimilarity(draftTokens, existingTokens);

  if (draft.category && existing.category && draft.category === existing.category) {
    score += 0.2;
  }
  if (
    draft.building &&
    existing.building &&
    draft.building.trim().toLowerCase() === existing.building.trim().toLowerCase()
  ) {
    score += 0.15;
  }

  return Math.min(1, Number(score.toFixed(2)));
}
