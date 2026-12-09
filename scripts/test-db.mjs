// Runs the database tests against the local Supabase (npx supabase start).
import { execSync, spawnSync } from "node:child_process";

const env = execSync("npx supabase status -o env", { encoding: "utf8" });
const values = Object.fromEntries(
  env
    .split(/\r?\n/)
    .map((line) => line.match(/^([A-Z_]+)="?(.*?)"?$/))
    .filter(Boolean)
    .map((m) => [m[1], m[2]]),
);

// `node scripts/test-db.mjs e2e` runs the browser tests; otherwise the database tests.
const e2e = process.argv[2] === "e2e";
const args = e2e
  ? ["playwright", "test", "--config", process.env.PW_DB_CONFIG ?? "playwright.db.config.ts", ...process.argv.slice(3)]
  : ["vitest", "run", "--config", "vitest.db.config.ts", ...process.argv.slice(2)];

const result = spawnSync(
  "npx",
  args,
  {
    stdio: "inherit",
    shell: process.platform === "win32",
    env: {
      ...process.env,
      SUPABASE_TEST_URL: values.API_URL,
      SUPABASE_TEST_PUBLISHABLE_KEY: values.PUBLISHABLE_KEY || values.ANON_KEY,
      SUPABASE_TEST_SECRET_KEY: values.SECRET_KEY || values.SERVICE_ROLE_KEY,
      // The app under test talks to the local Supabase too.
      NEXT_PUBLIC_SUPABASE_URL: values.API_URL,
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: values.PUBLISHABLE_KEY || values.ANON_KEY,
      SUPABASE_SECRET_KEY: values.SECRET_KEY || values.SERVICE_ROLE_KEY,
      // Emails are never sent from tests.
      RESEND_API_KEY: "",
      // The supplier finder talks to a fake map service started by the test.
      OSM_NOMINATIM_URL: "http://127.0.0.1:3299",
      OSM_OVERPASS_URL: "http://127.0.0.1:3299/overpass",
    },
  },
);
process.exit(result.status ?? 1);
