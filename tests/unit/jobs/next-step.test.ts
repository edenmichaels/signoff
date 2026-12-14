import { describe, expect, it } from "vitest";
import { moveRefusedHelp, nextStep, type NextStepFacts } from "@/lib/jobs/next-step";
import { canMoveJob } from "@/lib/jobs/status";

const facts: NextStepFacts = {
  role: "office",
  hasQuote: false,
  latestProof: null,
  hasApprovedProof: false,
  materials: { total: 0, toOrder: 0 },
  waitingForDeposit: false,
};
const job = (status: Parameters<typeof nextStep>[0]["status"]) => ({ id: "j1", status });

describe("next step on the job page", () => {
  it("Enquiry with no quote: add quote lines, linked to the quote", () => {
    const step = nextStep(job("enquiry"), facts);
    expect(step?.text).toBe("Add quote lines below, then send the quote to the customer.");
    expect(step?.link?.href).toBe("/jobs/j1#quote-h");
  });

  it("Enquiry with a quote: send it and move to Quoted", () => {
    expect(nextStep(job("enquiry"), { ...facts, hasQuote: true })?.text).toMatch(/Send the quote/);
  });

  it("designers can't quote, so they wait for the office", () => {
    expect(nextStep(job("enquiry"), { ...facts, role: "designer", hasQuote: null })?.text).toMatch(/office/);
  });

  it("Quoted: wait for the customer", () => {
    expect(nextStep(job("quoted"), facts)?.text).toMatch(/Waiting for the customer to accept the quote/);
  });

  it("In production: points to the install checklist; Installed: points the office to Ready to invoice", () => {
    expect(nextStep(job("in_production"), facts)?.link?.href).toBe("/jobs/j1#checklist-h");
    expect(nextStep(job("installed"), facts)?.link?.href).toBe("/dashboard#invoice-h");
  });

  it("Proofing with no proof: start one", () => {
    const step = nextStep(job("proofing"), facts);
    expect(step?.text).toMatch(/^Start a proof/);
    expect(step?.link?.href).toBe("/jobs/j1#proofs-h");
  });

  it("Proofing with a draft: finish and send it, linked to the proof", () => {
    const step = nextStep(job("proofing"), { ...facts, latestProof: { id: "p1", revision: "A", status: "draft" } });
    expect(step?.text).toBe("Finish Rev A and send it to the customer to approve.");
    expect(step?.link?.href).toBe("/jobs/j1/proofs/p1");
  });

  it("Proofing with Rev B sent: waiting for the customer", () => {
    const step = nextStep(job("proofing"), { ...facts, latestProof: { id: "p2", revision: "B", status: "sent" } });
    expect(step?.text).toBe("Waiting for the customer to approve Rev B.");
  });

  it("Proofing with changes asked for: make a new revision", () => {
    const step = nextStep(job("proofing"), { ...facts, latestProof: { id: "p2", revision: "B", status: "changes_requested" } });
    expect(step?.text).toMatch(/New revision/);
  });

  it("Proofing with an approved proof: move to Approved on the board", () => {
    const step = nextStep(job("proofing"), {
      ...facts,
      hasApprovedProof: true,
      latestProof: { id: "p2", revision: "B", status: "approved" },
    });
    expect(step?.text).toBe("Rev B is approved. Move the job to Approved.");
    expect(step?.link?.href).toBe("/jobs");
  });

  it("Approved with no materials yet: work them out", () => {
    const step = nextStep(job("approved"), { ...facts, hasApprovedProof: true });
    expect(step?.text).toBe("Work out materials and add them to orders.");
    expect(step?.link?.href).toBe("/jobs/j1#materials-h");
    expect(step?.note).toBeUndefined();
  });

  it("Approved with 3 materials still to buy says how many", () => {
    const step = nextStep(job("approved"), { ...facts, materials: { total: 5, toOrder: 3 } });
    expect(step?.text).toBe("Add the 3 materials still to buy to orders.");
    expect(nextStep(job("approved"), { ...facts, materials: { total: 5, toOrder: 1 } })?.text).toBe(
      "Add the 1 material still to buy to orders.",
    );
  });

  it("Approved with everything ordered: move to In production", () => {
    expect(nextStep(job("approved"), { ...facts, materials: { total: 5, toOrder: 0 } })?.text).toMatch(/In production/);
  });

  it("mentions the deposit when it's unpaid", () => {
    const step = nextStep(job("approved"), { ...facts, waitingForDeposit: true });
    expect(step?.note).toMatch(/deposit hasn't been paid/);
    expect(nextStep(job("in_production"), { ...facts, waitingForDeposit: true })?.note).toMatch(/deposit/);
  });

  it("Installed: invoice it; Invoiced: nothing to do; Cancelled: how to reopen", () => {
    expect(nextStep(job("installed"), facts)?.text).toMatch(/invoice/);
    expect(nextStep(job("invoiced"), facts)).toBeNull();
    expect(nextStep(job("cancelled"), facts)?.text).toMatch(/back to Enquiry/);
  });

  it("every step is one short sentence for office staff", () => {
    const statuses = ["enquiry", "quoted", "proofing", "approved", "in_production", "installed", "cancelled"] as const;
    for (const s of statuses) {
      const text = nextStep(job(s), facts)?.text ?? "";
      expect(text.split(/\s+/).length).toBeLessThanOrEqual(20);
    }
  });
});

describe("next step for installers", () => {
  const installer = { ...facts, role: "installer" as const, hasQuote: null, materials: null };

  it("approved job with an approved proof: check it before installing", () => {
    expect(nextStep(job("approved"), { ...installer, hasApprovedProof: true })?.text).toMatch(/approved proof and job sheet/);
  });

  it("no approved proof: check with the office", () => {
    expect(nextStep(job("in_production"), installer)?.text).toMatch(/Check with the office/);
  });

  it("not ready yet before approval, nothing once installed", () => {
    expect(nextStep(job("proofing"), installer)?.text).toMatch(/Not ready to install/);
    expect(nextStep(job("installed"), installer)).toBeNull();
  });
});

describe("help when a move is refused", () => {
  it("Proofing → Approved without an approved proof says how to get one", () => {
    const refused = canMoveJob("proofing", "approved");
    expect(refused.ok).toBe(false);
    if (!refused.ok) expect(moveRefusedHelp("proofing", "approved", refused.reason)).toMatch(/send the proof/);
  });

  it("a move that skips columns lists where the job can go", () => {
    const refused = canMoveJob("enquiry", "installed");
    if (!refused.ok) expect(moveRefusedHelp("enquiry", "installed", refused.reason)).toBe("From Enquiry it can go to Quoted, Proofing or Cancelled.");
  });

  it("adds nothing to other errors", () => {
    expect(moveRefusedHelp("proofing", "approved", "Your role doesn't allow moving this job.")).toBe("");
  });
});
