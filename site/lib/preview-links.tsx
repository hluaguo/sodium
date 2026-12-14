import { previewHref } from "./catalog"
import { CopyButton } from "./copy"
import { exampleInfo } from "./example-info"
import { theme } from "./theme"

function embedExample(id: string, settings = "") {
  const { item, title } = exampleInfo(id)!
  const frame = document.createElement("iframe")
  frame.src = location.origin + previewHref(id) + settings
  frame.title = title + " · Sodium"
  frame.loading = "lazy"
  frame.width = "100%"
  frame.height = item.layer === "template" ? "800" : item.showcase ? "640" : "400"
  frame.style.border = "0"
  return frame.outerHTML
}

export function PreviewLinks(props: { id: string; settings?: string }) {
  return (
    <div class="preview-links">
      <CopyButton
        label="Copy preview link"
        text={() => location.origin + previewHref(props.id, theme()) + (props.settings ?? "")}
      />
      <CopyButton label="Copy embed" text={() => embedExample(props.id, props.settings)} />
    </div>
  )
}
