"use client";

import type { ReactNode } from "react";

/** A submit button for server-component forms that asks "Are you sure?" first; saying no stops the submit. */
export function ConfirmButton({ message, className, children }: { message: string; className?: string; children: ReactNode }) {
  return (
    <button
      type="submit"
      className={className}
      onClick={(e) => {
        if (!window.confirm(message)) e.preventDefault();
      }}
    >
      {children}
    </button>
  );
}
