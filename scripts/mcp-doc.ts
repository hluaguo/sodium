/** Serves the Sodium MCP README at /sodium-mcp.md, minus the mirror notice and with a link to the public repository. */
import { readFile, writeFile } from "node:fs/promises"

const readme = await readFile(new URL("../sodium-mcp/README.md", import.meta.url), "utf8")
const doc = readme
  .replace(/^> This repository is a read-only mirror[^\n]*\n\n/m, "")
  .replace("and clone this repository.", "and clone [sodium-mcp](https://github.com/hluaguo/sodium-mcp).")
await writeFile(new URL("../public/sodium-mcp.md", import.meta.url), doc)
