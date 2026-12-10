import { describe, expect, it } from "vitest";
import { canDeletePhotos, canTakePhotos, isJobFilePath, jobFilePath, shrinkSize, signoffStatement } from "@/lib/jobs/photos";

const SHOP = "11111111-1111-4111-8111-111111111111";
const JOB = "22222222-2222-4222-8222-222222222222";
const FILE = "33333333-3333-4333-8333-333333333333";

describe("shrinkSize", () => {
  it("shrinks a 12 MP phone photo (4032 × 3024) to 2000 on the long side", () => {
    expect(shrinkSize(4032, 3024)).toEqual({ width: 2000, height: 1500 });
  });

  it("keeps the shape of a portrait photo", () => {
    expect(shrinkSize(3024, 4032)).toEqual({ width: 1500, height: 2000 });
    expect(shrinkSize(3000, 4000, 1000)).toEqual({ width: 750, height: 1000 });
  });

  it("never enlarges a small photo", () => {
    expect(shrinkSize(1600, 1200)).toEqual({ width: 1600, height: 1200 });
    expect(shrinkSize(2000, 2000)).toEqual({ width: 2000, height: 2000 });
  });

  it("rounds to whole pixels and never goes below 1", () => {
    expect(shrinkSize(4001, 3001)).toEqual({ width: 2000, height: 1500 });
    expect(shrinkSize(20000, 3)).toEqual({ width: 2000, height: 1 });
    expect(shrinkSize(0, 100)).toEqual({ width: 1, height: 1 });
  });
});

describe("job file paths", () => {
  it("builds <shop>/<job>/<file>", () => {
    expect(jobFilePath(SHOP, JOB, `${FILE}.jpg`)).toBe(`${SHOP}/${JOB}/${FILE}.jpg`);
  });

  it("accepts only this shop's job and the right file type", () => {
    expect(isJobFilePath(`${SHOP}/${JOB}/${FILE}.jpg`, SHOP, JOB, "jpg")).toBe(true);
    expect(isJobFilePath(`${SHOP}/${JOB}/signoff-${FILE}.png`, SHOP, JOB, "png")).toBe(true);
    expect(isJobFilePath(`${SHOP}/${JOB}/${FILE}.png`, SHOP, JOB, "jpg")).toBe(false);
    expect(isJobFilePath(`${SHOP}/${FILE}/${FILE}.jpg`, SHOP, JOB, "jpg")).toBe(false);
    expect(isJobFilePath(`${SHOP}/${JOB}/../x/${FILE}.jpg`, SHOP, JOB, "jpg")).toBe(false);
    expect(isJobFilePath(`${SHOP}/${JOB}/.jpg`, SHOP, JOB, "jpg")).toBe(false);
  });
});

describe("who can do what", () => {
  it("installers take photos but only owner and office delete", () => {
    expect(canTakePhotos("installer")).toBe(true);
    expect(canTakePhotos("designer")).toBe(false);
    expect(canDeletePhotos("office")).toBe(true);
    expect(canDeletePhotos("installer")).toBe(false);
  });
});

describe("signoffStatement", () => {
  it("names the approved revision", () => {
    expect(signoffStatement("B")).toBe("Installed as per approved proof Rev B");
    expect(signoffStatement(null)).toBe("Installed as per the job sheet");
  });
});
