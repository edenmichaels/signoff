"use client";

import { useState } from "react";
import { showPageTipsAgain } from "@/components/help";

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
