import type { ReactNode } from "react";
import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import { mapsUrl } from "@/lib/jobs/maps";

const TAP = "btn-secondary min-h-11 gap-1.5 px-3 text-sm";

function Tile({ label, wide, children }: { label: string; wide?: boolean; children: ReactNode }) {
  return (
    <div className={`card flex min-w-0 flex-1 flex-col gap-1 ${wide ? "basis-72" : "basis-52"}`}>
      <h2 className="text-sm font-semibold text-muted">{label}</h2>
      {children}
    </div>
  );
}

/**
 * The job's key facts in one row of tiles under the title: customer (Call / Email), the vehicle on car jobs,
 * site (Maps), due date, and for the office the quote total and deposit. Values come ready to show from the page.
 */
export function JobSummary({
  customer,
  customerHref,
  vehicle,
  site,
  noSite,
  due,
  quote,
  deposit,
  tapButtons,
}: {
  customer: { name: string; contactName: string | null; phone: string | null; email: string | null } | null;
  /** Link to the customer's page, when this person may open it. */
  customerHref: string | null;
  /** Car jobs only: the vehicle details, already in words. */
  vehicle: { makeModel: string | null; colour: string | null; rego: string | null; coverage: string | null } | null;
  site: { address: string; notes: string | null } | null;
  /** What to say when there's no site. */
  noSite: ReactNode;
  due: { date: string | null; badge: ReactNode };
  /** Office only: the quote total, already formatted. */
  quote: { total: string; complete: boolean } | null;
  /** Office only: the deposit controls, when the page shows them. */
  deposit: ReactNode;
  /** Show Call, Email and Maps here (off for installers: their on-site panel has big Call and Directions buttons). */
  tapButtons: boolean;
}) {
  const phone = tapButtons && customer?.phone ? customer.phone.replace(/[^\d+]/g, "") : "";
  const email = tapButtons ? customer?.email : null;
  const maps = tapButtons ? mapsUrl(site?.address) : null;
  return (
    <div className="flex flex-wrap gap-3">
      <Tile label="Customer">
        {customer ? (
          <>
            {customerHref ? (
              <Link href={customerHref} className="font-semibold underline underline-offset-2">
                {customer.name}
              </Link>
            ) : (
              <p className="font-semibold">{customer.name}</p>
            )}
            {customer.contactName ? <p>{customer.contactName}</p> : null}
            {customer.phone ? <p className="text-sm text-muted">{customer.phone}</p> : null}
            {phone || email ? (
              <div className="mt-1 flex flex-wrap gap-2">
                {phone ? (
                  <a href={`tel:${phone}`} className={TAP}>
                    <Phone size={18} aria-hidden />
                    Call
                  </a>
                ) : null}
                {email ? (
                  <a href={`mailto:${email}`} className={TAP}>
                    <Mail size={18} aria-hidden />
                    Email
                  </a>
                ) : null}
              </div>
            ) : null}
          </>
        ) : (
          <p className="text-muted">No customer</p>
        )}
      </Tile>
      {vehicle ? (
        <Tile label="Vehicle">
          <p className="font-semibold">{vehicle.makeModel ?? "Make and model not set yet"}</p>
          {vehicle.colour ? <p>{vehicle.colour}</p> : null}
          {vehicle.rego ? <p className="text-sm text-muted">Rego {vehicle.rego}</p> : null}
          {vehicle.coverage ? <p className="text-sm text-muted">{vehicle.coverage}</p> : null}
        </Tile>
      ) : null}
      <Tile label="Site" wide>
        {site ? (
          <>
            <p className="font-semibold">{site.address}</p>
            {site.notes ? <p className="text-sm text-muted">{site.notes}</p> : null}
            {maps ? (
              <div className="mt-1">
                <a href={maps} target="_blank" rel="noopener noreferrer" className={TAP}>
                  <MapPin size={18} aria-hidden />
                  Maps
                </a>
              </div>
            ) : null}
          </>
        ) : (
          <p className="text-muted">{noSite}</p>
        )}
      </Tile>
      <Tile label="Due">
        {due.date ? (
          <p className="flex flex-wrap items-center gap-1.5 font-semibold">
            {due.date}
            {due.badge}
          </p>
        ) : (
          <p className="text-muted">No due date</p>
        )}
      </Tile>
      {quote ? (
        <Tile label="Quote total">
          <a href="#quote-h" className="font-semibold tabular-nums underline underline-offset-2">
            {quote.total}
          </a>
          {quote.complete ? null : <p className="text-sm text-muted">Not all priced yet</p>}
        </Tile>
      ) : null}
      {deposit ? (
        <Tile label="Deposit" wide>
          {deposit}
        </Tile>
      ) : null}
    </div>
  );
}
