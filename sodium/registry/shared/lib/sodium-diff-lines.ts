export type DiffLine = { type: "add" | "del" | "ctx"; text: string }
export type DiffLinesProps = {
  lines: readonly DiffLine[]
  label?: string
  lineNumbers?: boolean | readonly [number, number]
  wrap?: boolean
}

const sign = { add: "+", del: "−", ctx: " " }
const change = { add: "Added", del: "Removed", ctx: "" }

export function diffRows(lines: readonly DiffLine[], numbering: DiffLinesProps["lineNumbers"]) {
  let [before, after] = typeof numbering === "object" ? numbering : [1, 1]
  const rows = lines.map(({ type, text }) => ({
    type,
    text,
    sign: sign[type],
    change: change[type],
    before: type === "add" ? undefined : before++,
    after: type === "del" ? undefined : after++,
  }))
  return { rows, width: Math.max(2, String(Math.max(before, after) - 1).length) + "ch" }
}
