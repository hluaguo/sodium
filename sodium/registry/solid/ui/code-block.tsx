import { createMemo, For, Show } from "solid-js"
import type { JSX } from "@solidjs/web"
import { createParts } from "@ui-sdk/solid/primitive"
import { buttonAttrs } from "./button"
import { CopyButton } from "./copy-button"
import "./code-block.css"
import { codeBlockPrimitive, codeHighlightSet, codeLines, type CodeBlockProps } from "@/lib/sodium-code-block"

export type { CodeBlockProps }
const { Root, Toggle } = createParts(codeBlockPrimitive, { root: "figure", toggle: "button" })

/**
 * Source code with an optional file header, copy, line numbers and marked lines.
 * Emphasis is monochrome: comments recede, keywords carry weight, nothing is tinted.
 */
export function CodeBlock(props: CodeBlockProps) {
  const lines = createMemo(() => codeLines(props.code, props.language))
  const marked = createMemo(() => codeHighlightSet(props.highlight))
  const title = () => props.filename
  const name = () => props.label ?? props.filename ?? (props.language ? `${props.language} code` : "Code")
  const limit = () => props.collapsedLines ?? Number.POSITIVE_INFINITY
  // The copy button sits beside the root, not inside it, so both frameworks
  // register the code block before its button on the agent bridge.
  return (
    <div data-sd-code-frame="">
      <Root
        code={props.code}
        expanded={props.expanded}
        defaultExpanded={props.defaultExpanded}
        onExpandedChange={props.onExpandedChange}
        aria-label={name()}
        data-wrap={props.wrap ? "" : undefined}
        data-line-numbers={props.lineNumbers ? "" : undefined}
        style={{ "--sd-code-digits": String(lines().length).length } as JSX.CSSProperties}
      >
        {(state) => {
          const folds = () => lines().length > limit()
          const shown = () => (folds() && !state.expanded ? lines().slice(0, limit()) : lines())
          return (
            <>
              <Show when={title()}>
                <figcaption data-sd-code-head="">
                  <span data-sd-code-title="">{title()}</span>
                </figcaption>
              </Show>
              <pre data-sd-code-body="" tabindex="0" role="region" aria-label={`${name()} source`}>
                <code>
                  <For each={shown()} keyed={false}>
                    {(line, index) => (
                      <span data-sd-code-line="" data-highlighted={marked().has(index + 1) ? "" : undefined}>
                        <For each={line()}>
                          {(token) =>
                            token.kind === "plain" ? token.text : <span data-token={token.kind}>{token.text}</span>
                          }
                        </For>
                      </span>
                    )}
                  </For>
                </code>
              </pre>
              <Show when={folds()}>
                <Toggle {...buttonAttrs("ghost", "sm")} data-sd-code-toggle="">
                  {state.expanded ? "Show fewer lines" : `Show all ${lines().length} lines`}
                </Toggle>
              </Show>
            </>
          )
        }}
      </Root>
      <span data-sd-code-copy="">
        <CopyButton
          text={props.code}
          label={`Copy ${props.filename ?? props.label ?? "code"}`}
          variant="ghost"
          size="icon"
        />
      </span>
    </div>
  )
}
