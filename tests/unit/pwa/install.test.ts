import { describe, expect, it } from "vitest";
import { installSteps, installWay } from "@/lib/pwa/install";
import { signoffManifest } from "@/lib/pwa/manifest";

const IPHONE_SAFARI = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1";
const IPHONE_CHROME = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0 Mobile/15E148 Safari/604.1";
const IPAD = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15";
const ANDROID = "Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36";
const WINDOWS = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";

describe("installing SignOff from the website", () => {
  it("shows nothing once it's opened from the home screen", () => {
    expect(installWay({ userAgent: IPHONE_SAFARI, standalone: true, hasPrompt: false })).toBe("installed");
    expect(installSteps("installed")).toEqual([]);
  });

  it("uses the browser's own install box when it offers one", () => {
    expect(installWay({ userAgent: ANDROID, standalone: false, hasPrompt: true })).toBe("prompt");
  });

  it("tells iPhone and iPad users to use Share, Add to Home Screen", () => {
    expect(installWay({ userAgent: IPHONE_SAFARI, standalone: false, hasPrompt: false })).toBe("ios-safari");
    expect(installWay({ userAgent: IPAD, standalone: false, hasPrompt: false, touchPoints: 5 })).toBe("ios-safari");
    expect(installWay({ userAgent: IPHONE_CHROME, standalone: false, hasPrompt: false })).toBe("ios-other");
    expect(installSteps("ios-safari").join(" ")).toContain("Add to Home Screen");
  });

  it("gives Android and computer steps", () => {
    expect(installWay({ userAgent: ANDROID, standalone: false, hasPrompt: false })).toBe("android");
    expect(installWay({ userAgent: IPAD, standalone: false, hasPrompt: false, touchPoints: 0 })).toBe("desktop");
    expect(installWay({ userAgent: WINDOWS, standalone: false, hasPrompt: false })).toBe("desktop");
    expect(installSteps("android")[1]).toContain("Install app");
  });
});

describe("app manifest", () => {
  it("opens full screen on the jobs list with an installable and a maskable icon", () => {
    const m = signoffManifest();
    expect(m).toMatchObject({ name: "SignOff", display: "standalone", start_url: "/jobs" });
    expect(m.icons?.map((i) => `${i.sizes} ${i.purpose}`)).toEqual(["192x192 any", "512x512 any", "512x512 maskable"]);
  });
});
