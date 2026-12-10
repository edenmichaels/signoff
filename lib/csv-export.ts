/** Builds CSV files that open cleanly in Excel: quoted where needed, Windows line endings, UTF-8 BOM. */

export type CsvValue = string | number | null | undefined;

/** Byte order mark so Excel reads the file as UTF-8 and shows accents (é, ü) properly. */
export const CSV_BOM = "﻿";

/**
 * One cell. Text starting with = + - @ (or a tab / carriage return) gets a leading ' so a spreadsheet
 * shows it as text instead of running it as a formula. Numbers are left alone.
 */
export function csvCell(value: CsvValue): string {
  if (value === null || value === undefined) return "";
  let s = String(value);
  if (typeof value === "string" && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** Whole file: BOM, header row, then one row per item, each line ending in \r\n. */
export function toCsv(headers: readonly string[], rows: readonly (readonly CsvValue[])[]): string {
  return CSV_BOM + [headers, ...rows].map((r) => r.map(csvCell).join(",") + "\r\n").join("");
}

/** signoff-customers-2026-12-11.csv */
export function csvFilename(kind: string, today: string): string {
  return `signoff-${kind}-${today}.csv`;
}

/** Response that downloads the CSV instead of showing it. */
export function csvResponse(csv: string, filename: string): Response {
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
