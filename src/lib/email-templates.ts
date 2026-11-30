// Notification templates. They intentionally contain no resume content, scores or
// message bodies: every email only says that something happened and links to the app.

export type EmailContent = { subject: string; html: string; text: string };

export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

// Subjects are header values: strip line breaks so user text cannot add headers.
function singleLine(value: string): string {
  return value.replace(/[\r\n]+/g, " ").trim();
}

function layout(options: {
  subject: string;
  heading: string;
  lines: string[];
  actionLabel: string;
  actionUrl: string;
}): EmailContent {
  const { heading, lines, actionLabel, actionUrl } = options;
  const paragraphs = lines
    .map((line) => `<p style="margin:0 0 12px;line-height:1.6">${escapeHtml(line)}</p>`)
    .join("");
  const url = escapeHtml(actionUrl);

  const html = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:24px;background:#f4f6f6;font-family:Arial,Helvetica,sans-serif;color:#17202a">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:12px">
    <tr><td style="padding:28px">
      <p style="margin:0 0 20px;font-weight:bold;color:#0f766e">HireLoop</p>
      <h1 style="margin:0 0 16px;font-size:20px">${escapeHtml(heading)}</h1>
      ${paragraphs}
      <p style="margin:24px 0"><a href="${url}" style="display:inline-block;background:#0f766e;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:8px">${escapeHtml(actionLabel)}</a></p>
      <p style="margin:0;font-size:12px;color:#5f6b73">You received this because you have a HireLoop account.</p>
    </td></tr>
  </table>
</body>
</html>`;

  const text = [heading, "", ...lines, "", `${actionLabel}: ${actionUrl}`].join("\n");

  return { subject: singleLine(options.subject), html, text };
}

export function newApplicantEmail(input: { jobTitle: string; url: string }): EmailContent {
  return layout({
    subject: `New applicant for ${input.jobTitle}`,
    heading: "You have a new applicant",
    lines: [`Someone applied for "${input.jobTitle}". Log in to view the application.`],
    actionLabel: "Log in to view",
    actionUrl: input.url,
  });
}

export function newMessageEmail(input: { jobTitle: string; url: string }): EmailContent {
  return layout({
    subject: `New message about ${input.jobTitle}`,
    heading: "You have a new message",
    lines: [`There is a new message in your conversation about "${input.jobTitle}".`],
    actionLabel: "Log in to view",
    actionUrl: input.url,
  });
}

export function statusChangeEmail(input: { jobTitle: string; url: string }): EmailContent {
  return layout({
    subject: `Update on your application for ${input.jobTitle}`,
    heading: "Your application has an update",
    lines: [`The status of your application for "${input.jobTitle}" changed. Log in to view it.`],
    actionLabel: "Log in to view",
    actionUrl: input.url,
  });
}

export function inviteEmail(input: { jobTitle: string; url: string }): EmailContent {
  return layout({
    subject: `Interview invitation for ${input.jobTitle}`,
    heading: "You have an interview invitation",
    lines: [`You were invited to book an interview for "${input.jobTitle}".`],
    actionLabel: "Log in to view",
    actionUrl: input.url,
  });
}

export function testEmail(input: { url: string }): EmailContent {
  return layout({
    subject: "HireLoop test email",
    heading: "SMTP works",
    lines: ["This is a test message sent by the protected HireLoop test route."],
    actionLabel: "Open HireLoop",
    actionUrl: input.url,
  });
}
