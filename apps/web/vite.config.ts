import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { fileURLToPath, URL } from "node:url";
const devApiTarget = process.env.VITE_DEV_API_TARGET || "http://localhost:3000";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: [
      { find: /^@remarket\/shared$/, replacement: fileURLToPath(new URL("../../packages/shared/src/index.ts", import.meta.url)) },
      { find: "@", replacement: fileURLToPath(new URL("./src", import.meta.url)) },
    ],
  },
  server: {
    port: 5173,
    // Transform the entry and common landing screens during server startup.
    // Otherwise the first localhost visitor pays the entire import waterfall.
    warmup: {
      clientFiles: ["./src/main.tsx", "./src/pages/HomePage/HomePage.tsx", "./src/pages/SearchPage/SearchPage.tsx"],
    },
    proxy: {
      "/socket.io": { target: devApiTarget, changeOrigin: true, ws: true },
      "/api": {
        target: devApiTarget,
        changeOrigin: true,
        ws: true,
      },
    },
  },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/tests/setup.ts"],
    include: ["src/**/*.{test,spec}.{ts,tsx}"],
    css: false,
  },
});
