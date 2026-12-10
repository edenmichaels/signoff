import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { HintBar } from "@/components/help";
import { getJobFormOptions } from "@/lib/data/job-options";
import { requireShop } from "@/lib/data/session";
import { can } from "@/lib/shops/roles";
import { createJob } from "../actions";
import { JobForm } from "../job-form";

export const metadata: Metadata = { title: "New job" };

export default async function NewJobPage({ searchParams }: PageProps<"/jobs/new">) {
  const { active } = await requireShop();
  if (!can.createJobs(active.role)) redirect("/jobs");
  const customer = (await searchParams).customer;
  const options = await getJobFormOptions(active.shop.id);

  return (
    <main className="page max-w-2xl">
      <h1 className="page-title">New job</h1>
      <HintBar id="job-new" next="add the quote and the proof on the job page.">
        A job is one piece of work for a customer.
      </HintBar>
      {options.customers.length === 0 ? (
        <div className="card flex flex-col items-start gap-3">
          <p>Add a customer first, then come back to create the job.</p>
          <Link href="/customers/new" className="btn-primary">
            New customer
          </Link>
        </div>
      ) : (
        <JobForm
          action={createJob}
          {...options}
          initial={{ customer_id: typeof customer === "string" ? customer : "" }}
          submitLabel="Create job"
        />
      )}
    </main>
  );
}
