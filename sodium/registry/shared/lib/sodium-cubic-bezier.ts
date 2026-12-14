export type BezierCurve = readonly [x1: number, y1: number, x2: number, y2: number]

const keywords = new Map<string, BezierCurve>([
  ["linear", [0, 0, 1, 1]],
  ["ease", [0.25, 0.1, 0.25, 1]],
  ["ease-in", [0.42, 0, 1, 1]],
  ["ease-out", [0, 0, 0.58, 1]],
  ["ease-in-out", [0.42, 0, 0.58, 1]],
])

export function isBezierCurve(value: unknown): value is BezierCurve {
  return (
    Array.isArray(value) &&
    value.length === 4 &&
    [0, 1, 2, 3].every((i) => Number.isFinite(value[i]) && (i % 2 === 1 || (value[i] >= 0 && value[i] <= 1)))
  )
}

export function parseBezier(css: string): BezierCurve | undefined {
  const value = css.trim().toLowerCase()
  const keyword = keywords.get(value)
  if (keyword) return [...keyword]
  const match = /^cubic-bezier\(([^()]*)\)$/.exec(value)
  if (!match) return
  const parts = match[1].split(",").map((part) => part.trim())
  if (parts.length !== 4 || parts.some((part) => !/^[+-]?(?:\d+|\d*\.\d+)(?:e[+-]?\d+)?$/.test(part))) return
  const curve = parts.map(Number)
  if (isBezierCurve(curve)) return curve
}

export function bezierCss(curve: BezierCurve) {
  if (!isBezierCurve(curve))
    throw new RangeError("Expected four finite coordinates with both x values between 0 and 1.")
  return `cubic-bezier(${curve.join(", ")})`
}

function coordinate(t: number, first: number, second: number) {
  const u = 1 - t
  return 3 * u * u * t * first + 3 * u * t * t * second + t * t * t
}

export function bezierProgress(curve: BezierCurve, time: number) {
  if (time <= 0) return 0
  if (time >= 1) return 1
  const [x1, y1, x2, y2] = curve
  if (x1 === y1 && x2 === y2) return time
  let left = 0
  let right = 1
  for (let i = 0; i < 36; i++) {
    const t = (left + right) / 2
    const x = coordinate(t, x1, x2)
    if (x === time) return coordinate(t, y1, y2)
    if (x < time) left = t
    else right = t
  }
  return coordinate((left + right) / 2, y1, y2)
}
