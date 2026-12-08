type LinkForReminder = {
  createdAt: string | Date;
  expiresAt: string | Date;
  revoked: boolean;
  emailedTo: string | null;
  reminderSentAt: string | Date | null;
  proofStatus: string;
};

/** One reminder, N days after the link was emailed, if the customer hasn't answered and the link still works. */
export function isReminderDue(link: LinkForReminder, reminderDays: number, now = new Date()): boolean {
  if (reminderDays <= 0) return false;
  if (!link.emailedTo || link.reminderSentAt || link.revoked) return false;
  if (link.proofStatus !== "sent") return false;
  if (new Date(link.expiresAt).getTime() <= now.getTime()) return false;
  return now.getTime() - new Date(link.createdAt).getTime() >= reminderDays * 86_400_000;
}
