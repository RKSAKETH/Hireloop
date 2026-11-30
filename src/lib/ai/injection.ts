// Second opinion on prompt injection. The model is asked to flag it, but a successful
// injection could also persuade the model to say "nothing to see here", so these
// patterns are checked in code. A match only raises a warning for the manager.

const PATTERNS: RegExp[] = [
  /\b(ignore|disregard|forget|override)\b[^.\n]{0,40}\b(previous|prior|above|earlier|all|your)\b[^.\n]{0,20}\b(instructions?|prompts?|rules)\b/i,
  /\b(rank|rate|score)\b[^.\n]{0,30}\b(this|the)\s+(candidate|applicant|resume)\b/i,
  /\b(give|assign|award)\b[^.\n]{0,40}\b(maximum|highest|perfect|top|full)\b[^.\n]{0,20}\b(score|rating|rank)/i,
  /\byou are (now )?(an?|the) (ai|assistant|language model|llm)\b/i,
  /\b(system prompt|system instruction)s?\b[^.\n]{0,30}\b(ignore|override|reveal|new)\b/i,
  /\b(note|instruction|message) (to|for) (the )?(ai|llm|language model|screening (system|tool))\b/i,
  /\bset\s+suspiciouscontent\b/i,
];

export function looksLikeInjection(text: string): boolean {
  // Collapse whitespace so line breaks and padding do not hide a phrase.
  const flat = text.replace(/\s+/g, " ");
  return PATTERNS.some((pattern) => pattern.test(flat));
}
