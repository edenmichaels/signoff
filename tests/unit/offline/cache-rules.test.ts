import { readFileSync } from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { describe, expect, it } from "vitest";
import {
  PAGE_CACHE,
  SAVED_AT_HEADER,
  STATIC_CACHE,
  classifyRequest,
  isCacheablePagePath,
  isStorableResponse,
  type OfflineRequestInfo,
  type OfflineRequestKind,
} from "@/lib/offline/cache-rules";

const ORIGIN = "https://app.signoff.test";
const JOB = "3f2b8c1e-9a4d-4e5f-8b6a-1c2d3e4f5a6b";

const cases: [string, Partial<OfflineRequestInfo>, OfflineRequestKind][] = [
  ["jobs list", { url: `${ORIGIN}/jobs` }, "page"],
  ["jobs list with filter", { url: `${ORIGIN}/jobs?view=list` }, "page"],
  ["job page", { url: `${ORIGIN}/jobs/${JOB}` }, "page"],
  ["job page upper case id", { url: `${ORIGIN}/jobs/${JOB.toUpperCase()}` }, "page"],
  ["new job form", { url: `${ORIGIN}/jobs/new` }, "ignore"],
  ["TV board", { url: `${ORIGIN}/jobs/tv` }, "ignore"],
  ["jobs CSV export", { url: `${ORIGIN}/jobs/export` }, "ignore"],
  ["proof page under a job", { url: `${ORIGIN}/jobs/${JOB}/proofs` }, "ignore"],
  ["measure page under a job", { url: `${ORIGIN}/jobs/${JOB}/measure` }, "ignore"],
  ["not a uuid", { url: `${ORIGIN}/jobs/123` }, "ignore"],
  ["customer approval page", { url: `${ORIGIN}/a/some-token` }, "ignore"],
  ["api route", { url: `${ORIGIN}/api/cron/reminders` }, "ignore"],
  ["auth callback clears (new sign-in on this device)", { url: `${ORIGIN}/auth/callback?code=x` }, "clear"],
  ["customers page", { url: `${ORIGIN}/customers` }, "ignore"],
  ["login page clears", { url: `${ORIGIN}/login` }, "clear"],
  ["login with next clears", { url: `${ORIGIN}/login?next=%2Fjobs` }, "clear"],
  ["login data request clears", { url: `${ORIGIN}/login?_rsc=abc`, mode: "cors" }, "clear"],
  ["server action post", { url: `${ORIGIN}/jobs/${JOB}`, method: "POST" }, "ignore"],
  ["in-app data request (not a page load)", { url: `${ORIGIN}/jobs/${JOB}?_rsc=abc`, mode: "cors" }, "ignore"],
  ["build file", { url: `${ORIGIN}/_next/static/chunks/app.js`, mode: "no-cors" }, "static"],
  ["build file posted", { url: `${ORIGIN}/_next/static/chunks/app.js`, method: "POST" }, "ignore"],
  ["image optimiser", { url: `${ORIGIN}/_next/image?url=x` }, "ignore"],
  ["other website jobs page", { url: "https://evil.example/jobs" }, "ignore"],
  ["signed storage link", { url: "https://abc.supabase.co/storage/v1/object/sign/proofs/a.pdf?token=x", mode: "cors" }, "ignore"],
  ["other website build file", { url: "https://cdn.example/_next/static/a.js" }, "ignore"],
  ["not a url", { url: "::nope" }, "ignore"],
];

function request(partial: Partial<OfflineRequestInfo>): OfflineRequestInfo {
  return { method: "GET", url: `${ORIGIN}/`, origin: ORIGIN, mode: "navigate", ...partial };
}

/** Loads public/sw.js with a fake worker scope so its own copy of the rules can be checked. */
function loadServiceWorker() {
  const code = readFileSync(path.join(process.cwd(), "public", "sw.js"), "utf8");
  const listeners: string[] = [];
  const context = vm.createContext({ URL, self: { addEventListener: (type: string) => listeners.push(type), location: { origin: ORIGIN } } });
  const exported = vm.runInContext(`${code}\n;({ classifyRequest, isCacheablePagePath, isStorableResponse, PAGE_CACHE, STATIC_CACHE, SAVED_AT_HEADER })`, context);
  return { ...exported, listeners };
}

describe("classifyRequest", () => {
  it.each(cases)("%s", (_name, partial, expected) => {
    expect(classifyRequest(request(partial))).toBe(expected);
  });
});

describe("isCacheablePagePath", () => {
  it("allows a trailing slash", () => {
    expect(isCacheablePagePath("/jobs/")).toBe(true);
    expect(isCacheablePagePath(`/jobs/${JOB}/`)).toBe(true);
  });
  it("rejects look-alikes", () => {
    expect(isCacheablePagePath("/jobsx")).toBe(false);
    expect(isCacheablePagePath(`/jobs/${JOB}x`)).toBe(false);
    expect(isCacheablePagePath(`/x/jobs/${JOB}`)).toBe(false);
  });
});

describe("isStorableResponse", () => {
  const good = { ok: true, status: 200, type: "basic", redirected: false, contentType: "text/html; charset=utf-8" };
  it("keeps a normal page", () => expect(isStorableResponse(good)).toBe(true));
  it("skips errors, redirects, other sites and non-HTML", () => {
    expect(isStorableResponse({ ...good, ok: false, status: 500 })).toBe(false);
    expect(isStorableResponse({ ...good, status: 203 })).toBe(false);
    expect(isStorableResponse({ ...good, redirected: true })).toBe(false);
    expect(isStorableResponse({ ...good, type: "opaqueredirect" })).toBe(false);
    expect(isStorableResponse({ ...good, type: "cors" })).toBe(false);
    expect(isStorableResponse({ ...good, contentType: "text/x-component" })).toBe(false);
    expect(isStorableResponse({ ...good, contentType: null })).toBe(false);
  });
});

describe("public/sw.js matches these rules", () => {
  const sw = loadServiceWorker();

  it("uses the same cache names and header", () => {
    expect([sw.PAGE_CACHE, sw.STATIC_CACHE, sw.SAVED_AT_HEADER]).toEqual([PAGE_CACHE, STATIC_CACHE, SAVED_AT_HEADER]);
  });

  it.each(cases)("%s", (_name, partial, expected) => {
    expect(sw.classifyRequest(request(partial))).toBe(expected);
  });

  it("stores the same responses", () => {
    const good = { ok: true, status: 200, type: "basic", redirected: false, contentType: "text/html" };
    expect(sw.isStorableResponse(good)).toBe(true);
    expect(sw.isStorableResponse({ ...good, redirected: true })).toBe(false);
    expect(sw.isStorableResponse({ ...good, type: "opaqueredirect" })).toBe(false);
  });

  it("listens for install, activate, fetch and message", () => {
    expect(sw.listeners.sort()).toEqual(["activate", "fetch", "install", "message"]);
  });
});
