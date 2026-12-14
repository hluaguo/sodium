import { mkdir, readFile, writeFile } from "node:fs/promises"
import { renderCssTheme, renderTailwindTheme } from "../registry/tokens.ts"

export async function generateThemes(rootUrl = new URL("../", import.meta.url)): Promise<void> {
  const license = await readFile(new URL("LICENSE", rootUrl), "utf8")
  const styles = new URL("registry/shared/styles/", rootUrl)
  await mkdir(styles, { recursive: true })
  async function update(name: string, css: string) {
    const path = new URL(name, styles)
    if ((await readFile(path, "utf8").catch(() => undefined)) !== css) await writeFile(path, css)
  }
  await Promise.all([
    update("theme.css", renderCssTheme(license)),
    update("theme-tailwind.css", renderTailwindTheme(license)),
  ])
}

if (import.meta.main) await generateThemes()
