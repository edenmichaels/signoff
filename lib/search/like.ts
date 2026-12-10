/** Escapes `\`, `%` and `_` so a typed word is matched as plain text by ilike (backslash is Postgres's default LIKE escape). */
export function escapeLike(text: string): string {
  return text.replace(/[\\%_]/g, (c) => `\\${c}`);
}

/** ilike pattern for "contains this text anywhere". */
export function containsPattern(text: string): string {
  return `%${escapeLike(text)}%`;
}

/**
 * A PostgREST `.or()` filter: any of these columns contains the text. The value is double-quoted (with `"` and `\`
 * escaped) so commas, dots and brackets someone types can't break the filter.
 */
export function ilikeAny(columns: readonly string[], text: string): string {
  const value = `"${containsPattern(text).replace(/["\\]/g, (c) => `\\${c}`)}"`;
  return columns.map((column) => `${column}.ilike.${value}`).join(",");
}
