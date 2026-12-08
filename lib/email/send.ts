import "server-only";
import type { Email } from "@/lib/approval/emails";

export type SendResult = { sent: true } | { sent: false; reason: string };

export function emailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY);
}

/** Sends through Resend. Without RESEND_API_KEY it does nothing and says why. */
export async function sendEmail(to: string | string[], email: Email, replyTo?: string | null): Promise<SendResult> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return { sent: false, reason: "Email isn't set up yet." };
  const recipients = (Array.isArray(to) ? to : [to]).filter(Boolean);
  if (recipients.length === 0) return { sent: false, reason: "No email address." };
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM || "SignOff <onboarding@resend.dev>",
        to: recipients,
        subject: email.subject,
        text: email.text,
        html: email.html,
        ...(replyTo ? { reply_to: replyTo } : {}),
      }),
    });
    if (!res.ok) {
      const body = await res.text();
      console.error("Resend error", res.status, body);
      return { sent: false, reason: "The email service refused the email." };
    }
    return { sent: true };
  } catch (e) {
    console.error("Resend error", e);
    return { sent: false, reason: "Couldn't reach the email service." };
  }
}
