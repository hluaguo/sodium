import { mkdir, readFile, writeFile } from "node:fs/promises"
import { renderCssTheme, renderTailwindTheme } from "../registry/tokens.ts"

export async function generateThemes(rootUrl = new URL("../", import.meta.url)): Promise<void> {
  const license = await readFile(new URL("LICENSE", rootUrl), "utf8")
  const styles = new URL("registry/shared/styles/", rootUrl)
  await mkdir(styles, { recursive: true })
  await Promise.all([
    writeFile(new URL("theme.css", styles), renderCssTheme(license)),
    writeFile(new URL("theme-tailwind.css", styles), renderTailwindTheme(license)),
  ])
}

if (import.meta.main) await generateThemes()
