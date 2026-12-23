import { spawn } from "node:child_process"
import { once } from "node:events"
import { existsSync } from "node:fs"
import { extname, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { installKit } from "./frames-kit.ts"
import { registryUrl } from "./registry/client.ts"

const SCRIPT = "kit/scripts/frames.mjs"

async function kitFolder() {
  const chosen = process.env.SODIUM_FRAMES_DIR
  if (chosen) {
    if (!existsSync(resolve(chosen, SCRIPT))) throw new Error(`SODIUM_FRAMES_DIR=${chosen} has no ${SCRIPT}.`)
    return chosen
  }
  const checkout = fileURLToPath(new URL("../../frames/", import.meta.url))
  return existsSync(resolve(checkout, SCRIPT)) ? checkout : installKit(registryUrl())
}

export async function frames(args: string[], capture = false) {
  const folder = await kitFolder()
  const child = spawn(process.execPath, ["--disable-warning=ExperimentalWarning", resolve(folder, SCRIPT), ...args], {
    stdio: ["inherit", capture ? "pipe" : "inherit", "inherit"],
    env: {
      ...process.env,
      SODIUM_BROWSER: new URL("./browser/launch" + extname(import.meta.url), import.meta.url).href,
      SODIUM_CLI_ENTRY: resolve(process.argv[1]),
    },
  })
  let output = ""
  child.stdout?.setEncoding("utf8").on("data", (text: string) => (output += text))
  const [status, signal] = (await once(child, "close")) as [number | null, string | null]
  return { status: status ?? (signal === "SIGINT" ? 130 : 1), output }
}
