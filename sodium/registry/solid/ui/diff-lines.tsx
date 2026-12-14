import { createMemo, For } from "solid-js"
import { diffRows, type DiffLine, type DiffLinesProps } from "@/lib/sodium-diff-lines"
import "./diff-lines.css"

export type { DiffLine, DiffLinesProps }

export function DiffLines(props: DiffLinesProps) {
  const layout = createMemo(() => diffRows(props.lines, props.lineNumbers))
  return (
    <div
      data-slot="diff-lines"
      role="group"
      dir="ltr"
      aria-label={props.label ?? "Code changes"}
      data-wrap={props.wrap ? "" : undefined}
      data-line-numbers={props.lineNumbers ? "" : undefined}
      style={{ "--sd-diff-digits": layout().width }}
    >
      <For each={layout().rows} keyed={false}>
        {(row) => (
          <div data-slot="diff-line" data-type={row().type}>
            {props.lineNumbers ? (
              <>
                <span data-sd-diff-number="" aria-hidden="true">
                  {row().before}
                </span>
                <span data-sd-diff-number="" aria-hidden="true">
                  {row().after}
                </span>
              </>
            ) : null}
            <span data-sd-diff-sign="" aria-hidden="true">
              {row().sign}
            </span>
            <span data-sd-diff-code="">
              {row().change ? <span data-sd-diff-kind="">{row().change} </span> : null}
              {row().text}
            </span>
          </div>
        )}
      </For>
    </div>
  )
}
