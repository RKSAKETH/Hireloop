"use server";

import { z } from "zod";
import { embedText } from "@/lib/ai/embed";
import { errorStatus } from "@/lib/ai/retry";
import { runAction } from "@/lib/action";
import type { ActionResult } from "@/lib/action-result";
import { requireRole } from "@/lib/auth";
import { displayName, isMasked } from "@/lib/blind";
import { isBlindReview } from "@/lib/blind-server";
import { AppError } from "@/lib/errors";
import { logError } from "@/lib/log";
import { searchApplications, type TalentMatch } from "@/lib/vectors";

const querySchema = z
  .string()
  .trim()
  .min(3, "Describe who you are looking for")
  .max(500, "Keep the search under 500 characters");

export async function searchTalent(query: unknown): Promise<ActionResult<TalentMatch[]>> {
  return runAction("search.talent", async () => {
    const { user } = await requireRole("MANAGER");
    const text = querySchema.parse(query);

    let vector: number[];
    try {
      vector = await embedText(text, "RETRIEVAL_QUERY", Date.now() + 20_000);
    } catch (error) {
      logError("search.embed", error);
      throw new AppError(
        errorStatus(error) === 429
          ? "The AI service is rate limited. Try again in a few minutes."
          : "Search is unavailable right now. Please try again.",
        502,
      );
    }

    // The SQL restricts results to this manager's own jobs.
    const [matches, blind] = await Promise.all([
      searchApplications(user.id, vector),
      isBlindReview(),
    ]);
    return {
      ok: true,
      data: matches.map((match) => {
        const identity = { id: match.applicationId, status: match.status };
        return {
          ...match,
          candidateName: displayName(blind, identity, match.candidateName),
          headline: isMasked(blind, match.status) ? null : match.headline,
        };
      }),
    };
  });
}
