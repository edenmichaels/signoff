"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { friendlyDbError } from "@/lib/data/action-helpers";
import { requireShop } from "@/lib/data/session";
import { installDateSchema } from "@/lib/installs/calendar";
import { can } from "@/lib/shops/roles";
import { createClient } from "@/lib/supabase/server";

export type InstallBookingResult = { ok: true } | { ok: false; message: string };

const jobIdSchema = z.uuid();

/** Books the job's install day ("YYYY-MM-DD"), or takes the booking off with an empty date. Owner/office only. */
export async function bookInstall(jobId: string, date: string): Promise<InstallBookingResult> {
  const id = jobIdSchema.safeParse(jobId);
  if (!id.success) return { ok: false, message: "This job link isn't right. Go back to Jobs and open the job again." };
  const installDate = installDateSchema.safeParse(date);
  if (!installDate.success) return { ok: false, message: installDate.error.issues[0]?.message ?? "Pick a real date." };
  const { active } = await requireShop();
  if (!can.createJobs(active.role)) return { ok: false, message: "Only the owner or office can book an install day." };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("jobs")
    .update({ install_date: installDate.data })
    .eq("id", id.data)
    .eq("shop_id", active.shop.id)
    .select("id");
  if (error) return { ok: false, message: friendlyDbError(error.message) };
  if (!data.length) return { ok: false, message: "That job wasn't found. Reload the page and try again." };
  revalidatePath(`/jobs/${id.data}`);
  revalidatePath("/installs");
  return { ok: true };
}
