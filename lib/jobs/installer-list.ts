import type { JobStatus } from "./status";

/** Columns an installer still has work in. Cancelled, Installed and Invoiced jobs are done for them. */
const OPEN_FOR_INSTALLER: readonly JobStatus[] = ["enquiry", "quoted", "proofing", "approved", "in_production"];

export function isOpenForInstaller(status: JobStatus): boolean {
  return OPEN_FOR_INSTALLER.includes(status);
}

type ListJob = { status: JobStatus; dueDate: string | null; jobNumber: string };

/**
 * The installer's phone list: only open jobs, soonest due date first, jobs with no due date last.
 * Ties keep job-number order so the list doesn't jump around.
 */
export function installerJobList<T extends ListJob>(jobs: readonly T[]): T[] {
  return jobs
    .filter((j) => isOpenForInstaller(j.status))
    .sort((a, b) => {
      if (a.dueDate !== b.dueDate) {
        if (a.dueDate === null) return 1;
        if (b.dueDate === null) return -1;
        return a.dueDate.localeCompare(b.dueDate);
      }
      return a.jobNumber.localeCompare(b.jobNumber, undefined, { numeric: true });
    });
}
