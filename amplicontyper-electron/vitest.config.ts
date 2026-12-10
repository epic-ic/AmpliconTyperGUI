import { defineConfig } from "vitest/config";
import path from "path";
import tailwindcss from "@tailwindcss/vite";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import { svelteTesting } from "@testing-library/svelte/vite";

export default defineConfig({
  clearMocks: true,
  plugins: [tailwindcss()],
  test: {
    coverage: {
      provider: "istanbul",
      include: ["**/src/**/**.{js,ts}"],
      exclude: ["**/tests"]
    },
    projects: [
      {
        test: {
          name: "main",
          environment: "node",
          include: ["tests/unit/main/**/**.{test,spec}.{js,ts}"],
          clearMocks: true
        }
      },
      {
        plugins: [svelte(), svelteTesting()],
        test: {
          name: "renderer",
          environment: "jsdom",
          globals: true,
          clearMocks: true,
          include: ["tests/unit/renderer/**/**.{test,spec}.{js,ts}"],
          setupFiles: ["./vitest-setup-client.ts"],
          testTimeout: 10_000
        },
        resolve: {
          alias: {
            $lib: path.resolve(__dirname, "src/renderer/src/lib")
          }
        }
      }
    ]
  }
});
