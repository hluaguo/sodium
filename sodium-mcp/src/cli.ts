#!/usr/bin/env node
/** Serves Sodium MCP over stdio. The browser starts on the first sodium_open and closes with the client. */
import { serveStdio } from "@modelcontextprotocol/server/stdio"
import { createContext, createServer } from "./server.ts"

const context = createContext()
const handle = serveStdio(() => createServer(context), {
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
