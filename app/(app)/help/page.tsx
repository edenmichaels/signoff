import type { Metadata } from "next";
import { HintBar } from "@/components/help";
import { InstallHelp } from "@/components/install-app";
import { ThemeChoicePicker } from "@/components/theme-choice";
import { requireShop } from "@/lib/data/session";
import { GLOSSARY } from "@/lib/help/glossary";
import { JOB_STATUS_LABELS, type JobStatus } from "@/lib/jobs/status";
import { AllTipsSwitch, PageTipsButton } from "./page-tips-button";

export const metadata: Metadata = { title: "Help" };

const STEPS: { title: string; status: JobStatus | null; who: string; what: string }[] = [
  { title: "Enquiry", status: "enquiry", who: "Office or owner", what: "Add the job: the customer, the site and what they want." },
  { title: "Quote", status: "quoted", who: "Office or owner", what: "Add quote lines for signs, materials and labour, then send the quote PDF." },
  { title: "Proof (Rev A, B…)", status: "proofing", who: "Designer", what: "Build the proof: artwork, real size, materials and a mock-up. Each round of changes is a new revision." },
  { title: "Customer approves by link", status: "approved", who: "Office or designer sends it", what: "The customer opens the link on their phone and approves or asks for changes. The approved proof is locked." },
  { title: "Materials worked out and ordered", status: null, who: "Office or owner", what: "On the job, press “Work out materials”, tick what’s in the rack, and add the rest to supplier orders." },
  { title: "Deposit (if your shop asks for one)", status: null, who: "Office or owner", what: "Mark the deposit paid on the job once the money is in the bank." },
  { title: "In production", status: "in_production", who: "Workshop", what: "Print, cut, weed and make the signs." },
  { title: "Installed", status: "installed", who: "Installer", what: "Fit the signs on site." },
  { title: "Invoiced", status: "invoiced", who: "Office or owner", what: "Send the invoice. The job is done." },
];

export default async function HelpPage() {
  await requireShop();

  return (
    <main className="page">
      <h1 className="page-title">Help</h1>
      <HintBar id="help">How SignOff works, what the words mean, and how to bring back hidden tips.</HintBar>

      <section aria-labelledby="what-h" className="flex flex-col gap-2">
        <h2 id="what-h" className="font-heading text-xl font-bold">
          What SignOff is
        </h2>
        <div className="card flex flex-col gap-1">
          <p>Quoting and proofing for sign shops.</p>
          <p>Enter a job, price it, and send the customer a proof to approve from their phone.</p>
          <p>Then work out the materials, order them, and track the job through to install.</p>
        </div>
      </section>

      <section aria-labelledby="flow-h" className="flex flex-col gap-2">
        <h2 id="flow-h" className="font-heading text-xl font-bold">
          How a job flows
        </h2>
        <p className="text-sm text-muted">The grey label is the column the job sits in on the Jobs board.</p>
        <ol className="flex flex-col gap-2">
          {STEPS.map((s, i) => (
            <li key={s.title} className="card flex gap-3">
              <span aria-hidden="true" className="font-heading text-xl font-bold text-accent">
                {i + 1}
              </span>
              <div className="flex flex-col gap-1">
                <p className="flex flex-wrap items-center gap-2 font-semibold">
                  {s.title}
                  {s.status ? <span className="rounded-full bg-stone-200 px-3 py-0.5 text-sm dark:bg-stone-700">{JOB_STATUS_LABELS[s.status]}</span> : null}
                </p>
                <p>{s.what}</p>
                <p className="text-sm text-muted">Usually: {s.who}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="words-h" className="flex flex-col gap-2">
        <h2 id="words-h" className="font-heading text-xl font-bold">
          Words we use
        </h2>
        <dl className="card flex flex-col divide-y divide-line py-1">
          {GLOSSARY.map((g) => (
            <div key={g.term} className="py-2">
              <dt className="font-semibold">{g.term}</dt>
              <dd className="text-muted">{g.meaning}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="install-h" className="flex flex-col gap-2">
        <h2 id="install-h" className="font-heading text-xl font-bold">
          SignOff on your phone
        </h2>
        <div className="card">
          <InstallHelp />
        </div>
      </section>

      <section aria-labelledby="tips-h" className="flex flex-col gap-2">
        <h2 id="tips-h" className="font-heading text-xl font-bold">
          Tips
        </h2>
        <AllTipsSwitch />
        <p>Hid an orange intro bar with ×? This brings every one back on all pages.</p>
        <PageTipsButton />
      </section>

      <section aria-labelledby="look-h" className="flex flex-col gap-2">
        <h2 id="look-h" className="font-heading text-xl font-bold">
          Light or dark
        </h2>
        <div className="card">
          <ThemeChoicePicker />
        </div>
      </section>
    </main>
  );
}
