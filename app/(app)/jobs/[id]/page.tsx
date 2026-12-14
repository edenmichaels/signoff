import type { Metadata } from "next";
import Link from "next/link";
import { Ruler } from "lucide-react";
import { notFound } from "next/navigation";
import { HelpTip } from "@/components/help";
import type { ApprovalRecordInput } from "@/lib/approval/record-pdf";
import type { JobSheetInput } from "@/lib/jobs/job-sheet-pdf";
import { depositMinor } from "@/lib/calc/deposit";
import { formatMoney } from "@/lib/calc/money";
import { getJobFormOptions } from "@/lib/data/job-options";
import { requireShop } from "@/lib/data/session";
import { isWaitingForDeposit } from "@/lib/jobs/deposit-status";
import { nextStep } from "@/lib/jobs/next-step";
import { isWrapCoverage, WRAP_COVERAGE_LABELS } from "@/lib/jobs/job-type";
import { canMeasureUp } from "@/lib/jobs/survey";
import { DUE_FLAG_CLASSES, DUE_FLAG_LABELS, dueFlag, todayInBrisbane } from "@/lib/jobs/due";
import { formatDueDate } from "@/lib/jobs/job-sheet-pdf";
import { nextRevision } from "@/lib/proofs/revision";
import { loadQuoteTotals } from "@/lib/quotes/load";
import { can } from "@/lib/shops/roles";
import { createClient } from "@/lib/supabase/server";
import { updateJob } from "../actions";
import { ApprovalRecordButton } from "./approval-record-button";
import { JobSheetButton } from "./job-sheet-button";
import { DepositControls } from "./deposit-controls";
import { InstallerBarSpacer, InstallerPanel } from "./installer-panel";
import { InstallChecklist } from "./install-checklist";
import { InstallSignoff, getInstallSignoff } from "./install-signoff";
import { JobPhotos } from "./job-photos";
import { SizeFromPhoto } from "./size-from-photo";
import { createProof } from "./proofs/actions";
import { JobForm } from "../job-form";
import { JobSteps } from "./job-steps";
import { InstallBooking } from "./install-booking";
import { JobTimeline } from "./job-timeline";
import { JobSummary } from "./job-summary";
import { MaterialsSection } from "./materials-section";
import { NextStepBar } from "./next-step-bar";
import { QuoteSection } from "./quote-section";
import { RepeatJobButton } from "./repeat-job-button";

/** What each proof status means, for the "?" under the proofs list. */
const PROOF_STATUS_TIPS = {
  draft: "Not sent yet. You can still edit it.",
  sent: "The customer has the link. It can't be edited now; make a new revision for changes.",
  changes_requested: "The customer wants changes. Start the next revision.",
  approved: "Signed off by the customer. Locked for good, so there's a fixed record of what was approved.",
  superseded: "A newer revision took over. This one's link no longer works.",
} as const;

const PROOF_STATUS_LABELS = {
  draft: "Draft",
  sent: "Sent to customer",
  changes_requested: "Changes asked for",
  approved: "Approved",
  superseded: "Replaced",
} as const;

function formatWhen(iso: string) {
  return new Intl.DateTimeFormat("en-AU", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Australia/Brisbane",
  }).format(new Date(iso));
}

export const metadata: Metadata = { title: "Job" };

export default async function JobPage({ params }: PageProps<"/jobs/[id]">) {
  const { id } = await params;
  const { active } = await requireShop();
  const supabase = await createClient();
  const editable = can.createJobs(active.role);
  const officeView = can.manageQuotes(active.role);
  // None of these depend on each other, so they load at the same time instead of one after another.
  const [{ data: job }, { data: proofs }, { data: events }, options, signoff, quoteTotals] = await Promise.all([
    supabase
      .from("jobs")
      .select("*, customer:customers(id, name, contact_name, phone, email), site:sites(address, notes)")
      .eq("id", id)
      .maybeSingle(),
    supabase
      .from("proofs")
      .select("id, revision, status, locked, created_at, artwork_width_mm, artwork_height_mm, artwork_kind, artwork_path, preview_path, pdf_path, approval_links(created_at)")
      .eq("job_id", id)
      .order("created_at", { ascending: false }),
    supabase
      .from("approval_events")
      .select("id, proof_id, action, customer_name, comment, ip, user_agent, created_at, proof:proofs!inner(revision, job_id)")
      .eq("proof.job_id", id)
      .order("created_at", { ascending: false })
      .limit(200),
    editable ? getJobFormOptions(active.shop.id) : null,
    getInstallSignoff(id),
    officeView ? loadQuoteTotals(supabase, active.shop, id) : null,
  ]);
  if (!job) notFound();

  const answers = (events ?? []).filter((e) => e.action !== "viewed");
  const views = (events ?? []).filter((e) => e.action === "viewed");
  // The approval record (owner/office): every revision the customer was sent or answered, oldest first.
  const approvalRecord: Omit<ApprovalRecordInput, "madeAt"> | null =
    officeView && answers.length > 0
      ? {
          shop: { name: active.shop.name },
          job: { number: job.job_number, title: job.title },
          customer: job.customer?.name ?? "",
          disclaimer: active.shop.proof_disclaimer,
          revisions: [...(proofs ?? [])]
            .reverse()
            .map((p) => {
              const mine = (events ?? []).filter((e) => e.proof_id === p.id).reverse();
              const sent = p.approval_links.map((l) => l.created_at).sort();
              return {
                revision: p.revision,
                sentAt: sent[0] ?? null,
                views: mine.filter((e) => e.action === "viewed").length,
                answers: mine.flatMap((e) =>
                  e.action === "viewed"
                    ? []
                    : [
                        {
                          action: e.action,
                          customerName: e.customer_name,
                          at: e.created_at,
                          ip: e.ip == null ? null : String(e.ip),
                          userAgent: e.user_agent,
                          comment: e.comment,
                        },
                      ],
                ),
              };
            })
            .filter((r) => r.sentAt !== null || r.views > 0 || r.answers.length > 0),
        }
      : null;
  // The job sheet (every role, installers too): signs from the approved proof, or else the latest one. Never prices.
  const sheetProof = proofs?.find((p) => p.status === "approved") ?? proofs?.[0] ?? null;
  const sheetImagePath =
    sheetProof?.artwork_kind === "png" || sheetProof?.artwork_kind === "jpg" ? sheetProof.artwork_path : (sheetProof?.preview_path ?? null);
  const installerView = active.role === "installer";
  // Installers open the approved proof's PDF in one tap (research gap G10).
  const approvedProof = proofs?.find((p) => p.status === "approved") ?? null;
  // Second round, also loaded together: these need the job or its proofs from above.
  const [sheetItems, sheetImageUrl, approvedProofUrl, jobMaterials] = await Promise.all([
    sheetProof
      ? supabase
          .from("sign_items")
          .select("name, width_mm, height_mm, qty, fixing, sort, sign_item_materials(material_name, coverage, colour_code, sort, created_at)")
          .eq("proof_id", sheetProof.id)
          .then((r) => r.data ?? [])
      : [],
    sheetImagePath ? supabase.storage.from("artwork").createSignedUrl(sheetImagePath, 60 * 60).then((r) => r.data?.signedUrl ?? null) : null,
    installerView && approvedProof?.pdf_path
      ? supabase.storage.from("artwork").createSignedUrl(approvedProof.pdf_path, 60 * 60).then((r) => r.data?.signedUrl ?? null)
      : null,
    // Only needed for the "Next step" on Approved jobs, so it isn't loaded otherwise.
    job.status === "approved" && can.seeMaterials(active.role)
      ? supabase
          .from("job_materials")
          .select("in_rack, order_line_id")
          .eq("job_id", job.id)
          .then((r) => r.data ?? [])
      : null,
  ]);
  const jobSheet: Omit<JobSheetInput, "image" | "madeAt"> = {
    shop: { name: active.shop.name, units: active.shop.units },
    job: {
      number: job.job_number,
      title: job.title,
      status: job.status,
      dueDate: job.due_date,
      isOutdoor: job.is_outdoor,
      isCurved: job.is_curved,
      notes: job.notes,
    },
    customer: { name: job.customer?.name ?? "", contactName: job.customer?.contact_name ?? null, phone: job.customer?.phone ?? null },
    site: job.site ? { address: job.site.address, notes: job.site.notes } : null,
    proof: sheetProof
      ? {
          revision: sheetProof.revision,
          approved: sheetProof.status === "approved",
          items: [...sheetItems]
            .sort((a, b) => a.sort - b.sort)
            .map((i) => ({
              name: i.name,
              widthMm: Number(i.width_mm),
              heightMm: Number(i.height_mm),
              qty: i.qty,
              fixing: i.fixing,
              materials: [...i.sign_item_materials]
                .sort((a, b) => a.sort - b.sort || a.created_at.localeCompare(b.created_at))
                .map((m) => ({ name: m.material_name, coverage: m.coverage, colourCode: m.colour_code })),
            })),
        }
      : null,
  };
  const jobSheetButton = <JobSheetButton input={jobSheet} imageUrl={sheetImageUrl} />;
  const quote = quoteTotals?.get(job.id);
  const depositPercent = active.shop.deposit_percent;
  const depositPaid =
    officeView && job.deposit_paid_at
      ? {
          amount: formatMoney(job.deposit_paid_amount ?? 0, active.shop.currency),
          on: new Intl.DateTimeFormat("en-AU", { day: "numeric", month: "short", year: "numeric", timeZone: "Australia/Brisbane" }).format(
            new Date(job.deposit_paid_at),
          ),
        }
      : null;
  // A recorded deposit always shows (so it can be undone); otherwise only when the shop asks for one and there's a total.
  const showDeposit = depositPaid !== null || (depositPercent > 0 && !!quote && quote.totalMinor > 0);
  const latestProof = proofs?.find((p) => p.status !== "superseded") ?? null;
  const step = nextStep(job, {
    role: active.role,
    hasQuote: officeView ? quote !== undefined : null,
    latestProof: latestProof ? { id: latestProof.id, revision: latestProof.revision, status: latestProof.status } : null,
    hasApprovedProof: approvedProof !== null,
    materials: jobMaterials
      ? { total: jobMaterials.length, toOrder: jobMaterials.filter((m) => !m.in_rack && !m.order_line_id).length }
      : null,
    waitingForDeposit: isWaitingForDeposit({
      status: job.status,
      quoteTotalMinor: quote?.totalMinor ?? null,
      depositPercent,
      depositPaidAt: job.deposit_paid_at,
    }),
  });

  const dueSoonOrLate = dueFlag(job.due_date, job.status, todayInBrisbane());

  // Booking, photos, checklist and sign-off: last for the office, first for installers on site.
  const installSection = (
    <>
      <InstallBooking jobId={job.id} installDate={job.install_date} installer={options?.people.find((p) => p.id === job.assigned_to)?.label ?? null} canBook={editable} />
      <JobPhotos jobId={job.id} shopId={active.shop.id} role={active.role} />
      <InstallChecklist jobId={job.id} status={job.status} role={active.role} />
      <InstallSignoff jobId={job.id} shopId={active.shop.id} role={active.role} signoff={signoff} approvedRevision={approvedProof?.revision ?? null} />
    </>
  );

  return (
    <main className={step ? "page pb-36 md:pb-6" : "page"}>
      <div className="flex flex-col gap-1">
        <p className="font-heading font-bold tabular-nums">{job.job_number}</p>
        <h1 className="page-title">{job.title}</h1>
      </div>

      <JobSteps
        status={job.status}
        help={
          <HelpTip label="this stage">
            Where the job is up to. Change it on the{" "}
            <Link href="/jobs" className="font-semibold text-accent underline">
              Jobs board
            </Link>
            .
          </HelpTip>
        }
      />

      <JobSummary
        customer={
          job.customer
            ? { name: job.customer.name, contactName: job.customer.contact_name, phone: job.customer.phone, email: job.customer.email }
            : null
        }
        customerHref={job.customer && can.manageCustomers(active.role) ? `/customers/${job.customer.id}` : null}
        vehicle={
          job.job_type === "vehicle"
            ? {
                makeModel: job.vehicle_make_model,
                colour: job.vehicle_colour,
                rego: job.vehicle_rego,
                coverage: isWrapCoverage(job.wrap_coverage) ? WRAP_COVERAGE_LABELS[job.wrap_coverage] : null,
              }
            : null
        }
        site={job.site ? { address: job.site.address, notes: job.site.notes } : null}
        noSite={
          <>
            No site yet.{" "}
            {editable ? (
              <>
                Add one on the customer&rsquo;s page, then pick it under{" "}
                <a href="#edit-h" className="font-semibold text-accent underline">
                  Edit job details
                </a>
                .
              </>
            ) : null}
          </>
        }
        due={{
          date: job.due_date ? formatDueDate(job.due_date) : null,
          badge: dueSoonOrLate ? <span className={DUE_FLAG_CLASSES[dueSoonOrLate]}>{DUE_FLAG_LABELS[dueSoonOrLate]}</span> : null,
        }}
        quote={quote ? { total: formatMoney(quote.totalMinor, active.shop.currency), complete: quote.complete } : null}
        deposit={
          showDeposit ? (
            <DepositControls
              jobId={job.id}
              due={`${formatMoney(depositMinor(quote?.totalMinor ?? 0, depositPercent), active.shop.currency)} (${depositPercent}%)`}
              paid={depositPaid}
            />
          ) : null
        }
        tapButtons={!installerView}
      />

      <div className="flex flex-wrap items-start gap-2">
        {installerView ? null : jobSheetButton}
        {editable ? <RepeatJobButton jobId={job.id} /> : null}
        {canMeasureUp(active.role) ? (
          <Link href={`/jobs/${job.id}/measure`} className="btn-secondary gap-2">
            <Ruler size={18} aria-hidden="true" />
            Measure up
          </Link>
        ) : null}
      </div>

      {step && !installerView ? <NextStepBar step={step} /> : null}

      {installerView ? (
        <InstallerPanel
          proofUrl={approvedProofUrl}
          siteAddress={job.site?.address ?? null}
          phone={job.customer?.phone ?? null}
          jobSheet={jobSheetButton}
          takePhoto
        />
      ) : null}

      {installerView ? installSection : null}

      <QuoteSection
        job={{
          id: job.id,
          number: job.job_number,
          title: job.title,
          customerName: job.customer?.name ?? "",
          contactName: job.customer?.contact_name ?? null,
          customerEmail: job.customer?.email ?? null,
          customerPhone: job.customer?.phone ?? null,
          siteAddress: job.site?.address ?? null,
        }}
        role={active.role}
        shop={active.shop}
      />
      {can.editProofs(active.role) ? <SizeFromPhoto /> : null}

      <section aria-labelledby="proofs-h" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <h2 id="proofs-h" className="font-heading text-xl font-bold">
              Proofs
            </h2>
            <HelpTip label="a proof">
              The drawing the customer checks and approves before you make the sign. Each round of changes gets the next
              letter: Rev A, B, C…
            </HelpTip>
          </div>
          {can.editProofs(active.role) ? (
            <div className="flex items-center gap-1.5">
              <form action={createProof.bind(null, job.id)}>
                <button type="submit" className="btn-primary">
                  {proofs && proofs.length > 0 ? `New revision (Rev ${nextRevision(proofs.map((p) => p.revision))})` : "Start a proof"}
                </button>
              </form>
              <HelpTip label={proofs && proofs.length > 0 ? "a new revision" : "Start a proof"}>
                {proofs && proofs.length > 0
                  ? "Copies the latest proof as the next letter, so you only change what the customer asked for."
                  : "Creates Rev A. Each round of changes gets the next letter: Rev B, C…"}
              </HelpTip>
            </div>
          ) : null}
        </div>
        {proofs && proofs.length > 0 ? (
          <ul className="flex flex-col gap-2">
            {proofs.map((p) => (
              <li key={p.id}>
                <Link
                  href={`/jobs/${job.id}/proofs/${p.id}`}
                  className="card flex min-h-11 flex-wrap items-center justify-between gap-2 hover:border-accent"
                >
                  <span className="font-heading text-lg font-bold">Rev {p.revision}</span>
                  <span className="text-muted">
                    {p.artwork_width_mm && p.artwork_height_mm
                      ? `${Math.round(p.artwork_width_mm)} × ${Math.round(p.artwork_height_mm)} mm`
                      : "Size not set yet: open to finish"}
                  </span>
                  <span className="rounded-full bg-stone-200 px-3 py-1 text-sm font-semibold dark:bg-stone-700">
                    {PROOF_STATUS_LABELS[p.status]}
                    {p.locked ? " (locked)" : ""}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted">
            No proofs yet.
            {can.editProofs(active.role) ? " Press \"Start a proof\" to upload the artwork and set its size." : ""}
          </p>
        )}
        {proofs && proofs.length > 0 ? (
          <div className="flex items-center gap-1.5 text-sm text-muted">
            What the statuses mean
            <HelpTip label="each proof status">
              {[...new Set(proofs.map((p) => p.status))].map((status) => (
                <span key={status} className="block">
                  <span className="font-semibold">{PROOF_STATUS_LABELS[status]}:</span> {PROOF_STATUS_TIPS[status]}
                </span>
              ))}
            </HelpTip>
          </div>
        ) : null}
      </section>

      {!installerView && (answers.length > 0 || views.length > 0) ? (
        <section aria-labelledby="history-h" className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="history-h" className="font-heading text-xl font-bold">
              Approval history
            </h2>
            {approvalRecord ? <ApprovalRecordButton input={approvalRecord} signoff={signoff} /> : null}
          </div>
          {views.length > 0 ? (
            <p className="text-muted">
              The customer has opened the proof {views.length === 1 ? "once" : `${views.length} times`}, last on{" "}
              {formatWhen(views[0].created_at)}.
            </p>
          ) : null}
          {answers.length > 0 ? (
            <ul className="flex flex-col gap-2">
              {answers.map((e) => (
                <li key={e.id} className="card flex flex-col gap-1">
                  <p className="font-semibold">
                    {e.action === "approved" ? "✓ Approved" : "Changes asked for"}: Rev {e.proof.revision}
                    {e.customer_name ? ` by ${e.customer_name}` : ""}
                  </p>
                  {e.comment ? <p>{e.comment}</p> : null}
                  <p className="text-sm text-muted">{formatWhen(e.created_at)}</p>
                </li>
              ))}
            </ul>
          ) : null}
        </section>
      ) : null}

      <MaterialsSection job={job} role={active.role} currency={active.shop.currency} />

      {installerView ? null : installSection}

      <JobTimeline jobId={job.id} shopId={active.shop.id} role={active.role} currency={active.shop.currency} />


      {editable && options ? (
        <section aria-labelledby="edit-h" className="flex flex-col gap-3">
          <h2 id="edit-h" className="font-heading text-xl font-bold">
            Edit job details
          </h2>
          <JobForm action={updateJob.bind(null, job.id)} {...options} initial={job} submitLabel="Save changes" />
        </section>
      ) : job.notes ? (
        <section className="card">
          <h2 className="font-heading text-lg font-bold">Notes</h2>
          <p className="whitespace-pre-wrap">{job.notes}</p>
        </section>
      ) : null}
      {installerView ? <InstallerBarSpacer /> : null}
    </main>
  );
}
