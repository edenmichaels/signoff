import Link from "next/link";
import { EmptyLadder } from "@/components/illustrations";
import { formatDueDate } from "@/lib/jobs/job-sheet-pdf";
import { mapsUrl } from "@/lib/jobs/maps";
import { JOB_STATUS_LABELS, type JobStatus } from "@/lib/jobs/status";
import { statusPillClass } from "@/lib/jobs/status-style";

export type InstallerJob = {
  id: string;
  jobNumber: string;
  title: string;
  status: JobStatus;
  dueDate: string | null;
  customerName: string;
  siteAddress: string | null;
};

/** The installer's jobs page: one big card per job, made for a phone. Already filtered and sorted. */
export function InstallerJobList({ jobs }: { jobs: InstallerJob[] }) {
  if (jobs.length === 0) {
    return (
      <div className="card text-center">
        <EmptyLadder className="mb-2" />
        <p className="text-lg font-semibold">No jobs assigned to you yet.</p>
        <p className="text-muted">Ask the office to assign you on the job page.</p>
      </div>
    );
  }
  return (
    <ul className="flex flex-col gap-3">
      {jobs.map((j) => {
        const directions = mapsUrl(j.siteAddress);
        return (
          <li key={j.id} className="card flex flex-col gap-2">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="font-heading font-bold text-accent">{j.jobNumber}</p>
              <span className={statusPillClass(j.status)}>{JOB_STATUS_LABELS[j.status]}</span>
            </div>
            <h2 className="font-heading text-xl font-bold">{j.title}</h2>
            <p className="font-semibold">{j.dueDate ? `Due ${formatDueDate(j.dueDate)}` : "No due date"}</p>
            {j.customerName ? <p>{j.customerName}</p> : null}
            {j.siteAddress ? (
              <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="text-muted">{j.siteAddress}</span>
                {directions ? (
                  <a href={directions} target="_blank" rel="noopener noreferrer" className="font-semibold text-accent underline">
                    Directions
                  </a>
                ) : null}
              </p>
            ) : (
              <p className="text-muted">No site set.</p>
            )}
            <Link href={`/jobs/${j.id}`} className="btn-primary min-h-14 w-full text-lg">
              Open job
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
