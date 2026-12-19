import { execSync } from "node:child_process";

/** Creates the app's tables in the test database before the database tests run. */
export default function setup() {
  const url = process.env.TEST_DATABASE_URL;
  if (!url) return;
  execSync("npx drizzle-kit push --force", {
    stdio: "pipe",
    env: { ...process.env, DATABASE_URL: url, SKIP_ENV_VALIDATION: "1" },
  });
}
