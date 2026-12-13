import type { Framework } from "./catalog.ts"

export function viteConfig(framework: Framework, tailwind: boolean) {
  const react = framework === "react"
  return `import { fileURLToPath } from "node:url"
import ${framework} from "${react ? "@vitejs/plugin-react" : "@solidjs/vite-plugin"}"
${tailwind ? 'import tailwindcss from "@tailwindcss/vite"\n' : ""}import { defineConfig } from "vite"

export default defineConfig({
  plugins: [${framework}()${tailwind ? ", tailwindcss()" : ""}],
  optimizeDeps: { exclude: ["@ui-sdk/core"] },
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
})
`
}
