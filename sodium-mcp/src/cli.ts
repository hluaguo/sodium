#!/usr/bin/env node
import { parseArgs } from "node:util"
import { version } from "./context.ts"
import { errorMessage } from "./util/errors.ts"

const usage = `Usage: sodium <command> [options]  |  npx sodium-mcp <command> [options]

  [serve] [--tools all|browser|registry]   Start the stdio MCP server (default)
  components [query]  (alias: find)       Search the registry without Chromium
    --layer primitive|component|block|template  --uses NAME [--direct]  --parts-of NAME
    --name NAME [--source PATH|example|variant/SLUG] [--start-line N] [--lines N]
    --recipe [SLUG]  --tokens css|tailwind  --framework solid|react  --limit N  --offset N
  add NAME...                             Copy components, blocks and frames into your project
    --to DIR (default ./src)  --framework react|solid  --tokens css|tailwind
    --plan (list the changes, conflicts and package versions without writing)
    --overwrite (replace files you edited)  --json
  frames [command]                        Direct product films. See frames --help
  inspect URL                             Check layout without a screenshot unless --out is set
    --viewports 360,768,1280  --full-region  --padding PX  --scroll-y PX  --style PROPERTY
    --no-audit  --document  --performance  --fail-on-findings (exit 2 on layout or accessibility findings)
  capture URL                             Record an interaction
    --show-cursor  --frames 1-12          Filmstrip options
    --video FILE.mp4                      Silent 60 fps H.264 via ffmpeg with libx264 on PATH
                                          Repeats frames to preserve timing. Use new paths for --video and --out.
  compare URL_A URL_B                     Compare the same input on two pages
  compare --url URL --reduced-motion-candidate
    --diff (highlight changes on the sheet)  --frames 3-8
  Capture and compare
    --click TARGET | --hover TARGET | --focus TARGET | --key KEY | --idle (default)
    --duration MS  --playback-rate 0.1-1  --region target (crop to the input)
  Browser commands
    --width PX  --height PX  --theme light|dark  --reduced-motion  --region SELECTOR
    --accessibility (alias: --a11y)  --out PATH.jpg

Browser and registry commands print JSON. Set SODIUM_REGISTRY_URL for a local registry or SODIUM_MCP_TOOLS for serve.
  -h, --help, help    Show usage
  -v, --version       Show version`

async function serve(args: string[]) {
  const { values, positionals } = parseArgs({ args, options: { tools: { type: "string" } }, allowPositionals: true })
  if (positionals.length && (positionals.length !== 1 || positionals[0] !== "serve"))
    throw new Error("Expected serve [--tools all|browser|registry].")
  const { createContext, createServer, parseToolset } = await import("./server.ts")
  const { serveStdio } = await import("@modelcontextprotocol/server/stdio")
  const toolset = parseToolset(values.tools)
  if (process.stdin.isTTY)
    console.error(
      "Sodium MCP is waiting for an agent to connect. Press Ctrl+C to stop, or run sodium --help for commands.",
    )
  const context = createContext()
  const handle = serveStdio(() => createServer(context, toolset), {
    onerror: (error) => console.error("sodium-mcp:", error.message),
  })

  let closing = false
  async function shutdown() {
    if (closing) return
    closing = true
    await Promise.allSettled([context.session.close(), handle.close()])
    process.exit(0)
  }

  process.stdin.on("end", shutdown)
  process.stdin.on("close", shutdown)
  for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"] as const) process.on(signal, shutdown)
}

const args = process.argv.slice(2)
try {
  if (args[0] === "frames") {
    const { frames } = await import("./cli-frames.ts")
    process.exitCode = (await frames(args.slice(1))).status
  } else if (args[0] === "add" && !args.includes("--help") && !args.includes("-h")) {
    const { add } = await import("./cli-add.ts")
    process.exitCode = await add(args.slice(1))
  } else if (args[0] === "help" || args.includes("--help") || args.includes("-h")) console.log(usage)
  else if (args.includes("--version") || args.includes("-v")) console.log(version)
  else if (!args.length || args[0] === "serve" || args[0].startsWith("-")) await serve(args)
  else {
    const { runCommand } = await import("./cli-commands.ts")
    process.exitCode = await runCommand(args)
  }
} catch (error) {
  console.error("sodium-mcp:", errorMessage(error))
  process.exitCode = 1
}
