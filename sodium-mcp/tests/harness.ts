/** Connects an MCP client to the server over stdio, as an agent's client would. */
import assert from "node:assert/strict"
import { createServer, type Server } from "node:http"
import { readFile } from "node:fs/promises"
import type { AddressInfo } from "node:net"
import { extname, join } from "node:path"
import { Client } from "@modelcontextprotocol/client"
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio"
import { createCanvas, loadImage, type Image } from "@napi-rs/canvas"

export type Report = Record<string, any>
type Content = { type: string; text?: string; data?: string; mimeType?: string }

export type Connection = {
  client: Client
  /** Call a tool that must succeed. Returns the JSON report and any images. */
  call: (name: string, args?: Record<string, unknown>) => Promise<[Report, Content[]]>
  /** Call a tool and return its result without asserting success. */
  raw: (
    name: string,
    args?: Record<string, unknown>,
  ) => Promise<{ isError: boolean; report: Report; images: Content[] }>
  close: () => Promise<void>
}

const SERVER = new URL("../src/cli.ts", import.meta.url).pathname

export async function connect(env: Record<string, string> = {}): Promise<Connection> {
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [process.env.SODIUM_MCP_SERVER ?? SERVER],
    env: { ...(process.env as Record<string, string>), ...env },
    stderr: "inherit",
  })
  const client = new Client({ name: "sodium-mcp-tests", version: "0.0.0" })
  await client.connect(transport)
  const raw = async (name: string, args: Record<string, unknown> = {}) => {
    const result = (await client.callTool({ name, arguments: args })) as { content: Content[]; isError?: boolean }
    const [text, ...images] = result.content
    return { isError: !!result.isError, report: JSON.parse(text.text!) as Report, images }
  }
  return {
    client,
    raw,
    call: async (name, args = {}) => {
      const result = await raw(name, args)
      assert.ok(!result.isError, `${name} failed: ${JSON.stringify(result.report)}`)
      return [result.report, result.images]
    },
    close: () => client.close(),
  }
}

/** The report without the console field, for exact comparisons. */
export function withoutConsole(report: Report) {
  const { console: _, ...rest } = report
  return rest
}

export async function picture(images: Content[]): Promise<Image> {
  assert.equal(images.length, 1)
  assert.equal(images[0].mimeType, "image/jpeg")
  return loadImage(Buffer.from(images[0].data!, "base64"))
}

/** One pixel's RGB values. */
export function pixel(image: Image, x: number, y: number) {
  const context = createCanvas(image.width, image.height).getContext("2d")
  context.drawImage(image, 0, 0)
  return Array.from(context.getImageData(x, y, 1, 1).data.subarray(0, 3))
}

/** Python-style truthiness: empty arrays and objects are false. Reports use them as "nothing". */
export function truthy(value: unknown) {
  if (Array.isArray(value)) return value.length > 0
  if (value && typeof value === "object") return Object.keys(value).length > 0
  return !!value
}

export function jpegBytes(images: Content[]) {
  return Buffer.from(images[0].data!, "base64")
}

const TYPES: Record<string, string> = { ".html": "text/html", ".json": "application/json" }

/** Serve files from a map of path to contents, or a directory, on a free local port. */
export async function serve(files: Record<string, string> | string): Promise<{ url: string; close(): Promise<void> }> {
  const server: Server = createServer(async (request, response) => {
    const path = decodeURIComponent(new URL(request.url ?? "/", "http://localhost").pathname)
    const name = path === "/" ? "index.html" : path.slice(1)
    try {
      const body = typeof files === "string" ? await readFile(join(files, name)) : files[name]
      if (body === undefined) throw new Error("missing")
      response.writeHead(200, { "content-type": TYPES[extname(name)] ?? "application/octet-stream" })
      response.end(body)
    } catch {
      response.writeHead(404)
      response.end()
    }
  })
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve))
  const { port } = server.address() as AddressInfo
  return {
    url: `http://127.0.0.1:${port}/`,
    close: () => new Promise((resolve) => server.close(() => resolve())),
  }
}
