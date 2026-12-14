import { DiffLines, type DiffLine } from "@/components/ui/diff-lines"

const lines: DiffLine[] = [
  { type: "ctx", text: "function formatCount(value: number) {" },
  { type: "del", text: "  return String(value)" },
  { type: "add", text: '  const units = new Intl.NumberFormat("en", {' },
  { type: "add", text: '    notation: "compact",' },
  { type: "add", text: "  })" },
  { type: "add", text: "  return units.format(value)" },
  { type: "ctx", text: "}" },
]

export function Example(props: { lineNumbers?: boolean; wrap?: boolean } = {}) {
  return (
    <div style={{ width: "min(100%, 28rem)", "min-width": 0 }}>
      <DiffLines
        label="Format count"
        lines={lines}
        lineNumbers={props.lineNumbers === false ? false : [18, 21]}
        wrap={props.wrap ?? true}
      />
    </div>
  )
}
