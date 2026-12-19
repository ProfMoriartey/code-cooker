import { execSync } from "node:child_process";
import postgres from "postgres";

/**
 * Rebuilds the app's tables in the test database before the database tests
 * run. It starts from an empty schema, so drizzle-kit never has to ask about
 * existing data.
 */
export default async function setup() {
  const url = process.env.TEST_DATABASE_URL;
  if (!url) return;
  const sql = postgres(url, { onnotice: () => undefined });
  await sql.unsafe("drop schema if exists public cascade; create schema public;");
  await sql.end();
  execSync("npx drizzle-kit push --force", {
    stdio: "pipe",
    env: { ...process.env, DATABASE_URL: url, SKIP_ENV_VALIDATION: "1" },
  });
}
