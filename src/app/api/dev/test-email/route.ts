import { NextResponse } from "next/server";
import { appUrl, sendEmail } from "@/lib/email";
import { testEmail } from "@/lib/email-templates";
import { serverEnv } from "@/lib/env";
import { secretsMatch } from "@/lib/secret";

export const runtime = "nodejs";

/**
 * Proves SMTP works from the deployed environment.
 * Locked by default: it only exists while ADMIN_TEST_SECRET is set. Remove that
 * variable (or this file) before launch. The recipient is always GMAIL_USER, so the
 * route can never be used to send mail to arbitrary addresses.
 */
export async function POST(request: Request) {
  const env = serverEnv();
  const provided = request.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";

  if (!env.ADMIN_TEST_SECRET || !secretsMatch(provided, env.ADMIN_TEST_SECRET)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const sent = await sendEmail(env.GMAIL_USER, testEmail({ url: appUrl("/") }));
  return NextResponse.json({ sent }, { status: sent ? 200 : 502 });
}
