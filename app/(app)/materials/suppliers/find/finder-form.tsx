"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Field, SubmitButton } from "@/components/form";
import { HelpTip, RequiredLegend } from "@/components/help";
import { FINDER_TYPES } from "@/lib/suppliers/finder";
import { findSuppliers, type FinderState } from "../../actions";

function saveLink(r: NonNullable<FinderState["results"]>[number]) {
  const q = new URLSearchParams({ osm_id: r.osmId, name: r.name });
  if (r.phone) q.set("phone", r.phone);
  if (r.email) q.set("email", r.email);
  if (r.website) q.set("website", r.website);
  if (r.address) q.set("address", r.address);
  return `/materials/suppliers/new?${q}`;
}

export function FinderForm({ defaultPostcode }: { defaultPostcode: string }) {
  const [state, action] = useActionState<FinderState, FormData>(findSuppliers, {});
  const results = state.results;
  return (
    <div className="flex flex-col gap-4">
      <form key={JSON.stringify(state.values ?? {})} action={action} className="card flex flex-col gap-4" noValidate aria-label="Find suppliers">
        <RequiredLegend />
        <div className="grid gap-4 sm:grid-cols-3">
          <Field
            name="postcode"
            label="Postcode"
            required
            inputMode="numeric"
            maxLength={4}
            state={state}
            defaultValue={state.values?.postcode ?? defaultPostcode}
            hint="Usually your shop's, e.g. 4000"
          />
          <Field name="radius_km" label="How far" state={state}>
            <select id="f-radius_km" name="radius_km" className="field" defaultValue={state.values?.radius_km ?? "25"}>
              {[5, 10, 25, 50, 100].map((km) => (
                <option key={km} value={km}>
                  Within {km} km
                </option>
              ))}
            </select>
          </Field>
          <Field name="type" label="Looking for" state={state}>
            <select id="f-type" name="type" className="field" defaultValue={state.values?.type ?? "signage"}>
              {Object.entries(FINDER_TYPES).map(([k, t]) => (
                <option key={k} value={k}>
                  {t.label}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <div>
          <SubmitButton pending="Searching the map…">Search</SubmitButton>
        </div>
      </form>

      {state.message ? (
        <p role="alert" className="rounded-lg border border-danger px-3 py-2 font-semibold text-danger">
          {state.message}
        </p>
      ) : null}

      {results || state.googleUrl ? (
        <section aria-labelledby="results-h" className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1.5">
              <h2 id="results-h" className="font-heading text-xl font-bold">
                {results ? `${results.length} found on OpenStreetMap` : "Results"}
              </h2>
              <HelpTip label="OpenStreetMap">A free public map. Not every business is on it, so try Google Maps too.</HelpTip>
            </div>
            {state.googleUrl ? (
              <a href={state.googleUrl} target="_blank" rel="noopener noreferrer" className="btn-secondary">
                Search Google Maps too ↗
              </a>
            ) : null}
          </div>
          {results && results.length ? (
            <ul className="flex flex-col gap-2">
              {results.map((r) => (
                <li key={r.osmId} className="card flex flex-wrap items-start justify-between gap-3">
                  <div className="flex flex-col gap-0.5">
                    <p className="font-semibold">
                      {r.name} <span className="font-normal text-muted">· {r.distanceKm} km</span>
                    </p>
                    {r.address ? <p className="text-sm">{r.address}</p> : null}
                    <p className="text-sm text-muted">
                      {[r.phone, r.email].filter(Boolean).join(" · ") || "No phone or email listed"}
                      {r.website ? (
                        <>
                          {" · "}
                          <a href={r.website} target="_blank" rel="noopener noreferrer" className="underline">
                            Website
                          </a>
                        </>
                      ) : null}
                    </p>
                  </div>
                  {r.saved ? (
                    <span className="font-semibold text-green-800">★ Saved</span>
                  ) : (
                    <Link href={saveLink(r)} className="btn-primary" aria-label={`Save ${r.name} as a supplier`}>
                      ☆ Save as supplier
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          ) : results ? (
            <p className="card text-muted">Nothing on OpenStreetMap for that. Try a bigger distance, or search Google Maps.</p>
          ) : null}
          <p className="text-sm text-muted">
            Found one on Google Maps? <Link href="/materials/suppliers/new" className="underline">Add it here</Link> with its phone
            and orders email.
          </p>
        </section>
      ) : null}
    </div>
  );
}
