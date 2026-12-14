/** Plain functions that build emails. Sending happens in lib/email. */

export type Email = { subject: string; text: string; html: string };

type ProofInfo = {
  shopName: string;
  jobNumber: string;
  jobTitle: string;
  revision: string;
  url: string;
  expiresAt: Date;
  customerName: string | null;
};

export function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

function formatDate(d: Date) {
  return new Intl.DateTimeFormat("en-AU", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(d);
}

function layout(paragraphs: string[], button?: { label: string; url: string }): string {
  const body = paragraphs.map((p) => `<p style="margin:0 0 16px">${p}</p>`).join("");
  const cta = button
    ? `<p style="margin:24px 0"><a href="${escapeHtml(button.url)}" style="background:#C2410C;color:#fff;padding:14px 22px;border-radius:8px;text-decoration:none;font-weight:bold;display:inline-block">${escapeHtml(button.label)}</a></p>
<p style="margin:0 0 16px;font-size:13px;color:#57534e">Or copy this link: ${escapeHtml(button.url)}</p>`
    : "";
  return `<!doctype html><html><body style="margin:0;padding:24px;background:#fafaf9;font-family:Arial,sans-serif;color:#1c1917;font-size:16px;line-height:1.5"><div style="max-width:560px;margin:0 auto;background:#fff;border:1px solid #e7e5e4;border-radius:12px;padding:24px">${body}${cta}</div></body></html>`;
}

export function customerProofEmail(p: ProofInfo): Email {
  const subject = `Proof to approve: ${p.jobNumber} ${p.jobTitle} (Rev ${p.revision})`;
  const greeting = p.customerName ? `Hi ${p.customerName},` : "Hi,";
  const expires = formatDate(p.expiresAt);
  const text = [
    greeting,
    "",
    `${p.shopName} has a proof ready for you to check: ${p.jobNumber} ${p.jobTitle}, Rev ${p.revision}.`,
    "Open the link to view it on your phone or computer, then approve it or tell us what to change:",
    p.url,
    "",
    `The link works until ${expires}.`,
    "",
    p.shopName,
  ].join("\n");
  const html = layout(
    [
      escapeHtml(greeting),
      `${escapeHtml(p.shopName)} has a proof ready for you to check: <strong>${escapeHtml(p.jobNumber)} ${escapeHtml(p.jobTitle)}, Rev ${escapeHtml(p.revision)}</strong>.`,
      "Open it on your phone or computer, then approve it or tell us what to change.",
      `The link works until ${escapeHtml(expires)}.`,
    ],
    { label: "View the proof", url: p.url },
  );
  return { subject, text, html };
}

export function reminderEmail(p: ProofInfo): Email {
  const subject = `Reminder: proof waiting for you (${p.jobNumber} Rev ${p.revision})`;
  const greeting = p.customerName ? `Hi ${p.customerName},` : "Hi,";
  const expires = formatDate(p.expiresAt);
  const text = [
    greeting,
    "",
    `Just a reminder that the proof for ${p.jobNumber} ${p.jobTitle} (Rev ${p.revision}) is waiting for you.`,
    "We can't start making the sign until it's approved.",
    p.url,
    "",
    `The link works until ${expires}.`,
    "",
    p.shopName,
  ].join("\n");
  const html = layout(
    [
      escapeHtml(greeting),
      `Just a reminder that the proof for <strong>${escapeHtml(p.jobNumber)} ${escapeHtml(p.jobTitle)} (Rev ${escapeHtml(p.revision)})</strong> is waiting for you.`,
      "We can't start making the sign until it's approved.",
      `The link works until ${escapeHtml(expires)}.`,
    ],
    { label: "View the proof", url: p.url },
  );
  return { subject, text, html };
}

export function shopNoticeEmail(p: {
  jobNumber: string;
  jobTitle: string;
  revision: string;
  action: "approved" | "changes_requested";
  by: string | null;
  comments: string[];
  jobUrl: string;
}): Email {
  const approved = p.action === "approved";
  const subject = approved
    ? `Approved: ${p.jobNumber} Rev ${p.revision}${p.by ? ` by ${p.by}` : ""}`
    : `Changes asked for: ${p.jobNumber} Rev ${p.revision}`;
  const lead = approved
    ? `${p.by ?? "The customer"} approved Rev ${p.revision} of ${p.jobNumber} ${p.jobTitle}. It is now locked.`
    : `${p.by ?? "The customer"} asked for changes to Rev ${p.revision} of ${p.jobNumber} ${p.jobTitle}.`;
  const text = [lead, "", ...p.comments.map((c) => `- ${c}`), ...(p.comments.length ? [""] : []), p.jobUrl].join("\n");
  const html = layout(
    [
      escapeHtml(lead),
      ...(p.comments.length ? [`<ul>${p.comments.map((c) => `<li>${escapeHtml(c)}</li>`).join("")}</ul>`] : []),
    ],
    { label: "Open the job", url: p.jobUrl },
  );
  return { subject, text, html };
}

export function customerQuoteEmail(p: Omit<ProofInfo, "revision"> & { total: string }): Email {
  const subject = `Your quote: ${p.jobNumber} ${p.jobTitle} (${p.total})`;
  const greeting = p.customerName ? `Hi ${p.customerName},` : "Hi,";
  const expires = formatDate(p.expiresAt);
  const text = [
    greeting,
    "",
    `${p.shopName} has sent you a quote for ${p.jobNumber} ${p.jobTitle}: ${p.total}.`,
    "Open the link to read it, then accept it or tell us why not:",
    p.url,
    "",
    `The link works until ${expires}.`,
    "",
    p.shopName,
  ].join("\n");
  const html = layout(
    [
      escapeHtml(greeting),
      `${escapeHtml(p.shopName)} has sent you a quote for <strong>${escapeHtml(p.jobNumber)} ${escapeHtml(p.jobTitle)}</strong>: <strong>${escapeHtml(p.total)}</strong>.`,
      "Open it on your phone or computer, then accept it or tell us why not.",
      `The link works until ${escapeHtml(expires)}.`,
    ],
    { label: "View the quote", url: p.url },
  );
  return { subject, text, html };
}

export function quoteAnsweredEmail(p: {
  jobNumber: string;
  jobTitle: string;
  total: string;
  accepted: boolean;
  by: string;
  comment: string | null;
  jobUrl: string;
}): Email {
  const subject = p.accepted ? `Quote accepted: ${p.jobNumber} by ${p.by}` : `Quote declined: ${p.jobNumber}`;
  const lead = p.accepted
    ? `${p.by} accepted the quote for ${p.jobNumber} ${p.jobTitle} (${p.total}). The job has moved to Proofing.`
    : `${p.by} declined the quote for ${p.jobNumber} ${p.jobTitle} (${p.total}).`;
  const text = [lead, ...(p.comment ? ["", `"${p.comment}"`] : []), "", p.jobUrl].join("\n");
  const html = layout([escapeHtml(lead), ...(p.comment ? [`<em>${escapeHtml(p.comment)}</em>`] : [])], {
    label: "Open the job",
    url: p.jobUrl,
  });
  return { subject, text, html };
}
