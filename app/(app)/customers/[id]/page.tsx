import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { HelpTip, HintBar } from "@/components/help";
import { requireShop } from "@/lib/data/session";
import { JOB_STATUS_LABELS } from "@/lib/jobs/status";
import { statusPillClass } from "@/lib/jobs/status-style";
import { createClient } from "@/lib/supabase/server";
import { addSite, updateCustomer } from "../actions";
import { CustomerForm } from "../customer-form";
import { SiteForm } from "./site-form";

export const metadata: Metadata = { title: "Customer" };

export default async function CustomerPage({ params }: PageProps<"/customers/[id]">) {
  const { id } = await params;
  await requireShop();
  const supabase = await createClient();
  const [{ data: customer }, { data: sites }, { data: jobs }] = await Promise.all([
    supabase.from("customers").select("*").eq("id", id).maybeSingle(),
    supabase.from("sites").select("*").eq("customer_id", id).order("created_at"),
    supabase
      .from("jobs")
      .select("id, job_number, title, status, due_date")
      .eq("customer_id", id)
      .order("created_at", { ascending: false }),
  ]);
  if (!customer) notFound();

  return (
    <main className="page">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="page-title">{customer.name}</h1>
        <Link href={`/jobs/new?customer=${customer.id}`} className="btn-primary">
          New job for this customer
        </Link>
      </div>
      <HintBar id="customer-detail" next="Add a site below if you haven't yet, then press New job for this customer.">
        Everything about this customer: their details, the sites where their signs go, and their jobs.
      </HintBar>

      <section aria-labelledby="details" className="flex flex-col gap-3">
        <h2 id="details" className="font-heading text-xl font-bold">
          Customer details
        </h2>
        <CustomerForm action={updateCustomer.bind(null, customer.id)} customer={customer} submitLabel="Save changes" />
      </section>

      <section aria-labelledby="sites" className="flex flex-col gap-3">
        <div className="flex items-center gap-1.5">
          <h2 id="sites" className="font-heading text-xl font-bold">
            Sites
          </h2>
          <HelpTip label="a site">
            A site is an address where signs get installed. One customer can have several, like different shops.
          </HelpTip>
        </div>
        <div className="card flex flex-col gap-4">
          {sites && sites.length > 0 ? (
            <ul className="flex flex-col divide-y divide-line">
              {sites.map((s) => (
                <li key={s.id} className="py-2">
                  <p className="font-semibold">{s.address}</p>
                  {s.notes ? <p className="text-sm text-muted">{s.notes}</p> : null}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted">No sites yet. Add the address where the signs will go, so installers know where to go.</p>
          )}
          <SiteForm action={addSite.bind(null, customer.id)} />
        </div>
      </section>

      <section aria-labelledby="jobs" className="flex flex-col gap-3">
        <h2 id="jobs" className="font-heading text-xl font-bold">
          Jobs
        </h2>
        {jobs && jobs.length > 0 ? (
          <div className="card overflow-x-auto p-0">
            <table className="table">
              <thead>
                <tr>
                  <th>Job</th>
                  <th>Title</th>
                  <th>Status</th>
                  <th>Due</th>
                </tr>
              </thead>
              <tbody>
                {jobs.map((j) => (
                  <tr key={j.id}>
                    <td>
                      <Link href={`/jobs/${j.id}`} className="font-semibold text-accent hover:underline">
                        {j.job_number}
                      </Link>
                    </td>
                    <td>{j.title}</td>
                    <td>
                      <span className={`whitespace-nowrap ${statusPillClass(j.status)}`}>{JOB_STATUS_LABELS[j.status]}</span>
                    </td>
                    <td>{j.due_date ?? ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="card text-muted">No jobs for this customer yet. Press &ldquo;New job for this customer&rdquo; to start one.</p>
        )}
      </section>
    </main>
  );
}
