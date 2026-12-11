import { existsSync, readdirSync } from "node:fs"
import { homedir } from "node:os"
import { delimiter, join } from "node:path"
import { chromium, type Browser } from "playwright-core"

const MOUSE = "--blink-settings=primaryHoverType=2,availableHoverTypes=2,primaryPointerType=4,availablePointerTypes=4"

export async function launchBrowser(): Promise<Browser> {
  const executablePath = findChrome()
  const options = { executablePath, headless: true, args: [MOUSE, "--no-first-run", "--no-default-browser-check"] }
  try {
    return await chromium.launch(options)
  } catch (error) {
    if (!String(error).includes("No usable sandbox")) throw error
    return await chromium.launch({ ...options, chromiumSandbox: false })
  }
}

export function findChrome(): string {
  const configured = process.env.CHROME_PATH
  if (configured) {
    if (!existsSync(configured)) throw new Error(`CHROME_PATH=${configured} does not exist.`)
    return configured
  }
  const candidates = [...platformBrowsers(), ...playwrightChromium()]
  const found = candidates.find((path) => existsSync(path))
  if (!found) {
    throw new Error(
      "No Chrome or Chromium found. Install Google Chrome, or set CHROME_PATH to a Chrome or Chromium executable.",
    )
  }
  return found
}

function platformBrowsers(): string[] {
  if (process.platform === "darwin") {
    return ["Google Chrome", "Chromium", "Microsoft Edge", "Google Chrome Canary"].flatMap((app) => [
      `/Applications/${app}.app/Contents/MacOS/${app}`,
      join(homedir(), "Applications", `${app}.app`, "Contents", "MacOS", app),
    ])
  }
  if (process.platform === "win32") {
    const roots = [process.env.LOCALAPPDATA, process.env.PROGRAMFILES, process.env["PROGRAMFILES(X86)"]]
    const relative = [
      "Google\\Chrome\\Application\\chrome.exe",
      "Chromium\\Application\\chrome.exe",
      "Microsoft\\Edge\\Application\\msedge.exe",
    ]
    return roots.filter((root): root is string => !!root).flatMap((root) => relative.map((path) => join(root, path)))
  }
  const names = [
    "google-chrome-stable",
    "google-chrome",
    "chromium",
    "chromium-browser",
    "microsoft-edge-stable",
    "microsoft-edge",
  ]
  const path = (process.env.PATH ?? "").split(delimiter).filter(Boolean)
  return names.flatMap((name) => path.map((dir) => join(dir, name)))
}

function playwrightChromium(): string[] {
  const cache =
    process.env.PLAYWRIGHT_BROWSERS_PATH ??
    (process.platform === "darwin"
      ? join(homedir(), "Library", "Caches", "ms-playwright")
      : process.platform === "win32"
        ? join(process.env.LOCALAPPDATA ?? homedir(), "ms-playwright")
        : join(homedir(), ".cache", "ms-playwright"))
  let builds: string[]
  try {
    builds = readdirSync(cache)
      .filter((name) => /^chromium-\d+$/.test(name))
      .sort((a, b) => Number(b.slice(9)) - Number(a.slice(9)))
  } catch {
    return []
  }
  const relative =
    process.platform === "darwin"
      ? [
          "chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing",
          "chrome-mac/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing",
          "chrome-mac/Chromium.app/Contents/MacOS/Chromium",
        ]
      : process.platform === "win32"
        ? ["chrome-win64/chrome.exe", "chrome-win/chrome.exe"]
        : ["chrome-linux64/chrome", "chrome-linux/chrome"]
  return builds.flatMap((build) => relative.map((path) => join(cache, build, path)))
}
