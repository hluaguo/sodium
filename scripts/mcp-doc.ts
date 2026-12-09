/** Serves the Sodium MCP README at /sodium-mcp.md. */
import { readFile, writeFile } from "node:fs/promises"

const readme = await readFile(new URL("../sodium-mcp/README.md", import.meta.url), "utf8")
await writeFile(new URL("../public/sodium-mcp.md", import.meta.url), readme)
