import { lstatSync } from "node:fs"
import { writeFile } from "node:fs/promises"
import { extname, resolve } from "node:path"
import { parseArgs } from "node:util"
import { createContext } from "./context.ts"
import { components } from "./tools/components.ts"
import { errorOutput, type ToolContext, type ToolOutput } from "./tools/define.ts"
import { ToolError } from "./util/errors.ts"
import { isRecord } from "./util/json.ts"

const flag = { type: "boolean" } as const
const value = { type: "string" } as const
const browser = {
  width: value,
  height: value,
  theme: value,
  "reduced-motion": flag,
  region: value,
  accessibility: flag,
  a11y: flag,
  out: value,
}

function number(input?: string) {
  if (input === undefined) return
  if (!input.trim() || !Number.isFinite(Number(input))) throw new ToolError(`Expected a number, received '${input}'.`)
  return Number(input)
}

function pageOptions(
  url: string,
  flags: { width?: string; height?: string; theme?: string; "reduced-motion"?: boolean },
) {
  return {
    url,
    width: number(flags.width),
    height: number(flags.height),
    theme: flags.theme,
    reduced_motion: flags["reduced-motion"],
    snapshot: "none",
  }
}

export function parseCommand([command, ...args]: string[]) {
  if (command === "components" || command === "find") {
    const { values, positionals } = parseArgs({
      args: args.map((arg, i) =>
        arg === "--recipe" && (!args[i + 1] || args[i + 1].startsWith("-")) ? "--recipe=" : arg,
      ),
      allowPositionals: true,
      options: {
        layer: value,
        uses: value,
        direct: flag,
        "parts-of": value,
        name: value,
        source: value,
        "start-line": value,
        lines: value,
        recipe: value,
        tokens: value,
        framework: value,
        limit: value,
        offset: value,
      },
    })
    const input = components.input.parse({
      query: positionals.join(" ") || undefined,
      layer: values.layer,
      uses: values.uses,
      direct: values.direct,
      parts_of: values["parts-of"],
      name: values.name,
      source: values.source,
      start_line: number(values["start-line"]),
      lines: number(values.lines),
      recipe: values.recipe === "" ? true : values.recipe,
      tokens: values.tokens,
      framework: values.framework,
      limit: number(values.limit),
      offset: number(values.offset),
    })
    return { command: "components", input } as const
  }

  if (command === "inspect") {
    const { values, positionals } = parseArgs({
      args,
      allowPositionals: true,
      options: {
        ...browser,
        viewports: value,
        "full-region": flag,
        padding: value,
        "scroll-y": value,
        style: value,
        "no-audit": flag,
        document: flag,
        performance: flag,
        "fail-on-findings": flag,
      },
    })
    if (positionals.length !== 1) throw new ToolError("Expected inspect <url>.")
    return {
      command,
      page: pageOptions(positionals[0], values),
      out: values.out,
      failOnFindings: values["fail-on-findings"],
      input: {
        viewports: values.viewports?.split(",").map(number),
        region: values.region,
        full_region: values["full-region"],
        padding: number(values.padding),
        scroll_y: number(values["scroll-y"]),
        style_property: values.style,
        audit: !values["no-audit"],
        accessibility: values.accessibility || values.a11y,
        document: values.document,
        performance: values.performance,
        image: values.out !== undefined,
      },
    } as const
  }

  if (command !== "capture" && command !== "compare") throw new ToolError(`Unknown command '${command}'. See --help.`)
  const { values, positionals } = parseArgs({
    args,
    allowPositionals: true,
    options: {
      ...browser,
      click: value,
      hover: value,
      focus: value,
      key: value,
      idle: flag,
      duration: value,
      frames: value,
      "playback-rate": value,
      "show-cursor": flag,
      video: value,
      url: value,
      "reduced-motion-candidate": flag,
      diff: flag,
    },
  })
  const actions = (["click", "hover", "focus", "key", "idle"] as const).filter((key) => values[key] !== undefined)
  if (actions.length > 1) throw new ToolError("Choose one of --click, --hover, --focus, --key or --idle.")
  const kind = actions[0] ?? "idle"
  const action =
    kind === "idle" ? { kind } : kind === "key" ? { kind, key: values.key } : { kind, target: values[kind] }
  const reduced = values["reduced-motion-candidate"]
  if (command === "capture") {
    if (positionals.length !== 1) throw new ToolError("Expected capture <url>.")
    if (values.url !== undefined || reduced || values.diff)
      throw new ToolError("--url, --reduced-motion-candidate and --diff require compare.")
    if (values.video !== undefined) {
      if (extname(values.video).toLowerCase() !== ".mp4") throw new ToolError("Expected --video FILE.mp4.")
      if (values.out !== undefined && resolve(values.video) === resolve(values.out))
        throw new ToolError("--video and --out require different paths.")
    }
  } else {
    if (values["show-cursor"]) throw new ToolError("--show-cursor requires capture.")
    if (values.video !== undefined) throw new ToolError("--video requires capture.")
    if (values.url !== undefined ? positionals.length !== 0 || !reduced : positionals.length !== 2)
      throw new ToolError("Expected compare <urlA> <urlB> or compare --url <url> --reduced-motion-candidate.")
    if (reduced && values["reduced-motion"])
      throw new ToolError("Use --reduced-motion-candidate alone to change motion.")
  }
  return {
    command,
    page: pageOptions(values.url ?? positionals[0], values),
    out: values.out,
    video: values.video,
    candidate: values.url ?? positionals[1],
    reduced,
    diff: values.diff,
    input: {
      action,
      region: values.region,
      duration_ms: number(values.duration),
      frames: number(values.frames),
      playback_rate: number(values["playback-rate"]),
      show_cursor: values["show-cursor"],
      accessibility: values.accessibility || values.a11y,
    },
  } as const
}

type Command = ReturnType<typeof parseCommand>

async function execute(command: Command, context: ToolContext): Promise<ToolOutput> {
  if (command.command === "components") return components.run(command.input, context)
  const { open } = await import("./tools/page.ts")
  const { inspect, capture, compare } = await import("./tools/capture.ts")
  const page = open.input.parse(command.page)
  if (command.command === "inspect") {
    const input = inspect.parse!(command.input)
    await open.run(page, context)
    return inspect.run(input, context)
  }

  const { recordCapture } = await import("./capture/record.ts")
  const input = capture.parse!(command.input)
  const { session } = context
  const record = async (url: string, reducedMotion: boolean, saveAs?: string) => {
    await open.run({ ...page, url, reduced_motion: reducedMotion }, context)
    const { report, image, failed } = await recordCapture(session.current(), session.captures, {
      ...input,
      save_as: saveAs,
      image: command.command === "capture" && command.out !== undefined,
    })
    return { value: report, image, failed }
  }
  if (command.command === "capture") return record(page.url, page.reduced_motion)

  const comparison = compare.input.parse({
    baseline: "baseline",
    candidate: "candidate",
    frames: command.input.frames,
    image: command.out !== undefined,
    diff: command.out !== undefined && command.diff,
  })
  const before = await record(page.url, page.reduced_motion, comparison.baseline)
  if (before.failed) return before
  const after = await record(command.candidate, command.reduced || page.reduced_motion, comparison.candidate)
  if (after.failed) return after
  return compare.run(comparison, context)
}

function hasFindings(report: unknown): boolean {
  if (!isRecord(report)) return false
  if (Array.isArray(report.viewports)) return report.viewports.some(hasFindings)
  return [report.auditSummary, report.accessibility].some(
    (audit) => isRecord(audit) && typeof audit.total === "number" && audit.total > 0,
  )
}

export async function runCommand(args: string[]) {
  const context = createContext()
  try {
    const command = parseCommand(args)
    const video = command.command === "capture" ? command.video : undefined
    if (video) {
      for (const file of [video, command.out]) {
        if (file !== undefined && lstatSync(file, { throwIfNoEntry: false }))
          throw new ToolError(`File already exists: ${file}. Choose a new path for this capture.`)
      }
    }
    const { value, image, failed } = await execute(command, context)
    if (failed) {
      console.error(JSON.stringify(value))
      return 1
    }
    if (video) {
      const { writeVideo } = await import("./cli-video.ts")
      const coverage = await writeVideo(video, context.session.captures.get("latest"))
      if (isRecord(value)) Object.assign(value, coverage)
    }
    if (command.out !== undefined && image) await writeFile(command.out, image, { flag: video ? "wx" : "w" })
    console.log(JSON.stringify(value))
    return command.command === "inspect" && command.failOnFindings && hasFindings(value) ? 2 : 0
  } catch (error) {
    console.error(JSON.stringify(errorOutput(error).value))
    return 1
  } finally {
    await context.session.close()
  }
}
