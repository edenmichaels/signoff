import { describe, expect, it } from "vitest";
import { installerJobList, isOpenForInstaller } from "@/lib/jobs/installer-list";
import { mapsUrl } from "@/lib/jobs/maps";

const job = (jobNumber: string, dueDate: string | null, status: Parameters<typeof isOpenForInstaller>[0] = "in_production") => ({
  jobNumber,
  dueDate,
  status,
});

describe("installer job list", () => {
  it("puts the soonest due date first and jobs with no date last", () => {
    const list = installerJobList([job("J-0003", null), job("J-0001", "2026-12-20"), job("J-0002", "2026-12-11")]);
    expect(list.map((j) => j.jobNumber)).toEqual(["J-0002", "J-0001", "J-0003"]);
  });

  it("keeps job-number order when due dates match", () => {
    const list = installerJobList([job("J-0010", "2026-12-11"), job("J-0009", "2026-12-11"), job("J-0012", null), job("J-0011", null)]);
    expect(list.map((j) => j.jobNumber)).toEqual(["J-0009", "J-0010", "J-0011", "J-0012"]);
  });

  it("leaves out cancelled, installed and invoiced jobs", () => {
    const list = installerJobList([
      job("J-0001", "2026-12-11", "cancelled"),
      job("J-0002", "2026-12-11", "installed"),
      job("J-0003", "2026-12-11", "invoiced"),
      job("J-0004", "2026-12-11", "approved"),
    ]);
    expect(list.map((j) => j.jobNumber)).toEqual(["J-0004"]);
  });

  it("doesn't change the list it was given", () => {
    const jobs = [job("J-0002", null), job("J-0001", "2026-12-11")];
    installerJobList(jobs);
    expect(jobs.map((j) => j.jobNumber)).toEqual(["J-0002", "J-0001"]);
  });
});

describe("maps link", () => {
  it("encodes the site address for Google Maps", () => {
    expect(mapsUrl("12 Smith St, Brisbane QLD 4000")).toBe(
      "https://www.google.com/maps/search/?api=1&query=12%20Smith%20St%2C%20Brisbane%20QLD%204000",
    );
  });

  it("tidies spaces and line breaks", () => {
    expect(mapsUrl("  Unit 3/45 King Rd\n Ipswich  ")).toBe("https://www.google.com/maps/search/?api=1&query=Unit%203%2F45%20King%20Rd%20Ipswich");
  });

  it("gives no link without an address", () => {
    expect(mapsUrl(null)).toBeNull();
    expect(mapsUrl("   ")).toBeNull();
  });
});
