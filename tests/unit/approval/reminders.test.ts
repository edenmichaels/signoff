import { describe, expect, it } from "vitest";
import { isReminderDue } from "@/lib/approval/reminders";

const now = new Date("2026-12-10T00:00:00Z");
const link = {
  createdAt: "2026-12-06T00:00:00Z",
  expiresAt: "2026-12-20T00:00:00Z",
  revoked: false,
  emailedTo: "sam@example.test",
  reminderSentAt: null as string | null,
  proofStatus: "sent" as const,
};

describe("customer reminders", () => {
  it("go out once the shop's number of days has passed with no answer", () => {
    expect(isReminderDue(link, 3, now)).toBe(true);
    expect(isReminderDue(link, 5, now)).toBe(false);
  });
  it("go out only once", () => {
    expect(isReminderDue({ ...link, reminderSentAt: "2026-12-09T00:00:00Z" }, 3, now)).toBe(false);
  });
  it("stop once the customer has answered, or the link is dead, or nobody was emailed", () => {
    expect(isReminderDue({ ...link, proofStatus: "approved" }, 3, now)).toBe(false);
    expect(isReminderDue({ ...link, proofStatus: "changes_requested" }, 3, now)).toBe(false);
    expect(isReminderDue({ ...link, revoked: true }, 3, now)).toBe(false);
    expect(isReminderDue({ ...link, expiresAt: "2026-12-09T00:00:00Z" }, 3, now)).toBe(false);
    expect(isReminderDue({ ...link, emailedTo: null }, 3, now)).toBe(false);
  });
  it("are off when the shop sets 0 days", () => {
    expect(isReminderDue(link, 0, now)).toBe(false);
  });
});
