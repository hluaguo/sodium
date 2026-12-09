import { createMemo, createSignal, For, Show } from "solid-js"
import type { JSX } from "@solidjs/web"
import { Button } from "./button"
import { CopyButton } from "./copy-button"
import { Toggle } from "./toggle"
import { Tree, TreeGroup, TreeItem, TreeItemIndicator, TreeItemLabel, createTreeController } from "./tree"
import "./json-viewer.css"
import {
  jsonColor,
  jsonExpandedToDepth,
  jsonNodes,
  jsonSummary,
  jsonText,
  type JsonNode,
} from "@/lib/sodium-json-viewer"

export type JsonViewerProps = {
  /** Any JSON-serializable value. */
  data: unknown
  /** Accessible name of the tree. Defaults to `"JSON"`. */
  label?: string
  /** Levels open at first. Defaults to `1`. */
  expandDepth?: number
  /** Controlled open branches, as paths like `$.items[0]`. */
  expanded?: string[]
  onExpandedChange?: (expanded: string[]) => void
  /** Wrap long values instead of truncating them, at first. Defaults to `false`. */
  defaultWrap?: boolean
  onWrapChange?: (wrap: boolean) => void
  /** Show Wrap, Expand all, Collapse all and Copy. Defaults to `true`. */
  toolbar?: boolean
}

function Rows(props: { items: JsonNode[]; wrapped: string[] }) {
  return (
    <For each={props.items}>
      {(item) => (
        <TreeItem value={item.value} branch={!!item.children}>
          <TreeItemLabel
            data-kind={item.kind}
            data-sd-json-wrapped={props.wrapped.includes(item.value) ? "" : undefined}
          >
            <Show when={item.children}>
              <TreeItemIndicator>
                <svg
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.5"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true"
                >
                  <path d="m6 4 4 4-4 4" />
                </svg>
              </TreeItemIndicator>
            </Show>
            <span data-sd-json-key="">{item.label}</span>
            <Show
              when={item.children}
              fallback={
                <span data-sd-json-value="">
                  <Show when={jsonColor(item)}>
                    {(color) => (
                      <span
                        data-sd-json-swatch=""
                        aria-hidden="true"
                        style={{ "--sd-json-swatch": color() } as JSX.CSSProperties}
                      />
                    )}
                  </Show>
                  {item.text}
                </span>
              }
            >
              <span data-sd-json-summary="">
                <span aria-hidden="true">{item.kind === "array" ? "[ ]" : "{ }"}</span> {jsonSummary(item)}
              </span>
            </Show>
          </TreeItemLabel>
          <Show when={item.children}>
            {(children) => (
              <TreeGroup>
                <Rows items={children()} wrapped={props.wrapped} />
              </TreeGroup>
            )}
          </Show>
        </TreeItem>
      )}
    </For>
  )
}

function WrapIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path d="M2.5 4h11M2.5 8h9a2 2 0 0 1 0 4H8m1.5-1.5L8 12l1.5 1.5M2.5 12h3" />
    </svg>
  )
}

export function JsonViewer(props: JsonViewerProps) {
  const tree = createTreeController()
  const nodes = createMemo(() => jsonNodes(props.data))
  const [wrapped, setWrapped] = createSignal<string[]>([])
  const [wrapAll, setWrapAll] = createSignal(() => !!props.defaultWrap)
  const toggleWrap = (value: string) =>
    setWrapped((list) => (list.includes(value) ? list.filter((item) => item !== value) : [...list, value]))
  return (
    <div data-slot="json-viewer" data-wrap={wrapAll() ? "" : undefined}>
      <Show when={props.toolbar !== false}>
        <div data-sd-json-toolbar="">
          <Toggle
            size="sm"
            pressed={wrapAll()}
            onPressedChange={(pressed) => {
              setWrapAll(pressed)
              props.onWrapChange?.(pressed)
            }}
          >
            <WrapIcon />
            Wrap
          </Toggle>
          <Button variant="ghost" size="sm" onClick={() => tree.expandAll()}>
            Expand all
          </Button>
          <Button variant="ghost" size="sm" onClick={() => tree.collapseAll()}>
            Collapse all
          </Button>
          <CopyButton text={jsonText(props.data)} label="Copy" variant="ghost" size="sm" />
        </div>
      </Show>
      <Tree
        aria-label={props.label ?? "JSON"}
        items={nodes()}
        mode="none"
        controller={tree}
        expanded={props.expanded}
        defaultExpanded={jsonExpandedToDepth(nodes(), props.expandDepth ?? 1)}
        onExpandedChange={(expanded) => props.onExpandedChange?.(expanded)}
        onAction={(value) => toggleWrap(value)}
      >
        <Rows items={nodes()} wrapped={wrapped()} />
      </Tree>
    </div>
  )
}
