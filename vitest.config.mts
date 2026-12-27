import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    environment: "node",
    include: ["src/**/__tests__/*.test.ts"],
    globalSetup: ["./test/global-setup.ts"],
    setupFiles: ["./test/setup.ts"],
    // Các test dùng chung một database nên chạy tuần tự.
    fileParallelism: false,
    // bcrypt cố ý chậm: test băm nhiều lần có thể quá 5 giây mặc định trên máy chậm.
    testTimeout: 20_000,
  },
});
