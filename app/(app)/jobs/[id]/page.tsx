import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getJobFormOptions } from "@/lib/data/job-options";
import { requireShop } from "@/lib/data/session";
import { JOB_STATUS_LABELS } from "@/lib/jobs/status";
import { can } from "@/lib/shops/roles";
import { createClient } from "@/lib/supabase/server";
import { updateJob } from "../actions";
import { JobForm } from "../job-form";

export const metadata: Metadata = { title: "Job" };

export default async function JobPage({ params }: PageProps<"/jobs/[id]">) {
  const { id } = await params;
  const { active } = await requireShop();
  const supabase = await createClient();
  const { data: job } = await supabase
    .from("jobs")
    .select("*, customer:customers(id, name, contact_name, phone, email), site:sites(address, notes)")
    .eq("id", id)
    .maybeSingle();
  if (!job) notFound();

  const editable = can.createJobs(active.role);
  const options = editable ? await getJobFormOptions(active.shop.id) : null;

  return (
    <main className="page">
      <div className="flex flex-col gap-1">
        <p className="font-heading font-bold text-accent">{job.job_number}</p>
        <h1 className="page-title">{job.title}</h1>
        <p>
          <span className="rounded-full bg-stone-200 px-3 py-1 text-sm font-semibold">
            {JOB_STATUS_LABELS[job.status]}
          </span>
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <section className="card flex flex-col gap-1" aria-labelledby="customer-h">
          <h2 id="customer-h" className="font-heading text-lg font-bold">
            Customer
          </h2>
          {job.customer ? (
            <>
              {can.manageCustomers(active.role) ? (
                <Link href={`/customers/${job.customer.id}`} className="font-semibold text-accent hover:underline">
                  {job.customer.name}
                </Link>
              ) : (
                <p className="font-semibold">{job.customer.name}</p>
              )}
              {job.customer.contact_name ? <p>{job.customer.contact_name}</p> : null}
              {job.customer.phone ? (
                <a href={`tel:${job.customer.phone}`} className="text-accent underline">
                  {job.customer.phone}
                </a>
              ) : null}
            </>
          ) : null}
        </section>
        <section className="card flex flex-col gap-1" aria-labelledby="site-h">
          <h2 id="site-h" className="font-heading text-lg font-bold">
            Site
          </h2>
          {job.site ? (
            <>
              <p className="font-semibold">{job.site.address}</p>
              {job.site.notes ? <p className="text-muted">{job.site.notes}</p> : null}
            </>
          ) : (
            <p className="text-muted">No site set.</p>
          )}
        </section>
      </div>

      {editable && options ? (
        <section aria-labelledby="edit-h" className="flex flex-col gap-3">
          <h2 id="edit-h" className="font-heading text-xl font-bold">
            Job details
          </h2>
          <JobForm action={updateJob.bind(null, job.id)} {...options} initial={job} submitLabel="Save changes" />
        </section>
      ) : job.notes ? (
        <section className="card">
          <h2 className="font-heading text-lg font-bold">Notes</h2>
          <p className="whitespace-pre-wrap">{job.notes}</p>
        </section>
      ) : null}

      <section className="card text-muted" aria-label="Coming soon">
        Quotes, proofs, approvals, materials, orders, install and photos will appear here in later
        phases.
      </section>
    </main>
  );
}
