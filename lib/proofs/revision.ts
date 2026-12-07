/** 0 → A, 25 → Z, 26 → AA … (like spreadsheet columns). */
export function revisionLetter(index: number): string {
  let n = index;
  let out = "";
  do {
    out = String.fromCharCode(65 + (n % 26)) + out;
    n = Math.floor(n / 26) - 1;
  } while (n >= 0);
  return out;
}

export function revisionIndex(letter: string): number {
  let n = 0;
  for (const ch of letter.toUpperCase()) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
}

export function nextRevision(existing: readonly string[]): string {
  if (existing.length === 0) return "A";
  const highest = Math.max(...existing.map(revisionIndex));
  return revisionLetter(highest + 1);
}
