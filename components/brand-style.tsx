import { brandCss } from "@/lib/brand/colours";

/** Swaps in the shop's company colours. Renders nothing for SignOff's own colours. Values are checked hex codes only. */
export function BrandStyle({ main, highlight }: { main: string | null | undefined; highlight: string | null | undefined }) {
  const css = brandCss(main ?? null, highlight ?? null);
  return css ? <style>{css}</style> : null;
}
