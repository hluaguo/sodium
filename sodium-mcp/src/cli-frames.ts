import { spawn } from "node:child_process"
import { once } from "node:events"
import { existsSync } from "node:fs"
import { resolve } from "node:path"
import { fileURLToPath } from "node:url"

export async function frames(args: string[]) {
  const folder = process.env.SODIUM_FRAMES_DIR ?? fileURLToPath(new URL("../../frames/", import.meta.url))
  const script = resolve(folder, "kit/scripts/frames.mjs")
  if (!existsSync(script)) {
    throw new Error("Set SODIUM_FRAMES_DIR to your local Sodium Frames directory containing kit/scripts/frames.mjs.")
  }
  const child = spawn(process.execPath, [script, ...args], {
    stdio: "inherit",
    env: { ...process.env, SODIUM_CLI_ENTRY: resolve(process.argv[1]) },
  })
  const [status, signal] = (await once(child, "close")) as [number | null, string | null]
  return status ?? (signal === "SIGINT" ? 130 : 1)
}
