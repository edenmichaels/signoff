import { describe, expect, it } from "vitest";
import { CSV_BOM, csvCell, csvFilename, csvResponse, toCsv } from "@/lib/csv-export";
import { parseCsv } from "@/lib/materials/csv";

describe("CSV export", () => {
  it("leaves plain text and numbers as they are, blanks for empty", () => {
    expect(csvCell("Coastal Signs")).toBe("Coastal Signs");
    expect(csvCell(42)).toBe("42");
    expect(csvCell(-5)).toBe("-5");
    expect(csvCell(null)).toBe("");
    expect(csvCell(undefined)).toBe("");
  });

  it("quotes commas, double quotes and new lines", () => {
    expect(csvCell("Sign Supplies, Brisbane")).toBe('"Sign Supplies, Brisbane"');
    expect(csvCell('1 "Big" St')).toBe('"1 ""Big"" St"');
    expect(csvCell("Unit 2\n4 Main Rd")).toBe('"Unit 2\n4 Main Rd"');
    expect(csvCell("a\r\nb")).toBe('"a\r\nb"');
  });

  it("stops text being run as a spreadsheet formula", () => {
    expect(csvCell("=HYPERLINK(\"http://x\")")).toBe("\"'=HYPERLINK(\"\"http://x\"\")\"");
    expect(csvCell("+61 7 3000 0000")).toBe("'+61 7 3000 0000");
    expect(csvCell("-2+3")).toBe("'-2+3");
    expect(csvCell("@SUM(A1)")).toBe("'@SUM(A1)");
    expect(csvCell("\t=1")).toBe("'\t=1");
    expect(csvCell("a=b")).toBe("a=b");
  });

  it("builds a file with a BOM and Windows line endings that reads back the same", () => {
    const csv = toCsv(["Name", "Notes"], [["Café Zoë", 'Said "yes", then\nleft'], ["Bob", null]]);
    expect(csv.startsWith(CSV_BOM)).toBe(true);
    expect(csv).toBe(`${CSV_BOM}Name,Notes\r\nCafé Zoë,"Said ""yes"", then\nleft"\r\nBob,\r\n`);
    expect(parseCsv(csv)).toEqual([
      { name: "Café Zoë", notes: 'Said "yes", then\nleft' },
      { name: "Bob", notes: "" },
    ]);
  });

  it("names the file with the date and sends it as a download", async () => {
    expect(csvFilename("customers", "2026-12-11")).toBe("signoff-customers-2026-12-11.csv");
    const res = csvResponse("x", "signoff-jobs-2026-12-11.csv");
    expect(res.headers.get("Content-Type")).toBe("text/csv; charset=utf-8");
    expect(res.headers.get("Content-Disposition")).toBe('attachment; filename="signoff-jobs-2026-12-11.csv"');
    expect(await res.text()).toBe("x");
  });
});
