import { createEffect, createSignal, For } from "solid-js"
import { Input } from "@/components/ui/input"
import { CopyButton } from "../lib/copy"
import { ArrowIcon, ResetIcon, ToolIcon } from "../lib/icons"
import { pagePreviewLink } from "../lib/starter"
import { StarterComposition } from "../lib/starter-composition"
import { columnChoices, headingLimit, pageGaps, type PageLayout } from "../lib/starter-layout"
import { previewPalette } from "../lib/theme-controls"
import { defaultTheme, themeVars, type ThemeSettings } from "../lib/theme-settings"

export function PageSettings(props: {
  page: PageLayout
  id: string
  name: string
  change: (page: PageLayout) => void
}) {
  const width = () => props.page.widths[props.id] ?? 12
  return (
    <div class="starter-page-options">
      <div class="starter-page-control">
        <span>Width</span>
        <div role="group" aria-label={props.name + " width"}>
          <For each={columnChoices}>
            {([span, label, name]) => (
              <button
                type="button"
                title={name}
                aria-label={name}
                aria-pressed={width() === span ? "true" : "false"}
                onClick={() => props.change({ ...props.page, widths: { ...props.page.widths, [props.id]: span } })}
              >
                <svg width="16" height="12" viewBox="0 0 16 12" aria-hidden="true" fill="currentColor">
                  <rect x="0" y="0" width="16" height="12" rx="2" fill-opacity="0.16" />
                  <rect x="0" y="0" width={(span / 12) * 16} height="12" rx="2" />
                </svg>
                {label}
              </button>
            )}
          </For>
        </div>
      </div>
      <div class="starter-page-control">
        <span>Gap</span>
        <div role="group" aria-label="Page spacing">
          <For each={pageGaps}>
            {(gap) => (
              <button
                type="button"
                aria-pressed={props.page.gap === gap ? "true" : "false"}
                onClick={() => props.change({ ...props.page, gap })}
              >
                {gap}px
              </button>
            )}
          </For>
        </div>
      </div>
      <Input
        aria-label="Page heading"
        placeholder="Page heading"
        maxlength={headingLimit}
        value={props.page.heading}
        onValueChange={(heading) => props.change({ ...props.page, heading })}
      />
    </div>
  )
}

export function PageStage(props: {
  items: string[]
  page: PageLayout
  selected: string
  onSelect: (id: string) => void
  dark: boolean
  appearance?: ThemeSettings
}) {
  const [phone, setPhone] = createSignal(false)
  const [reset, setReset] = createSignal(0)
  const preview = () => pagePreviewLink(props.items, props.page, props.dark, props.appearance)
  let canvas: HTMLDivElement | undefined
  let picked: string | undefined
  createEffect(
    () => [props.selected, props.items.indexOf(props.selected)] as const,
    ([id, index]) => {
      const fromPreview = picked === id
      picked = undefined
      if (fromPreview || !canvas) return
      const section = canvas.querySelector<HTMLElement>(".sodium-grid > [data-selected]")
      if (!section) return
      const item = section.getBoundingClientRect()
      const box = canvas.getBoundingClientRect()
      if (index === 0) canvas.scrollTop = 0
      else if (item.top < box.top || item.bottom > box.bottom) canvas.scrollTop += item.top - box.top - props.page.gap
    },
  )
  return (
    <section class="starter-preview" aria-label="Page preview">
      <header class="starter-preview-head" data-agent-hidden>
        <div class="starter-sizes" role="group" aria-label="Preview width">
          <For each={["Fit", "Phone"] as const}>
            {(name) => (
              <button
                type="button"
                aria-label={name}
                title={name}
                aria-pressed={phone() === (name === "Phone") ? "true" : "false"}
                onClick={() => setPhone(name === "Phone")}
              >
                <ToolIcon name={name === "Phone" ? "phone" : "monitor"} />
              </button>
            )}
          </For>
        </div>
        <button
          type="button"
          class="starter-tool"
          aria-label="Reset page preview"
          title="Reset"
          onClick={() => setReset((n) => n + 1)}
        >
          <ResetIcon />
        </button>
        <CopyButton ariaLabel="Copy preview link" size="icon" text={() => location.origin + preview()} />
        <a class="starter-tool" href={preview()} aria-label="Preview" title="Preview" target="_blank" rel="noopener">
          <ArrowIcon />
        </a>
      </header>
      <div
        class="starter-canvas starter-page-canvas"
        data-phone={phone() ? "" : undefined}
        data-sodium-block
        ref={canvas}
        style={{
          ...previewPalette(props.dark),
          ...themeVars(props.appearance ?? defaultTheme),
          "color-scheme": props.dark ? "dark" : "light",
        }}
      >
        <For each={[reset()]}>
          {() => (
            <StarterComposition
              embedded
              items={props.items}
              page={props.page}
              selected={props.selected}
              onSelect={(id) => {
                picked = id
                props.onSelect(id)
              }}
            />
          )}
        </For>
      </div>
    </section>
  )
}
