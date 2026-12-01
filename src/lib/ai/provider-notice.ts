/**
 * Who processes resumes, for the notices shown to candidates. Reads one variable
 * directly so that public pages can be built without the server secrets.
 */
export function resumeProcessors(): string {
  return process.env.LLM_PROVIDER === "groq"
    ? "Groq's API and Google's Gemini API"
    : "Google's Gemini API";
}
