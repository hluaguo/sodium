import assert from "node:assert/strict"
import { execFile } from "node:child_process"
import { createHash } from "node:crypto"
import { existsSync } from "node:fs"
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises"
import { createServer } from "node:http"
import type { AddressInfo } from "node:net"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { test, type TestContext } from "node:test"
import { fileURLToPath } from "node:url"
import { compareRange, exportedNames } from "../../src/cli-add.ts"

const cli = fileURLToPath(new URL("../../src/cli.ts", import.meta.url))
const digest = (content: string) => createHash("sha256").update(content).digest("hex")
const SDK = "0.1.0-beta.26"

type Fixture = {
  name: string
  type: string
  dependencies?: string[]
  registryDependencies?: string[]
  files: { path: string; target: string; content: string }[]
  meta: { layer?: string; hashes?: Record<string, string>; snapshot: { revision: string } }
}

function fixture(
  name: string,
  layer: string | undefined,
  sources: Record<string, string>,
  { packages = [] as string[], uses = [] as string[] } = {},
): Fixture {
  return {
    name,
    type: layer === "primitive" ? "registry:lib" : layer ? "registry:ui" : "registry:style",
    dependencies: packages,
    registryDependencies: uses.map((part) => `https://sodium-ui.dev/r/react/${part}.json`),
    files: Object.entries(sources).map(([target, content]) => ({ path: target, target, content })),
    meta: {
      layer,
      hashes: Object.fromEntries(Object.entries(sources).map(([target, content]) => [target, digest(content)])),
      snapshot: { revision: "r1" },
    },
  }
}

const BUTTON = "export type ButtonSize = string\nexport const buttonAttrs = () => ({})\nexport function Button() {}\n"
const DIALOG =
  'import { buttonAttrs, type ButtonSize } from "./button"\nimport "./dialog.css"\nexport const Dialog = 1\n'
const HOST_BUTTON =
  'const buttonVariants = () => ""\n// export const buttonAttrs\nfunction Button() {}\nexport { Button, buttonVariants }\n'

function fixtures(framework: "react" | "solid") {
  const packages = [framework === "react" ? "react@^19.0.0" : "solid-js@^2.0.4", `@ui-sdk/core@${SDK}`]
  return [
    fixture("theme", undefined, { "src/styles/sodium.css": "css" }),
    fixture("cubic-bezier", "primitive", { "src/lib/sodium-cubic-bezier.ts": "export const bezier = 1\n" }),
    fixture("clipboard", "primitive", { "src/lib/sodium-clipboard.ts": "export const copy = 1\n" }),
    fixture("sound", "primitive", { "src/lib/sodium-sound.ts": "export const createSound = 1\n" }),
    fixture(
      "flick",
      "primitive",
      {
        "src/lib/sodium-flick.ts": 'import { createSound } from "./sodium-sound"\nexport const flick = createSound\n',
        "src/styles/sodium-flick.css": "[data-motion=flick] {}\n",
      },
      { uses: ["sound"] },
    ),
    fixture(
      "hold-control",
      "primitive",
      { "src/lib/sodium-hold.ts": "export const hold = 1\n" },
      {
        packages: [`@ui-sdk/core@${SDK}`],
      },
    ),
    fixture("button", "component", { "src/components/ui/button.tsx": BUTTON }, { packages, uses: ["theme"] }),
    fixture(
      "dialog",
      "component",
      { "src/components/ui/dialog.tsx": DIALOG, "src/components/ui/dialog.css": "dialog {}\n" },
      { packages, uses: ["theme", "button"] },
    ),
  ]
}

async function start(t: TestContext) {
  const requests: string[] = []
  const layers = { primitive: "Primitives", component: "Components" }
  const routes: Record<string, unknown> = {
    "/library.json": {
      items: [
        ...fixtures("react").flatMap(({ name, meta: { layer } }) =>
          layer ? [{ id: `${layer}:${name}`, name, title: name, group: layers[layer as keyof typeof layers] }] : [],
        ),
        { id: "frame:playbill", name: "playbill", title: "Playbill", group: "Frames" },
      ],
    },
  }
  for (const framework of ["react", "solid"] as const) {
    const items = fixtures(framework)
    routes[`/r/${framework}/index.json`] = { items }
    for (const item of items) routes[`/r/${framework}/${item.name}.json`] = item
  }
  const server = createServer((request, response) => {
    requests.push(request.url!)
    const body = routes[request.url!]
    response.writeHead(body ? 200 : 404).end(JSON.stringify(body ?? {}))
  }).listen(0, "127.0.0.1")
  await new Promise((done) => server.once("listening", done))
  const folder = await mkdtemp(join(tmpdir(), "sodium-safety-"))
  t.after(async () => {
    server.close()
    await rm(folder, { recursive: true, force: true })
  })
  const env = { ...process.env, SODIUM_REGISTRY_URL: `http://127.0.0.1:${(server.address() as AddressInfo).port}` }
  const add = (...args: string[]) =>
    new Promise<{ code: number; stdout: string; stderr: string }>((done) => {
      execFile(process.execPath, [cli, "add", ...args], { cwd: folder, env }, (error, stdout, stderr) =>
        done({ code: error ? Number(error.code) : 0, stdout, stderr }),
      )
    })
  const put = async (path: string, content: string | object) => {
    await mkdir(dirname(join(folder, path)), { recursive: true })
    await writeFile(join(folder, path), typeof content === "string" ? content : JSON.stringify(content))
  }
  const read = (path: string) => readFile(join(folder, path), "utf8")
  const list = async () => (await readdir(folder, { recursive: true })).sort()
  return { add, folder, list, put, read, requests, routes }
}

const VITE = "export default defineConfig({\n  plugins: [],\n})\n"

test("primitives without packages install into an empty folder with no framework flag", async (t) => {
  const { add, list, requests } = await start(t)
  const { code, stdout, stderr } = await add("cubic-bezier", "clipboard", "flick", "--json")
  assert.equal(code, 0, stderr)
  const report = JSON.parse(stdout)
  assert.equal(report.framework, null)
  assert.equal(report.install, null)
  assert.deepEqual(report.steps, [])
  assert.deepEqual(await list(), [
    "src",
    "src/lib",
    "src/lib/sodium-clipboard.ts",
    "src/lib/sodium-cubic-bezier.ts",
    "src/lib/sodium-flick.ts",
    "src/lib/sodium-sound.ts",
    "src/styles",
    "src/styles/sodium-flick.css",
  ])
  assert.ok(
    requests.every((url) => !url.endsWith("/index.json") && !url.includes("snapshots")),
    "a small primitive needs only its own files",
  )
})

test("primitives leave the Vite config of any app alone", async (t) => {
  for (const dependencies of [{ vue: "^3.5.0" }, { svelte: "^5.0.0" }, { astro: "^5.0.0" }, { "solid-js": "^2.0.4" }]) {
    const { add, put, read } = await start(t)
    await put("package.json", { dependencies })
    await put("vite.config.ts", VITE)
    const { code, stdout, stderr } = await add("flick")
    assert.equal(code, 0, stderr)
    assert.match(stdout, /^Added 3 files\n/)
    assert.equal(await read("vite.config.ts"), VITE)
  }
})

test("a framework is still needed for styled items and primitives with packages", async (t) => {
  const { add, list } = await start(t)
  for (const names of [["dialog"], ["flick", "dialog"], ["hold-control"]]) {
    const { code, stderr } = await add(...names)
    assert.equal(code, 1)
    assert.match(stderr, /--framework react or --framework solid/)
  }
  assert.deepEqual(await list(), [])
  const chosen = await add("flick", "--framework", "solid", "--json")
  assert.equal(JSON.parse(chosen.stdout).framework, "solid")
  assert.match((await add("flick", "--framework", "vue")).stderr, /Choose --framework/)
})

test("add writes nothing when a kept file lacks what the new files import", async (t) => {
  const { add, folder, list, put, read } = await start(t)
  await put("package.json", { dependencies: { react: "^19.1.0", "@ui-sdk/core": SDK } })
  await put("src/components/ui/button.tsx", HOST_BUTTON)
  const before = await list()

  const failed = await add("dialog")
  assert.equal(failed.code, 1)
  assert.match(
    failed.stderr,
    /Nothing was added\. Your src\/components\/ui\/button\.tsx does not export buttonAttrs, ButtonSize, imported by src\/components\/ui\/dialog\.tsx/,
  )
  assert.match(failed.stderr, /--to src\/sodium/)
  const report = await add("dialog", "--json")
  assert.equal(report.code, 1)
  const { error, added, kept, conflicts } = JSON.parse(report.stdout)
  assert.match(error, /does not export buttonAttrs/)
  assert.deepEqual([added, kept], [[], [join(folder, "src/components/ui/button.tsx")]])
  assert.deepEqual(conflicts, [
    {
      path: join(folder, "src/components/ui/button.tsx"),
      missing: ["buttonAttrs", "ButtonSize"],
      importedBy: [join(folder, "src/components/ui/dialog.tsx")],
    },
  ])
  assert.deepEqual(await list(), before)

  assert.equal((await add("dialog", "--to", "src/sodium")).code, 0)
  assert.equal(await read("src/sodium/components/ui/button.tsx"), BUTTON)
  assert.equal(await read("src/components/ui/button.tsx"), HOST_BUTTON)

  const edited = HOST_BUTTON + "export const buttonAttrs = () => ({})\nexport type ButtonSize = string\n"
  await put("src/components/ui/button.tsx", edited)
  assert.equal((await add("dialog")).code, 0)
  assert.equal(await read("src/components/ui/button.tsx"), edited)

  await put("src/components/ui/button.tsx", HOST_BUTTON)
  assert.equal((await add("dialog", "--overwrite")).code, 0)
  assert.equal(await read("src/components/ui/button.tsx"), BUTTON)
})

test("add asks for a check when it cannot tell what a kept file exports", async (t) => {
  const { add, put } = await start(t)
  await put("package.json", { dependencies: { react: "^19.0.0", "@ui-sdk/core": SDK } })
  await put("src/components/ui/button.tsx", 'export * from "@acme/button"\n')
  const { code, stdout } = await add("dialog")
  assert.equal(code, 0)
  assert.match(stdout, /Check that your src\/components\/ui\/button\.tsx exports what the new files import/)
})

test("add reports packages that are present in the wrong version", async (t) => {
  const { add, put } = await start(t)
  await put("package.json", {
    dependencies: { react: "^18.3.0" },
    devDependencies: { "@ui-sdk/core": "0.1.0-beta.20" },
  })
  await put("pnpm-lock.yaml", "")
  const { code, stdout } = await add("dialog", "--json")
  assert.equal(code, 0)
  const { install, versions } = JSON.parse(stdout)
  assert.equal(install, null)
  assert.deepEqual(versions, [
    { name: "react", required: "^19.0.0", found: "^18.3.0", status: "older" },
    { name: "@ui-sdk/core", required: SDK, found: "0.1.0-beta.20", status: "older" },
  ])
  assert.match(
    (await add("dialog")).stdout,
    /@ui-sdk\/core is 0\.1\.0-beta\.20 here, older than the 0\.1\.0-beta\.26 these files need\. Upgrade it with\n {2}pnpm add @ui-sdk\/core@0\.1\.0-beta\.26/,
  )

  await put("package.json", { dependencies: { react: "catalog:", "@ui-sdk/core": "^0.1.0-beta.20" } })
  await put("node_modules/react/package.json", { version: "19.3.1" })
  await put("node_modules/@ui-sdk/core/package.json", { version: "0.1.0-beta.25" })
  assert.deepEqual(JSON.parse((await add("dialog", "--json")).stdout).versions, [
    { name: "@ui-sdk/core", required: SDK, found: "0.1.0-beta.25", status: "older" },
  ])
})

test("--plan writes nothing and lists every change", async (t) => {
  const { add, list, put, read } = await start(t)
  await put("package.json", { dependencies: { "solid-js": "^2.0.4" } })
  await put("vite.config.ts", VITE)
  await put("src/components/ui/button.tsx", HOST_BUTTON)
  await put("src/styles/sodium.css", "css")
  const before = await list()
  for (const flag of ["--plan", "--dry-run"]) {
    const { code, stdout, stderr } = await add("dialog", "frame:playbill", flag, "--json")
    assert.equal(code, 0, stderr)
    const report = JSON.parse(stdout)
    assert.equal(report.plan, true)
    assert.deepEqual(report.added, [])
    assert.equal(report.configured, undefined)
    assert.equal(report.install, `npm install @ui-sdk/core@${SDK}`)
    assert.equal(report.revision, "r1")
    assert.deepEqual(report.conflicts[0].missing, ["buttonAttrs", "ButtonSize"])
    assert.deepEqual(report.frames, { items: ["playbill"], planned: false })
    assert.deepEqual(
      report.files.map(({ path, status }: { path: string; status: string }) => [path, status]),
      [
        ["components/ui/dialog.tsx", "add"],
        ["components/ui/dialog.css", "add"],
        ["styles/sodium.css", "same"],
        ["components/ui/button.tsx", "keep"],
        ["../vite.config.ts", "edit"],
      ],
    )
    assert.deepEqual(report.files[3], {
      path: "components/ui/button.tsx",
      status: "keep",
      sha256: digest(HOST_BUTTON),
      incoming: digest(BUTTON),
    })
  }
  assert.match((await add("dialog", "--plan")).stdout, /^Would add 2 files for solid\n/)
  assert.deepEqual(await list(), before)
  assert.equal(await read("vite.config.ts"), VITE)
})

test("a nested folder still updates the app's Vite config and reports what was installed", async (t) => {
  const { add, folder, put, read } = await start(t)
  await put("package.json", { dependencies: { "solid-js": "^2.0.4" } })
  await put("vite.config.ts", VITE)
  await put("src/App.tsx", "")
  const { stdout } = await add("dialog", "--to", "src/sodium", "--json")
  const report = JSON.parse(stdout)
  assert.equal(report.configured, join(folder, "vite.config.ts"))
  assert.match(await read("vite.config.ts"), /exclude: \["@ui-sdk\/core"\]/)
  assert.deepEqual(report.steps, [
    'Import the theme once, at the top of src/App.tsx\n  import "./sodium/styles/sodium.css"',
  ])
  for (const { path, sha256 } of report.files) assert.equal(digest(await read(join("src/sodium", path))), sha256, path)
})

test("a damaged file stops the whole install", async (t) => {
  const { add, folder, routes } = await start(t)
  const sound = fixture("sound", "primitive", { "src/lib/sodium-sound.ts": "cut" })
  sound.meta.hashes = { "src/lib/sodium-sound.ts": digest("whole") }
  routes["/r/react/sound.json"] = sound
  const { code, stderr } = await add("flick")
  assert.equal(code, 1)
  assert.match(stderr, /damaged src\/lib\/sodium-sound\.ts/)
  assert.equal(existsSync(join(folder, "src")), false)
})

test("compareRange tells older, newer and unknown versions apart", () => {
  const cases = [
    ["19", "^19.0.0", "ok"],
    ["19.x", "^19.0.0", "ok"],
    ["^19.2.0", "^19.0.0", "ok"],
    ["^18.0.0 || ^19.0.0", "^19.0.0", "unverified"],
    ["^18.2.0", "^19.0.0", "older"],
    [">=17 <19", "^19.0.0", "older"],
    ["~20.1", "^19.0.0", "newer"],
    ["^2.0.0", "^2.0.4", "unverified"],
    ["2.0.3", "^2.0.4", "older"],
    ["0.1.0-beta.9", SDK, "older"],
    ["0.1.0-beta.26", SDK, "ok"],
    ["0.1.0-beta.27", SDK, "newer"],
    ["0.1.0", SDK, "newer"],
    ["^0.0.9", SDK, "older"],
    ["latest", SDK, "unverified"],
    ["workspace:*", SDK, "unverified"],
    ["*", SDK, "unverified"],
  ]
  for (const [found, required, status] of cases)
    assert.equal(compareRange(found, required), status, `${found} against ${required}`)
})

test("exportedNames reads the export styles found in app code", () => {
  const names = exportedNames(`
    /* export const hidden = 1 */
    export default function Button() {}
    export async function load() {}
    export const a = "https://sodium-ui.dev"
    export const { b, c: renamed } = kit
    export { d, e as f, type G }
    export type { H } from "./h"
    export * as icons from "./icons"
    export abstract class Shape {}
    export interface Props {}
    export enum Size {}
  `)
  assert.deepEqual([...names!].sort(), [
    "G",
    "H",
    "Props",
    "Shape",
    "Size",
    "a",
    "b",
    "d",
    "default",
    "f",
    "icons",
    "load",
    "renamed",
  ])
  assert.equal(exportedNames('export * from "./button"'), undefined)
  assert.equal(exportedNames("module.exports = {}"), undefined)
})
