import { Button, buttonAttrs } from "@/components/ui/button"
import { CopyButton } from "./copy"
import { previewHref, starterHref } from "./catalog"
import { framework } from "./framework"
import { ArrowIcon } from "./icons"
import { notify } from "./notify"
import { starterExample, type Starter } from "./starter"
import { theme } from "./theme"
import { tokenSystem } from "./token-system"

export function StarterDownload(props: { starter: Starter; compact?: boolean }) {
  const download = async () => {
    const project = props.starter
    try {
      const { downloadStarter } = await import("./starter-archive")
      await downloadStarter(project)
    } catch (error) {
      notify("Couldn’t download the starter", {
        error: true,
        description: error instanceof Error ? error.message : "Check your connection and try again.",
      })
    }
  }
  return (
    <Button
      variant={props.compact ? "outline" : "primary"}
      size={props.compact ? "sm" : "md"}
      disabled={!props.starter.items.length}
      onClick={download}
    >
      <svg
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        stroke-width="1.5"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="M8 2v8m-3-3 3 3 3-3M2.5 10v2A1.5 1.5 0 0 0 4 13.5h8a1.5 1.5 0 0 0 1.5-1.5v-2" />
      </svg>
      {props.compact ? "Download starter" : "Download ZIP"}
    </Button>
  )
}

function embedExample(id: string, settings = "") {
  const { item, title } = starterExample(id)!
  const frame = document.createElement("iframe")
  frame.src = location.origin + previewHref(id) + settings
  frame.title = title + " · Sodium"
  frame.loading = "lazy"
  frame.width = "100%"
  frame.height = item.layer === "template" ? "800" : item.block ? "640" : "400"
  frame.style.border = "0"
  return frame.outerHTML
}

export function ExampleStarter(props: { id: string; settings?: string }) {
  return (
    <div class="example-starter" data-agent-hidden>
      <StarterDownload
        compact
        starter={{ items: [props.id], show: props.id, framework: framework(), tokens: tokenSystem() }}
      />
      <a {...buttonAttrs("ghost", "sm")} href={starterHref([props.id], framework(), tokenSystem())}>
        Customize <ArrowIcon />
      </a>
      <CopyButton
        label="Copy preview link"
        text={() => location.origin + previewHref(props.id, theme()) + (props.settings ?? "")}
      />
      <CopyButton label="Copy embed" text={() => embedExample(props.id, props.settings)} />
    </div>
  )
}
