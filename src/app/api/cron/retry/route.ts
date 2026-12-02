import { NextResponse } from "next/server";
import { serverEnv } from "@/lib/env";
import { logError } from "@/lib/log";
import { prisma } from "@/lib/prisma";
import { claimApplication, runProcessing } from "@/lib/processing";
import { AUTO_MAX_ATTEMPTS, pickNext } from "@/lib/retry";
import { secretsMatch } from "@/lib/secret";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
// One analysis fits in a run: it keeps a margin under this limit to record the outcome.
export const maxDuration = 60;

/**
 * Called by a Vercel schedule (see vercel.json) every 15 minutes. It retries at most one
 * failed or cut-off analysis per call, so a run always finishes inside its time limit.
 * Vercel sends the CRON_SECRET as a bearer token; without it, or with the wrong one, the
 * route behaves as if it did not exist.
 */
export async function GET(request: Request) {
  const secret = serverEnv().CRON_SECRET;
  const provided = request.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
  if (!secret || !secretsMatch(provided, secret)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  try {
    const candidates = await prisma.application.findMany({
      where: {
        processingStatus: { in: ["FAILED", "PROCESSING"] },
        processingAttempts: { lt: AUTO_MAX_ATTEMPTS },
        status: { not: "WITHDRAWN" },
      },
      orderBy: { updatedAt: "asc" },
      take: 25,
      select: {
        id: true,
        processingStatus: true,
        processingAttempts: true,
        processingError: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    const next = pickNext(candidates, new Date());
    if (!next) return NextResponse.json({ checked: candidates.length, retried: null });

    // The same claim a manager's click makes, so two runs can never start the same one.
    const attempt = await claimApplication(next);
    if (attempt === null) return NextResponse.json({ checked: candidates.length, retried: null });
    await runProcessing(next, attempt);
    return NextResponse.json({ checked: candidates.length, retried: next, attempt });
  } catch (error) {
    logError("cron.retry", error);
    return NextResponse.json({ error: "The retry run failed." }, { status: 500 });
  }
}
