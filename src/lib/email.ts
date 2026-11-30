import "server-only";

import nodemailer, { type Transporter } from "nodemailer";
import type { EmailContent } from "@/lib/email-templates";
import { serverEnv } from "@/lib/env";
import { logError } from "@/lib/log";

let transporter: Transporter | undefined;

// Created on first use so importing this module never opens a connection.
function getTransporter(): Transporter {
  const env = serverEnv();
  transporter ??= nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: {
      user: env.GMAIL_USER,
      // Google displays App Passwords in four groups; the spaces are not part of it.
      pass: env.GMAIL_APP_PASSWORD.replace(/\s+/g, ""),
    },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
  });
  return transporter;
}

/** Sends one notification. Never throws: a mail failure must not fail the user's action. */
export async function sendEmail(to: string, content: EmailContent): Promise<boolean> {
  try {
    const env = serverEnv();
    await getTransporter().sendMail({
      from: { name: env.EMAIL_FROM_NAME, address: env.GMAIL_USER },
      to,
      subject: content.subject,
      html: content.html,
      text: content.text,
    });
    return true;
  } catch (error) {
    logError("email", error);
    return false;
  }
}

export function appUrl(path: string): string {
  return new URL(path, serverEnv().NEXT_PUBLIC_APP_URL).toString();
}
