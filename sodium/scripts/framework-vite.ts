import { fileURLToPath } from "node:url"
import solid from "@solidjs/vite-plugin"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"
import type { Framework } from "../registry/registry.ts"
import { registryResolver, registryDirs } from "./registry-resolver.ts"

/** Shared configuration for isolated framework apps (tests and benchmarks). */
export function frameworkAppConfig(framework: Framework, root: string, outDir: string) {
  return defineConfig({
    root,
    base: "./",
    plugins: [registryResolver(), framework === "react" ? react() : solid()],
    resolve: {
      alias: {
        "@/components/ui": `${registryDirs[framework]}ui`,
        "@registry": fileURLToPath(new URL("../registry", import.meta.url)),
      },
    },
    optimizeDeps: { exclude: ["@ui-sdk/core"] },
    build: { outDir, emptyOutDir: true, target: "es2023" },
    logLevel: "warn",
  })
}
