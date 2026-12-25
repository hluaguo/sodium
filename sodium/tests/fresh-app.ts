import assert from "node:assert/strict"
import { execFileSync, spawn } from "node:child_process"
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs"
import { createServer } from "node:http"
import { once } from "node:events"
import type { AddressInfo } from "node:net"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { build, resolveConfig } from "vite"
import { FRAMEWORKS, type Framework } from "../registry/registry.ts"

const root = fileURLToPath(new URL("../", import.meta.url))
const cli = fileURLToPath(new URL("../../sodium-mcp/src/cli.ts", import.meta.url))
const output = process.env.SODIUM_REGISTRY_DIR ?? join(root, "dist")
const names = ["button", "dialog", "menu", "select", "copy-button", "sign-in"]

const starters: Record<Framework, Record<string, string>> = {
  solid: {
    "package.json": JSON.stringify({ type: "module", dependencies: { "solid-js": "2", "@solidjs/web": "2" } }),
    "vite.config.ts": `import { defineConfig } from "vite"
import solid from "@solidjs/vite-plugin"

export default defineConfig({
  plugins: [solid({ ssr: true })],
})
`,
    "src/index.tsx": `import { render } from "@solidjs/web"
import App from "./App"

render(() => <App />, document.getElementById("root")!)
`,
    "src/server.tsx": `import { renderToString } from "@solidjs/web"
import App from "./App"

console.log(renderToString(() => <App />))
`,
  },
  react: {
    "package.json": JSON.stringify({ type: "module", dependencies: { react: "19", "react-dom": "19" } }),
    "vite.config.ts": `import { defineConfig } from "vite"
import react from "@vitejs/plugin-react"

export default defineConfig({
  plugins: [react()],
})
`,
    "src/index.tsx": `import { createRoot } from "react-dom/client"
import App from "./App"

createRoot(document.getElementById("root")!).render(<App />)
`,
    "src/server.tsx": `import { renderToString } from "react-dom/server"
import App from "./App"

console.log(renderToString(<App />))
`,
  },
}

const app = `import "./styles/sodium.css"
import { Button } from "./components/ui/button"
import { CopyButton } from "./components/ui/copy-button"
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "./components/ui/dialog"
import { Menu, MenuContent, MenuItem, MenuTrigger } from "./components/ui/menu"
import { Select, SelectContent, SelectItem, SelectLabel, SelectTrigger } from "./components/ui/select"
import { SignIn } from "./components/ui/sign-in"

export default function App() {
  return (
    <main>
      <Button>Deploy</Button>
      <CopyButton text="npm test" />
      <Dialog>
        <DialogTrigger>Rename</DialogTrigger>
        <DialogContent>
          <DialogTitle>Rename project</DialogTitle>
        </DialogContent>
      </Dialog>
      <Menu>
        <MenuTrigger>Actions</MenuTrigger>
        <MenuContent>
          <MenuItem value="copy">Duplicate</MenuItem>
        </MenuContent>
      </Menu>
      <Select items={[{ value: "eu", label: "Europe" }]} defaultValue="eu">
        <SelectLabel>Region</SelectLabel>
        <SelectTrigger />
        <SelectContent>
          <SelectItem value="eu">Europe</SelectItem>
        </SelectContent>
      </Select>
      <SignIn onSignIn={() => undefined} />
    </main>
  )
}
`

const registry = createServer((request, response) => {
  const path = new URL(request.url!, "http://localhost").pathname
  const file = (name: string) => readFileSync(join(output, name), "utf8")
  try {
    if (path !== "/library.json") return void response.end(file(path))
    const { items } = JSON.parse(file("r/solid/index.json")) as { items: { name: string }[] }
    response.end(JSON.stringify({ items: items.map(({ name }) => ({ id: name, name, title: name, group: "" })) }))
  } catch {
    response.writeHead(404).end()
  }
}).listen(0, "127.0.0.1")

async function add(framework: Framework, dir: string) {
  const child = spawn(process.execPath, [cli, "add", ...names], {
    cwd: dir,
    env: { ...process.env, SODIUM_REGISTRY_URL: `http://127.0.0.1:${(registry.address() as AddressInfo).port}` },
    stdio: ["ignore", "pipe", "inherit"],
  })
  let report = ""
  child.stdout.setEncoding("utf8").on("data", (text: string) => (report += text))
  const [status] = (await once(child, "close")) as [number | null]
  assert.equal(status, 0, report)
  const manifest = JSON.parse(readFileSync(join(dir, "package.json"), "utf8")) as { dependencies: object }
  const installed = Object.fromEntries(
    [...report.matchAll(/(@ui-sdk\/\w+)@(\S+)/g)].map(([, name, range]) => [name, range]),
  )
  assert.deepEqual(Object.keys(installed).sort(), ["@ui-sdk/core", `@ui-sdk/${framework}`].sort(), report)
  Object.assign(manifest.dependencies, installed)
  writeFileSync(join(dir, "package.json"), JSON.stringify(manifest))
}

async function check(framework: Framework, dir: string) {
  const files = {
    ...starters[framework],
    "src/App.tsx": app,
    "index.html": `<div id="root"></div><script type="module" src="/src/index.tsx"></script>`,
    "tsconfig.json": JSON.stringify({
      compilerOptions: {
        target: "ESNext",
        module: "ESNext",
        moduleResolution: "bundler",
        strict: true,
        skipLibCheck: true,
        noUnusedLocals: true,
        noUnusedParameters: true,
        noEmit: true,
        types: ["vite/client"],
        ...(framework === "solid" ? { jsx: "preserve", jsxImportSource: "@solidjs/web" } : { jsx: "react-jsx" }),
      },
      include: ["src"],
    }),
  }
  for (const [name, content] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, name)), { recursive: true })
    writeFileSync(join(dir, name), content)
  }
  symlinkSync(join(root, "node_modules"), join(dir, "node_modules"), "dir")
  await add(framework, dir)
  execFileSync(join(root, "node_modules/.bin/tsc"), ["-p", dir, "--pretty", "false"], { cwd: dir, stdio: "inherit" })

  if (framework === "solid") {
    const { optimizeDeps } = await resolveConfig({ root: dir, logLevel: "error" }, "serve")
    assert.ok(
      optimizeDeps.exclude?.includes("@ui-sdk/core"),
      "vite.config.ts must keep @ui-sdk/core out of pre-bundling, or Solid apps go blank in development",
    )
  }
  await build({ root: dir, logLevel: "error" })
  await build({ root: dir, logLevel: "error", build: { ssr: "src/server.tsx", outDir: "server" } })
  const html = execFileSync(process.execPath, [join(dir, "server/server.js")], { encoding: "utf8" })
  for (const text of ["Deploy", "Rename", "Actions", "Europe", "Sign in"])
    assert.ok(html.includes(text), `${framework}: "${text}" is missing from the server-rendered page`)
  console.log(`${framework}: a new app adds, type-checks, builds and server-renders ${names.length} items`)
}

try {
  await once(registry, "listening")
  for (const framework of FRAMEWORKS) {
    const dir = mkdtempSync(join(tmpdir(), `sodium-fresh-${framework}-`))
    try {
      await check(framework, dir)
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  }
} finally {
  registry.close()
}
