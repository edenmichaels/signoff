"use client";

import { useState } from "react";
import { changeShowAllTips, showPageTipsAgain, useShowAllTips } from "@/components/help";

/** Switch for the extra "?" tips. Key tips (prices, scale, links, roles) always show. */
export function AllTipsSwitch() {
  const on = useShowAllTips();
  const [unsaved, setUnsaved] = useState(false);
  return (
    <div className="flex flex-col gap-1">
      <label className="flex min-h-11 cursor-pointer items-center gap-3 font-semibold">
        <input
          type="checkbox"
          checked={on}
          onChange={(e) => setUnsaved(!changeShowAllTips(e.target.checked))}
          className="size-5 accent-accent"
        />
        Show all tips
      </label>
      <p className="text-sm text-muted">
        Off: only the key ? tips show, next to prices, the scale, customer links and roles. On: a ? next to almost everything. Saved on this device only.
      </p>
      {unsaved ? (
        <p role="alert" className="text-sm font-semibold text-danger">
          This browser won&apos;t save the choice (private mode?). Turn private mode off to keep it.
        </p>
      ) : null}
    </div>
  );
}

export function PageTipsButton() {
  const [done, setDone] = useState<number | null>(null);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button type="button" className="btn-secondary" onClick={() => setDone(showPageTipsAgain())}>
        Show page tips again
      </button>
      <p role="status" className="text-sm text-muted">
        {done === null ? "" : done > 0 ? `Done: ${done} ${done === 1 ? "tip is" : "tips are"} back.` : "Done. All page tips are already showing."}
      </p>
    </div>
  );
}
