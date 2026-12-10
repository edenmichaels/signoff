// The owner's "Get started" checklist on the jobs page. Every step ticks itself from real shop data.

export type ChecklistFacts = {
  address: string | null;
  labourRateMinor: number;
  markupPct: number;
  logoPath: string | null;
  customerCount: number;
  supplierCount: number;
  materialCount: number;
  jobCount: number;
  proofsSentCount: number;
  /** The most recently created job, so "send a proof" can link straight to it. */
  newestJobId: string | null;
};

export type ChecklistStep = { id: string; label: string; done: boolean; href: string };

export type Checklist = { steps: ChecklistStep[]; doneCount: number; total: number; allDone: boolean };

export function checklist(f: ChecklistFacts): Checklist {
  const steps: ChecklistStep[] = [
    { id: "shop-details", label: "Add your shop address", done: Boolean(f.address?.trim()), href: "/settings" },
    { id: "pricing", label: "Set your labour rate and markup", done: f.labourRateMinor > 0 && f.markupPct > 0, href: "/settings" },
    { id: "logo", label: "Upload your logo for proofs", done: Boolean(f.logoPath), href: "/settings" },
    { id: "customer", label: "Add your first customer", done: f.customerCount > 0, href: "/customers/new" },
    { id: "materials", label: "Add a supplier or material", done: f.supplierCount > 0 || f.materialCount > 0, href: "/materials" },
    { id: "job", label: "Create your first job", done: f.jobCount > 0, href: "/jobs/new" },
    { id: "proof", label: "Send your first proof to a customer", done: f.proofsSentCount > 0, href: f.newestJobId ? `/jobs/${f.newestJobId}` : "/jobs" },
  ];
  const doneCount = steps.filter((s) => s.done).length;
  return { steps, doneCount, total: steps.length, allDone: doneCount === steps.length };
}
