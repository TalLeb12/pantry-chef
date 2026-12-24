import { defineConfig } from "vitest/config";
import { loadEnv } from "vite";

export default defineConfig(({ mode }) => ({
  test: {
    environment: "node",
    include: ["shared/**/*.test.ts", "server/**/*.test.ts", "tests/**/*.test.ts"],
    // Integration tests read Supabase settings and test users from .env.
    env: loadEnv(mode, process.cwd(), ""),
    testTimeout: 20000,
  },
}));
