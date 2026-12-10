import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireShop } from "@/lib/data/session";
import { canMeasureUp } from "@/lib/jobs/survey";
import { createClient } from "@/lib/supabase/server";
import { MeasureForm } from "./measure-form";

export const metadata: Metadata = { title: "Measure up" };

export default async function MeasurePage({ params }: PageProps<"/jobs/[id]/measure">) {
  const { id } = await params;
  const { active } = await requireShop();
  const supabase = await createClient();
  const { data: job } = await supabase.from("jobs").select("id, job_number, title, site:sites(address)").eq("id", id).maybeSingle();
  if (!job) notFound();

  return (
    <main className="page max-w-xl">
      <Link href={`/jobs/${job.id}`} className="self-start font-semibold text-accent hover:underline">
        ← {job.job_number} {job.title}
      </Link>
      <div className="flex flex-col gap-1">
        <h1 className="page-title">Measure up</h1>
        {job.site?.address ? <p className="text-muted">{job.site.address}</p> : null}
      </div>
      {canMeasureUp(active.role) ? (
        <MeasureForm jobId={job.id} units={active.shop.units} />
      ) : (
        <p className="card">Only the owner, office or the job&apos;s installer can save a site measure.</p>
      )}
    </main>
  );
}
