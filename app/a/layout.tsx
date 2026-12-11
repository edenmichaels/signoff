import type { ReactNode } from "react";

/** The customer approval page always stays light: proofs must show their true colours on white. */
export default function ApprovalLayout({ children }: { children: ReactNode }) {
  return <div className="theme-light flex flex-1 flex-col bg-paper text-ink">{children}</div>;
}
