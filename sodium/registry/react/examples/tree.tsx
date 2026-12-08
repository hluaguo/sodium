import { Tree, type TreeItemData } from "@/components/ui/tree"

const files: TreeItemData[] = [
  {
    value: "src",
    label: "src",
    children: [
      { value: "src/main.ts", label: "main.ts" },
      {
        value: "src/components",
        label: "components",
        children: [{ value: "src/components/card.tsx", label: "card.tsx" }],
      },
    ],
  },
  { value: "docs", label: "docs", children: [{ value: "docs/guide.md", label: "guide.md" }] },
  { value: "readme", label: "README.md" },
]

function Example(props: { checkable?: boolean; disabled?: boolean } = {}) {
  return (
    <div style={{ width: "min(100%, 20rem)" }}>
      <Tree
        aria-label="Project files"
        items={files}
        defaultExpanded={["src"]}
        defaultValue="src/main.ts"
        expandOnPress
        checkable={props.checkable}
        disabled={props.disabled}
      />
    </div>
  )
}

export { Example }
