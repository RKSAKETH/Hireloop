"use server";

import { pdfToText } from "@/lib/ai/extract";
import { redactText } from "@/lib/ai/sanitize";
import { runAction } from "@/lib/action";
import type { ActionResult } from "@/lib/action-result";
import { requireRole } from "@/lib/auth";
import { assertManagerOwnsApplication } from "@/lib/authz";
import { isMasked } from "@/lib/blind";
import { isBlindReview } from "@/lib/blind-server";
import { findEvidence, toLines, type ResumeLine, type SkillEvidence } from "@/lib/evidence";
import { prisma } from "@/lib/prisma";
import { downloadResume } from "@/lib/storage";

export type ResumeEvidence = {
  /** False for a scanned resume, which has no text to search. */
  available: boolean;
  /** True while blind review hides the applicant: only matching lines are returned. */
  partial: boolean;
  lines: ResumeLine[];
  skills: SkillEvidence[];
};

/**
 * Where each required skill is mentioned in the resume. The file is read when asked and
 * its text is neither saved nor reused, so no extra copy of a resume exists.
 */
export async function getResumeEvidence(
  applicationId: string,
): Promise<ActionResult<ResumeEvidence>> {
  return runAction<ResumeEvidence>("review.evidence", async () => {
    const { user } = await requireRole("MANAGER");
    const owned = await assertManagerOwnsApplication(user.id, applicationId);
    const application = await prisma.application.findUniqueOrThrow({
      where: { id: owned.id },
      select: {
        status: true,
        resumePath: true,
        matchedSkills: true,
        missingSkills: true,
        candidate: { select: { fullName: true } },
      },
    });

    const required = [
      ...application.matchedSkills.map((skill) => ({ skill, matched: true })),
      ...application.missingSkills.map((skill) => ({ skill, matched: false })),
    ];
    const text = await pdfToText(await downloadResume(application.resumePath));
    let lines = toLines(text);
    if (lines.length === 0) {
      const skills = findEvidence(required, []);
      return { ok: true, data: { available: false, partial: false, lines: [], skills } };
    }

    const skills = findEvidence(required, lines);
    const masked = isMasked(await isBlindReview(), application.status);
    if (masked) {
      // Only the lines that matter, with names and contact details taken out. The rest of
      // the resume can say who wrote it.
      const wanted = new Set(skills.flatMap((item) => item.lines));
      lines = lines
        .filter((line) => wanted.has(line.n))
        .map((line) => ({ n: line.n, text: redactText(line.text, application.candidate.fullName) }))
        .filter((line) => line.text.length > 0);
    }
    return { ok: true, data: { available: true, partial: masked, lines, skills } };
  });
}
