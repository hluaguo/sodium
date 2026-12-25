import assert from "node:assert/strict"
import { execFile } from "node:child_process"
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises"
import { createServer } from "node:http"
import type { AddressInfo } from "node:net"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { test } from "node:test"
import { fileURLToPath } from "node:url"

const cli = fileURLToPath(new URL("../../src/cli.ts", import.meta.url))
const entry = (id: string, group: string) => ({ id, name: id.split(":")[1], group, title: id })
const file = (target: string, content: string) => ({ path: target, target, content })

const items: Record<string, object> = {
  theme: { name: "theme", type: "registry:style", files: [file("src/styles/sodium.css", "css theme")] },
  "theme-tailwind": {
    name: "theme-tailwind",
    type: "registry:style",
    files: [file("src/styles/sodium-tailwind.css", "tailwind theme")],
  },
  dial: {
    name: "dial",
    type: "registry:ui",
    dependencies: ["react@^19.0.0", "@ui-sdk/react@1.0.0"],
    registryDependencies: ["https://sodium-ui.dev/r/react/theme.json", "https://sodium-ui.dev/r/react/turn.json"],
    files: [file("src/components/ui/dial.tsx", "dial")],
  },
  turn: { name: "turn", type: "registry:lib", files: [file("src/lib/turn.ts", "turn")] },
  knob: {
    name: "knob",
    type: "registry:ui",
    dependencies: ["solid-js@^2.0.4", "@ui-sdk/core@1.0.0"],
    registryDependencies: ["https://sodium-ui.dev/r/solid/theme.json", "https://sodium-ui.dev/r/solid/turn.json"],
    files: [
      file(
        "src/components/ui/knob.tsx",
        'import { turn } from "@/lib/turn"\nimport "@/components/ui/knob.css"\nimport { signal } from "@acme/kit"\n',
      ),
    ],
  },
  escape: { name: "escape", type: "registry:ui", files: [file("src/../../outside.ts", "no")] },
}

test("add copies an item with its dependencies and keeps edited files", async (t) => {
  const routes: Record<string, unknown> = {
    "/library.json": {
      items: [
        entry("component:dial", "Components"),
        entry("component:flap", "Components"),
        entry("component:knob", "Components"),
        entry("frame:flap", "Frames"),
        entry("component:escape", "Components"),
      ],
    },
    ...Object.fromEntries(
      ["react", "solid"].flatMap((framework) => [
        [`/r/${framework}/index.json`, { items: Object.values(items) }],
        ...Object.entries(items).map(([name, item]) => [`/r/${framework}/${name}.json`, item]),
      ]),
    ),
  }
  const server = createServer((request, response) => {
    const body = routes[request.url!]
    response.writeHead(body ? 200 : 404).end(JSON.stringify(body ?? {}))
  }).listen(0, "127.0.0.1")
  await new Promise((done) => server.once("listening", done))
  const folder = await mkdtemp(join(tmpdir(), "sodium-add-"))
  t.after(async () => {
    server.close()
    await rm(folder, { recursive: true, force: true })
  })
  const add = (...args: string[]) =>
    new Promise<{ code: number; stdout: string; stderr: string }>((done) => {
      const env = {
        ...process.env,
        SODIUM_REGISTRY_URL: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
      }
      execFile(process.execPath, [cli, "add", ...args], { cwd: folder, env }, (error, stdout, stderr) =>
        done({ code: error ? Number(error.code) : 0, stdout, stderr }),
      )
    })
  const read = (path: string) => readFile(join(folder, path), "utf8")

  await writeFile(join(folder, "package.json"), "{}")
  assert.match((await add("dial")).stderr, /--framework react/)

  await writeFile(join(folder, "package.json"), JSON.stringify({ dependencies: { react: "19" } }))
  await writeFile(join(folder, "pnpm-lock.yaml"), "")
  const first = await add("dial", "--json")
  assert.equal(first.code, 0, first.stderr)
  const report = JSON.parse(first.stdout)
  assert.equal(report.added.length, 3)
  assert.equal(report.install, "pnpm add @ui-sdk/react@1.0.0")
  assert.equal(await read("src/styles/sodium.css"), "css theme")
  assert.equal(await read("src/lib/turn.ts"), "turn")

  await writeFile(join(folder, "src/lib/turn.ts"), "mine")
  const second = JSON.parse((await add("component:dial", "--json")).stdout)
  assert.deepEqual([second.added, second.kept], [[], [join(folder, "src/lib/turn.ts")]])
  assert.equal(await read("src/lib/turn.ts"), "mine")
  assert.equal((await add("dial", "--overwrite")).code, 0)
  assert.equal(await read("src/lib/turn.ts"), "turn")

  assert.equal((await add("dial", "--tokens", "tailwind", "--to", "app")).code, 0)
  assert.equal(await read("app/styles/sodium-tailwind.css"), "tailwind theme")

  assert.match((await add("flap")).stderr, /component:flap or frame:flap/)
  assert.match((await add("nothing")).stderr, /Nothing in the library is called nothing/)
  assert.match((await add("escape")).stderr, /Unexpected registry file/)

  const solid = join(folder, "solid")
  await mkdir(join(solid, "src"), { recursive: true })
  await writeFile(join(solid, "package.json"), JSON.stringify({ dependencies: { "solid-js": "2" } }))
  await writeFile(join(solid, "src/App.tsx"), "")
  await writeFile(join(solid, "vite.config.ts"), "export default defineConfig({\n  plugins: [solid()],\n})\n")
  const fresh = await add("knob", "--to", "solid/src")
  assert.equal(fresh.code, 0, fresh.stderr)
  assert.equal(
    await read("solid/src/components/ui/knob.tsx"),
    'import { turn } from "../../lib/turn"\nimport "./knob.css"\nimport { signal } from "@acme/kit"\n',
    "a fresh app has no @/ alias, so copied files must import each other by relative path",
  )
  assert.match(
    await read("solid/vite.config.ts"),
    /defineConfig\(\{\n {2}optimizeDeps: \{ exclude: \["@ui-sdk\/core"\] \},\n {2}plugins/,
    "Vite loads two copies of UI SDK in development without this line and the page goes blank",
  )
  assert.match(fresh.stdout, /at the top of solid\/src\/App\.tsx\n {2}import "\.\/styles\/sodium\.css"/)

  const configured = await read("solid/vite.config.ts")
  assert.match((await add("knob", "--to", "solid/src")).stdout, /^No new files to add/)
  assert.equal(await read("solid/vite.config.ts"), configured)

  await writeFile(join(solid, "vite.config.ts"), "export default defineConfig({ optimizeDeps: {} })\n")
  assert.match((await add("knob", "--to", "solid/src")).stdout, /Add this to solid\/vite\.config\.ts/)
  assert.equal(await read("solid/vite.config.ts"), "export default defineConfig({ optimizeDeps: {} })\n")
})
