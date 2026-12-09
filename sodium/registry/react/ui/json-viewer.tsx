"use client"
import { useMemo, useState, type CSSProperties } from "react"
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

function Rows({ items, wrapped }: { items: JsonNode[]; wrapped: string[] }) {
  return items.map((item) => {
    const color = jsonColor(item)
    return (
      <TreeItem key={item.value} value={item.value} branch={!!item.children}>
        <TreeItemLabel data-kind={item.kind} data-sd-json-wrapped={wrapped.includes(item.value) ? "" : undefined}>
          {item.children && (
            <TreeItemIndicator>
              <svg
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="m6 4 4 4-4 4" />
              </svg>
            </TreeItemIndicator>
          )}
          <span data-sd-json-key="">{item.label}</span>
          {item.children ? (
            <span data-sd-json-summary="">
              <span aria-hidden="true">{item.kind === "array" ? "[ ]" : "{ }"}</span> {jsonSummary(item)}
            </span>
          ) : (
            <span data-sd-json-value="">
              {color && (
                <span
                  data-sd-json-swatch=""
                  aria-hidden="true"
                  style={{ "--sd-json-swatch": color } as CSSProperties}
                />
              )}
              {item.text}
            </span>
          )}
        </TreeItemLabel>
        {item.children && (
          <TreeGroup>
            <Rows items={item.children} wrapped={wrapped} />
          </TreeGroup>
        )}
      </TreeItem>
    )
  })
}

function WrapIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M2.5 4h11M2.5 8h9a2 2 0 0 1 0 4H8m1.5-1.5L8 12l1.5 1.5M2.5 12h3" />
    </svg>
  )
}

export function JsonViewer(props: JsonViewerProps) {
  const [tree] = useState(() => createTreeController())
  const nodes = useMemo(() => jsonNodes(props.data), [props.data])
  const [defaultExpanded] = useState(() => jsonExpandedToDepth(nodes, props.expandDepth ?? 1))
  const [wrapped, setWrapped] = useState<string[]>([])
  const [wrapAll, setWrapAll] = useState(!!props.defaultWrap)
  const toggleWrap = (value: string) =>
    setWrapped((list) => (list.includes(value) ? list.filter((item) => item !== value) : [...list, value]))
  return (
    <div data-slot="json-viewer" data-wrap={wrapAll ? "" : undefined}>
      {props.toolbar !== false && (
        <div data-sd-json-toolbar="">
          <Toggle
            size="sm"
            pressed={wrapAll}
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
      )}
      <Tree
        aria-label={props.label ?? "JSON"}
        items={nodes}
        mode="none"
        controller={tree}
        expanded={props.expanded}
        defaultExpanded={defaultExpanded}
        onExpandedChange={(expanded) => props.onExpandedChange?.(expanded)}
        onAction={(value) => toggleWrap(value)}
      >
        <Rows items={nodes} wrapped={wrapped} />
      </Tree>
    </div>
  )
}
