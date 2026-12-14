import { HelpTip } from "@/components/help";
import { checklistItems, finishBlockers } from "@/lib/installs/checklist";
import type { Role } from "@/lib/shops/roles";
import type { Enums } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";
import { ChecklistControls } from "./install-checklist-client";

const SHOWN_FOR: Enums<"job_status">[] = ["approved", "in_production", "installed", "invoiced"];

function formatWhen(iso: string) {
  return new Intl.DateTimeFormat("en-AU", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Australia/Brisbane" }).format(
    new Date(iso),
  );
}

/** On-site install checklist: tick each item, take an After photo, then "Finish install" moves the job to Installed. */
export async function InstallChecklist({ jobId, status, role }: { jobId: string; status: Enums<"job_status">; role: Role }) {
  if (!SHOWN_FOR.includes(status)) return null;
  const supabase = await createClient();
  const [{ data: row }, { count: afterPhotos }] = await Promise.all([
    supabase.from("install_checklists").select("items, finished_at").eq("job_id", jobId).maybeSingle(),
    supabase.from("job_photos").select("id", { count: "exact", head: true }).eq("job_id", jobId).eq("stage", "after"),
  ]);
  const items = checklistItems(row?.items);
  const finishedAt = row?.finished_at ?? null;

  return (
    <section aria-labelledby="checklist-h" className="flex flex-col gap-3">
      <div className="flex items-center gap-1.5">
        <h2 id="checklist-h" className="font-heading text-xl font-bold">
          Install checklist
        </h2>
        <HelpTip label="the install checklist">
          Tick each item on site. When everything is ticked and there&rsquo;s an After photo, press Finish install. The job moves to Installed,
          ready for the office to invoice.
        </HelpTip>
      </div>
      <ChecklistControls
        jobId={jobId}
        items={items.map((i) => ({ label: i.label, done: i.done, when: i.done_at ? formatWhen(i.done_at) : null }))}
        finishedAt={finishedAt ? formatWhen(finishedAt) : null}
        blockers={finishBlockers(items, afterPhotos ?? 0)}
        canTick={role !== "designer"}
        canReopen={role === "owner" || role === "office"}
      />
    </section>
  );
}
