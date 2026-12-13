export const htmlBuild = String.raw`import { mkdir, readFile, writeFile } from "node:fs/promises"
import { build } from "vite"

const { output } = await build({
  build: {
    write: false,
    modulePreload: false,
    cssCodeSplit: false,
    assetsInlineLimit: Number.MAX_SAFE_INTEGER,
    license: { fileName: "licenses.txt" },
    rolldownOptions: { output: { codeSplitting: false } },
  },
})

const entry = output.find((file) => file.fileName === "index.html")
const script = output.find((file) => file.type === "chunk" && file.isEntry)
const style = output.find((file) => file.fileName.endsWith(".css"))
const licenses = output.find((file) => file.fileName === "licenses.txt")
if (!entry || !script || !style || !licenses || output.length !== 4 || script.imports.length || script.dynamicImports.length) {
  throw new Error("Expected one HTML entry, one self-contained module, one stylesheet and one license file.")
}

const notices = [
  await readFile("LICENSE", "utf8"),
  await readFile("public/font-licenses.txt", "utf8"),
  licenses.source,
].join("\n\n")
const escape = (text) => text.replace(/<\/(script|style)/gi, "<\\/$1")
const html = entry.source.replace(/<script\b[^>]*\bsrc="[^"]+"[^>]*><\/script>|<link\b[^>]*\brel="stylesheet"[^>]*>|<\/body>/g, (tag) => {
  if (tag.includes(script.fileName)) return '<script type="module">' + escape(script.code) + "</script>"
  if (tag.includes(style.fileName)) return "<style>" + escape(style.source) + "</style>"
  if (tag === "</body>") return '<script type="text/plain" id="licenses">' + escape(notices) + "</script>\n  </body>"
  return tag
})
if (!html.includes(escape(script.code)) || !html.includes(escape(style.source)) || !html.includes(escape(notices))) {
  throw new Error("Could not inline the Vite entry and styles.")
}

await mkdir("dist", { recursive: true })
await writeFile("dist/sodium.html", html)
console.log("Open dist/sodium.html in a browser.")
`
