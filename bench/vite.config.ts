import { fileURLToPath } from "node:url"
import solid from "@solidjs/vite-plugin"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"

/**
 * Builds one benchmark app: `BENCH_APP=solid` or `BENCH_APP=react`.
 * Production builds, same Vite, same CSS; only the framework plugin differs.
 */
const app = process.env.BENCH_APP === "react" ? "react" : "solid"
const here = (path: string) => fileURLToPath(new URL(path, import.meta.url))

export default defineConfig({
  root: here(`./${app}`),
  base: "./",
  plugins: [app === "react" ? react() : solid()],
  resolve: {
    alias: {
      "@/components/ui": here("../registry/ui"),
      "@registry": here("../registry"),
    },
  },
  optimizeDeps: { exclude: ["@ui-sdk/core"] },
  build: {
    outDir: here(`./dist/${app}`),
    emptyOutDir: true,
    target: "es2023",
  },
  logLevel: "warn",
})
