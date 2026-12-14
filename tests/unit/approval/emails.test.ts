import { describe, expect, it } from "vitest";
import { customerProofEmail, customerQuoteEmail, quoteAnsweredEmail, reminderEmail, shopNoticeEmail } from "@/lib/approval/emails";

const base = {
  shopName: "Demo Signs",
  jobNumber: "J-2026-0001",
  jobTitle: "Shopfront fascia",
  revision: "B",
  url: "https://example.test/a/abc",
  expiresAt: new Date("2026-12-22T00:00:00Z"),
  customerName: "Bean There Cafe",
};

describe("emails", () => {
  it("the proof email has the job, revision, link and expiry date", () => {
    const e = customerProofEmail(base);
    expect(e.subject).toBe("Proof to approve: J-2026-0001 Shopfront fascia (Rev B)");
    for (const part of [base.url, "Rev B", "Demo Signs", "22 Dec 2026"]) {
      expect(e.text).toContain(part);
      expect(e.html).toContain(part);
    }
  });

  it("escapes anything typed by people so it can't break the email", () => {
    const e = customerProofEmail({ ...base, jobTitle: '<script>alert("x")</script>' });
    expect(e.html).not.toContain("<script>");
    expect(e.html).toContain("&lt;script&gt;");
  });

  it("tells the shop who approved", () => {
    const e = shopNoticeEmail({ ...base, action: "approved", by: "Sam Lee", comments: [], jobUrl: "https://example.test/jobs/1" });
    expect(e.subject).toBe("Approved: J-2026-0001 Rev B by Sam Lee");
    expect(e.text).toContain("https://example.test/jobs/1");
  });

  it("tells the shop what changes were asked for", () => {
    const e = shopNoticeEmail({
      ...base,
      action: "changes_requested",
      by: null,
      comments: ["Bigger logo", "Change phone number"],
      jobUrl: "https://example.test/jobs/1",
    });
    expect(e.subject).toBe("Changes asked for: J-2026-0001 Rev B");
    expect(e.text).toContain("Bigger logo");
    expect(e.text).toContain("Change phone number");
  });

  it("the reminder links to the same proof", () => {
    const e = reminderEmail(base);
    expect(e.subject).toBe("Reminder: proof waiting for you (J-2026-0001 Rev B)");
    expect(e.text).toContain(base.url);
  });

  it("the quote email has the job, total, link and expiry date", () => {
    const { revision: _r, ...rest } = base;
    const e = customerQuoteEmail({ ...rest, url: "https://example.test/q/abc", total: "$457.82" });
    expect(e.subject).toBe("Your quote: J-2026-0001 Shopfront fascia ($457.82)");
    for (const part of ["https://example.test/q/abc", "$457.82", "Demo Signs", "22 Dec 2026"]) {
      expect(e.text).toContain(part);
      expect(e.html).toContain(part);
    }
  });

  it("tells the shop when a quote is accepted or declined, with the reason escaped", () => {
    const yes = quoteAnsweredEmail({ jobNumber: "J-1", jobTitle: "Fascia", total: "$10.00", accepted: true, by: "Sam", comment: null, jobUrl: "https://x.test/jobs/1" });
    expect(yes.subject).toBe("Quote accepted: J-1 by Sam");
    const no = quoteAnsweredEmail({ jobNumber: "J-1", jobTitle: "Fascia", total: "$10.00", accepted: false, by: "Sam", comment: "<b>too dear</b>", jobUrl: "https://x.test/jobs/1" });
    expect(no.subject).toBe("Quote declined: J-1");
    expect(no.html).toContain("&lt;b&gt;too dear");
    expect(no.text).toContain("too dear");
  });
});
