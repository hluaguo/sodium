import { mkdir, readFile, writeFile } from "node:fs/promises"
import { fileURLToPath } from "node:url"
import { type Canvas, createCanvas, GlobalFonts, Path2D as CanvasPath } from "@napi-rs/canvas"
import { strToU8, zipSync } from "fflate"
import manifest from "../package.json" with { type: "json" }
import { filesFor, installItems } from "../sodium/registry/registry.ts"
import { viteConfig } from "../site/lib/vite-config.ts"
import * as cookie from "../site/playground/gingerbread-clock-out/draw.ts"
import { Chase } from "../site/playground/gingerbread-clock-out/motion.ts"
import { studio as gingerbread } from "../site/playground/gingerbread-clock-out/scene.ts"
import * as paper from "../site/playground/paper-shredder/paint.ts"
import { scene } from "../site/playground/paper-shredder/scene.ts"
import { studio } from "../site/playground/rain-window/room.ts"
import { paint } from "../site/playground/sunset-slider/coast.ts"
import { works, workSource, type Work } from "../site/playground/works.ts"

const publicDir = new URL("../public/", import.meta.url)
const output = new URL("playground-assets/", publicDir)
const read = (name: string) => readFile(new URL("../" + name, import.meta.url))

async function cover(slug: "rain-window" | "sunset-slider") {
  const canvas = createCanvas(360, slug === "rain-window" ? 480 : 450)
  const context = canvas.getContext("2d") as unknown as CanvasRenderingContext2D
  if (slug === "rain-window") {
    const layer = () => createCanvas(360, 480).getContext("2d") as unknown as CanvasRenderingContext2D
    studio(context, layer)(0.88, 1.8, 1, 0.88)
  } else paint(context, 0.59, 2)
  const square = createCanvas(360, 360)
  square.getContext("2d").drawImage(canvas, 0, slug === "rain-window" ? -100 : 0)
  await writeFile(new URL(slug + ".png", output), await square.encode("png"))
}

function registerFonts() {
  for (const [name, alias] of [
    ["archivo", "Archivo Variable"],
    ["geist", "Geist Variable"],
    ["geist-mono", "Geist Mono Variable"],
  ]) {
    const path = import.meta.resolve(`@fontsource-variable/${name}/files/${name}-latin-wght-normal.woff2`)
    if (!GlobalFonts.registerFromPath(fileURLToPath(path), alias)) throw new Error("Missing font: " + name)
  }
}

const makeCanvas = (w: number, h: number) => createCanvas(w, h) as unknown as HTMLCanvasElement
const makePath = (data?: string) => new CanvasPath(data) as unknown as Path2D

async function squareCover(slug: Work["slug"], canvas: Canvas, top: number) {
  const square = createCanvas(648, 648)
  square.getContext("2d").drawImage(canvas, 0, top, canvas.width, canvas.width, 0, 0, square.width, square.height)
  await writeFile(new URL(slug + ".png", output), await square.encode("png"))
}

async function gingerbreadCover() {
  const canvas = createCanvas(cookie.W * 2, cookie.H * 2)
  const ctx = canvas.getContext("2d") as unknown as CanvasRenderingContext2D
  gingerbread(ctx, 2, makeCanvas, makePath, true)(new Chase(false), 0.6)
  await squareCover("gingerbread-clock-out", canvas, 196)
}

async function shredderCover() {
  const canvas = createCanvas(paper.W * 2, paper.H * 2)
  const ctx = canvas.getContext("2d") as unknown as CanvasRenderingContext2D
  const draw = scene(ctx, 2, makeCanvas, makePath)
  draw(0.22, 1.1, 0.5, 0, 1, "drag")
  paper.rect(ctx, 282, 318, 90, 40, 8, "#aa290c")
  paper.rect(ctx, 282, 317, 90, 38, 8, paper.ver(ctx, 317, 355, "#ff743a", "#fc4c15"), "#852607")
  paper.type(ctx, "Shred", 327, 342, "760 18px " + paper.sans, "#27180e", "center", -0.6)
  await squareCover("paper-shredder", canvas, 108)
}

const sources = {
  "rain-window": ["art.ts", "inside.ts", "harbour.ts", "room.ts", "rain.ts", "rain.mp3", "window.css", "state.ts"],
  "sunset-slider": ["coast.ts", "last-light.mp3", "player.css"],
  "split-flap": ["board.tsx", "board.css"],
  "paper-shredder": ["machine.ts", "paint.ts", "paper.ts", "ribbons.ts", "scene.ts", "sound.ts", "shredder.css"],
  "gingerbread-clock-out": [
    "actor.ts",
    "bake.ts",
    "draw.ts",
    "icing.ts",
    "motion.ts",
    "scene.ts",
    "sound.ts",
    "table.ts",
    "clock-out.css",
  ],
}

const json = (value: unknown) => strToU8(JSON.stringify(value, null, 2) + "\n")

async function archive(work: Work) {
  const { dependencies, devDependencies } = manifest
  const name = "sodium-" + work.slug
  const files: Record<string, Uint8Array> = {
    LICENSE: await read("LICENSE"),
    "README.md": strToU8(
      [
        "# " + work.title,
        work.summary,
        "Run `npm install` and `npm run dev` with Node.js 26. Use `npm run build` to type-check and build.",
        `Edit \`src/${work.slug}/index.tsx\` to change the scene. The Sodium components and CSS are included in src.`,
        "For a local Agent Bridge session, run `npm run dev:agent` and open the local URL with Sodium MCP. The production build leaves the bridge out.",
      ].join("\n\n") + "\n",
    ),
    "package.json": json({
      name,
      private: true,
      type: "module",
      scripts: { dev: "vite", "dev:agent": "vite --mode agent", build: "tsc --noEmit && vite build" },
      dependencies: Object.fromEntries(
        [
          "solid-js",
          "@solidjs/web",
          "@ui-sdk/core",
          "@ui-sdk/solid",
          "@fontsource-variable/geist",
          "@fontsource-variable/geist-mono",
          "@fontsource-variable/archivo",
        ].map((key) => [key, dependencies[key as keyof typeof dependencies]]),
      ),
      devDependencies: Object.fromEntries(
        ["@solidjs/vite-plugin", "@types/node", "typescript", "vite"].map((key) => [
          key,
          devDependencies[key as keyof typeof devDependencies],
        ]),
      ),
    }),
    "tsconfig.json": json({
      compilerOptions: {
        target: "ES2023",
        module: "ESNext",
        moduleResolution: "bundler",
        strict: true,
        jsx: "preserve",
        jsxImportSource: "@solidjs/web",
        types: ["vite/client", "node"],
        allowImportingTsExtensions: true,
        noEmit: true,
        skipLibCheck: true,
        paths: { "@/*": ["./src/*"] },
      },
      include: ["src", "vite.config.ts"],
    }),
    "vite.config.ts": strToU8(viteConfig("solid", false)),
    "index.html": strToU8(`<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${work.title}</title>
    <style>
      * { box-sizing: border-box }
      body { margin: 0; background: var(--sd-bg); color: var(--sd-fg) }
      main { display: grid; align-items: center; max-width: 62rem; margin: auto; padding: 1rem; min-height: 100svh }
    </style>
  </head>
  <body>
    <main></main>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
`),
    "src/main.tsx": strToU8(`import { render } from "@solidjs/web"
import "@fontsource-variable/geist"
import "@fontsource-variable/geist-mono"
import "@fontsource-variable/archivo"
import "./styles/sodium.css"
import Scene from "./${work.slug}"

if (import.meta.env.DEV && import.meta.env.MODE === "agent") await import("./agent")
render(() => <Scene />, document.querySelector("main")!)
`),
    "src/agent.ts": await read("site/agent.ts"),
    "public/brand/sodium-mark-dark.svg": await read("public/brand/sodium-mark-dark.svg"),
  }
  const extra = ["button", "segmented-control"]
  if (work.slug === "rain-window" || work.slug === "gingerbread-clock-out") extra.push("ambient-motion")
  for (const item of installItems(work.component, "css", extra)) {
    for (const file of filesFor(item, "solid")) files[file.target] = await read("sodium/registry/" + file.path)
  }
  for (const file of [
    "stage.tsx",
    "stage.css",
    "settings.ts",
    ...["index.tsx", ...sources[work.slug]].map((file) => work.slug + "/" + file),
  ]) {
    files["src/" + file] = await read("site/playground/" + file)
  }
  await writeFile(
    new URL(workSource(work).slice(1), publicDir),
    zipSync(files, { level: 6, mtime: new Date(2026, 0, 1) }),
  )
}

export async function buildPlaygroundAssets() {
  await mkdir(output, { recursive: true })
  registerFonts()
  for (const work of works) {
    if (work.slug === "paper-shredder") await shredderCover()
    else if (work.slug === "gingerbread-clock-out") await gingerbreadCover()
    else if (work.slug !== "split-flap") await cover(work.slug)
    await archive(work)
  }
}
