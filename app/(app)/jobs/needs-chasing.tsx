import Link from "next/link";
import { HelpTip } from "@/components/help";
import { PROOF_CHASE_DAYS, QUOTED_CHASE_DAYS, type ChaseRow } from "@/lib/jobs/chasing";

const MAX_ROWS = 10;

/** Jobs waiting on the customer for too long (research gap G8). Hidden when there are none. */
export function NeedsChasing({ rows }: { rows: ChaseRow[] }) {
  if (rows.length === 0) return null;
  const more = rows.length - MAX_ROWS;
  return (
    <section className="card flex flex-col gap-2" aria-labelledby="needs-chasing">
      <div className="flex items-center gap-1.5">
        <h2 id="needs-chasing" className="font-heading text-lg font-bold">
          Needs chasing
        </h2>
        <HelpTip label="Needs chasing">Quotes unanswered {QUOTED_CHASE_DAYS}+ days and proofs unanswered {PROOF_CHASE_DAYS}+ days. Call or email the customer.</HelpTip>
      </div>
      <ul className="flex flex-col divide-y divide-stone-200 dark:divide-stone-700">
        {rows.slice(0, MAX_ROWS).map((r) => (
          <li key={r.jobId}>
            <Link href={`/jobs/${r.jobId}`} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 py-2 hover:underline">
              <span className="font-heading font-bold text-accent">{r.jobNumber}</span>
              <span className="font-semibold">{r.customerName ? `${r.customerName}: ${r.title}` : r.title}</span>
              <span className="text-muted">{r.reason}</span>
            </Link>
          </li>
        ))}
      </ul>
      {more > 0 ? <p className="text-muted">and {more} more</p> : null}
    </section>
  );
}
