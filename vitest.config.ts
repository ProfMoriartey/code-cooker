import { defineConfig } from "vitest/config";
import tsconfigPaths from "vite-tsconfig-paths";

// Unit tests always run. Database tests run when TEST_DATABASE_URL points
// at a throwaway Postgres database; its tables are reset on every run.
const testDb = process.env.TEST_DATABASE_URL;

export default defineConfig({
  plugins: [tsconfigPaths()],
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    globalSetup: ["tests/setup/push-schema.ts"],
    fileParallelism: false,
    env: {
      SKIP_ENV_VALIDATION: "1",
      DATABASE_URL: testDb ?? "postgresql://unused@localhost:1/unused",
      NEXT_PUBLIC_APP_URL: "https://detour.test",
    },
  },
});
