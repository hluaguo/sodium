import { clamp, mix, type FrameProps } from "./frame.ts"
import { fonts, type Font } from "./fonts.ts"

export type Pen = CanvasRenderingContext2D
export type RGB = [number, number, number]

export const soft = (t: number) => {
  t = clamp(t)
  return t * t * (3 - 2 * t)
}
export const step = (t: number, a: number, b: number) => soft((t - a) / (b - a))
export const spring = (t: number, over = 1.35) => {
  t = clamp(t)
  return 1 + (over + 1) * (t - 1) ** 3 + over * (t - 1) ** 2
}
export const clock = (minutes: number) =>
  String(Math.floor(minutes / 60) % 24).padStart(2, "0") + ":" + String(Math.floor(minutes % 60)).padStart(2, "0")

export function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
export function hash(x: number, y: number) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}
export function noise(x: number, y: number) {
  const i = Math.floor(x),
    j = Math.floor(y),
    u = soft(x - i),
    v = soft(y - j)
  return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v)
}
export function fbm(x: number, y: number, octaves = 4) {
  let sum = 0,
    a = 0.5
  for (; octaves--; a *= 0.5) {
    sum += a * noise(x, y)
    x = x * 2.03 + 17
    y = y * 2.03 + 9
  }
  return sum
}

type Set = { font?: Font; weight?: number; italic?: boolean; align?: CanvasTextAlign; track?: number }
export function set(c: Pen, text: string, x: number, y: number, size: number, color: string | CanvasGradient, o: Set = {}) {
  const { font = "quiet", weight = 400, italic = false, align = "left", track = 0 } = o
  c.font = (italic ? "italic " : "") + weight + " " + size + "px " + fonts[font]
  c.letterSpacing = track + "px"
  c.textAlign = align
  c.textBaseline = "alphabetic"
  c.fillStyle = color
  c.fillText(text, align === "center" ? x + track / 2 : x, y)
  const width = c.measureText(text).width
  c.letterSpacing = "0px"
  return width
}
export function measure(c: Pen, text: string, size: number, o: Set = {}) {
  c.font = (o.italic ? "italic " : "") + (o.weight ?? 400) + " " + size + "px " + fonts[o.font ?? "quiet"]
  c.letterSpacing = (o.track ?? 0) + "px"
  const width = c.measureText(text).width
  c.letterSpacing = "0px"
  return width
}
export const fitted = (c: Pen, text: string, size: number, max: number, o: Set = {}) =>
  size * Math.min(1, max / Math.max(1, measure(c, text, size, o)))
const words = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}][\p{P}]*|[^\s\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]+\s*/gu
function broken(c: Pen, text: string, size: number, max: number, o: Set) {
  const lines = [""]
  for (const word of text.match(words) ?? []) {
    const line = lines[lines.length - 1]
    if (line && measure(c, (line + word).trimEnd(), size, o) > max) lines.push(word)
    else lines[lines.length - 1] = line + word
  }
  return lines.map((line) => line.trimEnd())
}
export function wrapped(c: Pen, text: string, size: number, max: number, o: Set = {}) {
  let lines = broken(c, text, size, max, o)
  for (let room = max * 0.95; lines.length > 1 && room > max * 0.5; room -= max * 0.05) {
    const next = broken(c, text, size, room, o)
    if (next.length > lines.length || next.some((line) => measure(c, line, size, o) > room)) break
    lines = next
  }
  return lines
}

export function ground(c: Pen, color: string | CanvasGradient | CanvasPattern) {
  c.fillStyle = color
  c.fillRect(0, 0, 1600, 900)
}
export function pill(c: Pen, x: number, y: number, w: number, h: number, r: number, color: string | CanvasGradient) {
  c.fillStyle = color
  c.beginPath()
  c.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2))
  c.fill()
}
export function disc(c: Pen, x: number, y: number, r: number, color: string | CanvasGradient) {
  c.fillStyle = color
  c.beginPath()
  c.arc(x, y, Math.max(0, r), 0, Math.PI * 2)
  c.fill()
}
export function rule(c: Pen, x: number, y: number, x2: number, y2: number, color: string, width = 1.5) {
  c.strokeStyle = color
  c.lineWidth = width
  c.beginPath()
  c.moveTo(x, y)
  c.lineTo(x2, y2)
  c.stroke()
}
export function path(c: Pen, points: readonly (readonly [number, number])[], color: string, width: number) {
  c.strokeStyle = color
  c.lineWidth = width
  c.beginPath()
  for (const [x, y] of points) c.lineTo(x, y)
  c.stroke()
}
export function at(c: Pen, x: number, y: number, k: number, angle: number, draw: () => void) {
  if (k <= 0) return
  c.save()
  c.translate(x, y)
  c.rotate(angle)
  c.scale(k, k)
  draw()
  c.restore()
}
export function alpha(c: Pen, level: number, draw: () => void) {
  if (level <= 0) return
  c.save()
  c.globalAlpha *= clamp(level)
  draw()
  c.restore()
}
/** Shadow sizes ignore the canvas transform, so convert them from scene units. */
export function shade(c: Pen, color: string, blur: number, y: number, draw: () => void) {
  const { a, b } = c.getTransform(),
    k = Math.hypot(a, b)
  c.save()
  c.shadowColor = color
  c.shadowBlur = blur * k
  c.shadowOffsetY = y * k
  draw()
  c.restore()
}
export function pointer(c: Pen, x: number, y: number, press = 0, size = 1.5) {
  at(c, x, y, size * (1 - 0.1 * press), 0, () => {
    const p = new Path2D("M0 0V23.5L5.6 18.4 9.4 27.2 13.6 25.4 9.9 16.8 17.4 16.4Z")
    shade(c, "#00000055", 5, 2, () => {
      c.fillStyle = "#111"
      c.fill(p)
    })
    c.strokeStyle = "#fff"
    c.lineWidth = 1.7
    c.lineJoin = "round"
    c.stroke(p)
  })
}

export function sheet(w = 1600, h = 900): [HTMLCanvasElement, Pen] {
  const canvas = document.createElement("canvas")
  canvas.width = w
  canvas.height = h
  return [canvas, canvas.getContext("2d", { willReadFrequently: true })!]
}
/** Bake artwork once per set of values. Two sets stay warm for a transition. */
export function baked<A extends unknown[], T>(make: (...args: A) => T) {
  const kept = new Map<string, T>()
  return (...args: A) => {
    const key = JSON.stringify(args)
    let value = kept.get(key)
    if (value === undefined) {
      value = make(...args)
      if (kept.size > 1) kept.delete(kept.keys().next().value!)
      kept.set(key, value)
    }
    return value
  }
}
export const rgb = (color: string): RGB =>
  (color[0] === "#" ? [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16)) : color.match(/\d+/g)!.slice(0, 3).map(Number)) as RGB
export const blend = (a: string, b: string, t: number) => {
  const x = rgb(a),
    y = rgb(b)
  return "rgb(" + x.map((v, i) => Math.round(mix(v, y[i], t))).join(" ") + ")"
}
/** Coordinates stay in the 1600 by 900 scene at any resolution. */
export function pixels(scale: number, shader: (x: number, y: number) => readonly number[], [left, top, width, height] = [0, 0, 1600, 900]) {
  const w = Math.round(width * scale),
    h = Math.round(height * scale)
  const [canvas, c] = sheet(w, h)
  const image = c.createImageData(w, h)
  for (let j = 0, i = 0; j < h; j++)
    for (let k = 0; k < w; k++, i += 4) {
      const v = shader(left + k / scale, top + j / scale)
      image.data[i] = v[0]
      image.data[i + 1] = v[1]
      image.data[i + 2] = v[2]
      image.data[i + 3] = v[3] ?? 255
    }
  c.putImageData(image, 0, 0)
  return canvas
}
/** Paper with long soft clouds and fine tooth. */
export const stock = baked((color: string, cloud: number, tooth: number) => {
  const base = rgb(color)
  return pixels(0.5, (x, y) => {
    const v = cloud * (fbm(x / 150, y / 150, 3) - 0.45) + tooth * (hash(x * 2, y * 2) - 0.5)
    return base.map((channel) => channel + v)
  })
})
/** Uneven ink: soften the artwork, then break its edge with noise. */
export function press(art: HTMLCanvasElement, wear = 0.3, seed = 1) {
  const [out, c] = sheet(art.width, art.height)
  c.filter = "blur(.7px)"
  c.drawImage(art, 0, 0)
  c.filter = "none"
  const image = c.getImageData(0, 0, art.width, art.height)
  for (let y = 0, i = 3; y < art.height; y++)
    for (let x = 0; x < art.width; x++, i += 4) {
      const ink = image.data[i]
      if (!ink) continue
      const n = 0.5 * hash(x + seed, y) + 0.5 * noise(x / 3, y / 3)
      image.data[i] = 255 * clamp((ink / 255 - 0.28 - wear * (n - 0.35)) * 3.2) * (0.86 + 0.14 * noise(x / 40, y / 40))
    }
  c.putImageData(image, 0, 0)
  return out
}
export function multiply(c: Pen, draw: () => void) {
  c.save()
  c.globalCompositeOperation = "multiply"
  draw()
  c.restore()
}

type Field = { w: number; h: number; data: Float32Array }
let gl: WebGL2RenderingContext | null | undefined
let quad: WebGLBuffer | null = null
/** One WebGL context serves every shader. R is the size in pixels and T is seconds. */
export function shader(source: string) {
  let program: WebGLProgram | undefined
  let texture: WebGLTexture | null = null
  let field: Field | undefined
  return (c: Pen, seconds: number, values: Record<string, number | RGB> = {}, w = 1280, map?: Field) => {
    if (gl === undefined) gl = document.createElement("canvas").getContext("webgl2", { preserveDrawingBuffer: true, antialias: false })
    if (!gl) return false
    const g = gl
    if (!program) {
      program = g.createProgram()!
      for (const [type, code] of [
        [g.VERTEX_SHADER, "#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,0,1);}"],
        [g.FRAGMENT_SHADER, "#version 300 es\nprecision highp float;precision highp int;out vec4 o;uniform vec2 R;uniform float T;uniform sampler2D M;\n" + source],
      ] as const) {
        const part = g.createShader(type)!
        g.shaderSource(part, code)
        g.compileShader(part)
        if (!g.getShaderParameter(part, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(part) ?? "Could not compile the shader.")
        g.attachShader(program, part)
      }
      g.bindAttribLocation(program, 0, "p")
      g.linkProgram(program)
      if (!quad) {
        quad = g.createBuffer()
        g.bindBuffer(g.ARRAY_BUFFER, quad)
        g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW)
        g.enableVertexAttribArray(0)
        g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0)
      }
    }
    if (map && field !== map) {
      field = map
      texture ??= g.createTexture()
      g.bindTexture(g.TEXTURE_2D, texture)
      g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, true)
      g.getExtension("OES_texture_float_linear")
      g.texImage2D(g.TEXTURE_2D, 0, g.R16F, map.w, map.h, 0, g.RED, g.FLOAT, map.data)
      for (const key of [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER]) g.texParameteri(g.TEXTURE_2D, key, g.LINEAR)
      for (const key of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, key, g.CLAMP_TO_EDGE)
    }
    const h = Math.round((w * 9) / 16)
    if (g.canvas.width !== w || g.canvas.height !== h) {
      g.canvas.width = w
      g.canvas.height = h
    }
    g.viewport(0, 0, w, h)
    g.useProgram(program)
    if (texture) g.bindTexture(g.TEXTURE_2D, texture)
    g.uniform2f(g.getUniformLocation(program, "R"), w, h)
    g.uniform1f(g.getUniformLocation(program, "T"), seconds)
    for (const [key, value] of Object.entries(values)) {
      const at = g.getUniformLocation(program, key)
      if (typeof value === "number") g.uniform1f(at, value)
      else g.uniform3f(at, value[0] / 255, value[1] / 255, value[2] / 255)
    }
    g.drawArrays(g.TRIANGLES, 0, 3)
    g.flush()
    c.drawImage(g.canvas, 0, 0, 1600, 900)
    return true
  }
}

/** Contour a sampled field with marching squares. */
export function contour(c: Pen, grid: Float32Array, cols: number, cell: number, level: number) {
  const rows = grid.length / cols
  c.beginPath()
  for (let j = 0; j < rows - 1; j++)
    for (let i = 0; i < cols - 1; i++) {
      const q = [grid[j * cols + i], grid[j * cols + i + 1], grid[(j + 1) * cols + i + 1], grid[(j + 1) * cols + i]]
      const p: [number, number][] = []
      for (let e = 0; e < 4; e++) {
        const m = q[e] - level,
          n = q[(e + 1) % 4] - level
        if (m < 0 === n < 0) continue
        const s = m / (m - n)
        p.push(e === 0 ? [i + s, j] : e === 1 ? [i + 1, j + s] : e === 2 ? [i + 1 - s, j + 1] : [i, j + 1 - s])
      }
      for (let k = 0; k + 1 < p.length; k += 2) {
        c.moveTo(p[k][0] * cell, p[k][1] * cell)
        c.lineTo(p[k + 1][0] * cell, p[k + 1][1] * cell)
      }
    }
  c.stroke()
}

export const props = (title: string, subtitle: string, paper: string, ink: string, accent: string): FrameProps => ({
  title,
  subtitle,
  paper,
  ink,
  accent,
})

export function dimensions(image: CanvasImageSource): [number, number] {
  if ("videoWidth" in image) return [image.videoWidth, image.videoHeight]
  if ("naturalWidth" in image) return [image.naturalWidth, image.naturalHeight]
  if ("displayWidth" in image) return [image.displayWidth, image.displayHeight]
  return [Number(image.width), Number(image.height)]
}
export function clipped(c: Pen, x: number, y: number, w: number, h: number, r: number, draw: () => void) {
  if (w <= 0 || h <= 0) return
  c.save()
  c.beginPath()
  c.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2))
  c.clip()
  draw()
  c.restore()
}
