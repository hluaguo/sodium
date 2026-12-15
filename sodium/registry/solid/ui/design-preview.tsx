import { Dynamic } from "@solidjs/web"
import { createEffect, createMemo, createSignal, For, Show } from "solid-js"
import {
  designPin,
  formatDesignPin,
  initialSelection,
  previewIcons,
  previewLabel,
  previewSize,
  previewSizes,
  previewTokens,
  type DesignPreviewProps,
  type PreviewSelection,
  type PreviewSizes,
  type PreviewTheme,
  type PreviewViewport,
} from "@/lib/sodium-design-preview"
import { Button } from "./button"
import { CopyButton } from "./copy-button"
import { Input } from "./input"
import { SegmentedControl, SegmentedControlItem } from "./segmented-control"
import { StatusGlyph } from "./status-glyph"
import "./design-preview.css"

export type {
  DesignPin,
  DesignPreviewProps,
  PreviewElementSpec,
  PreviewTheme,
  PreviewViewport,
} from "@/lib/sodium-design-preview"
export { formatDesignPin }

function Icon(props: { name: keyof typeof previewIcons }) {
  return (
    <svg
      data-sd-preview-icon=""
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path d={previewIcons[props.name]} />
    </svg>
  )
}

export function DesignPreview(props: DesignPreviewProps) {
  const [mode, setMode] = createSignal(() => props.defaultDesignMode ?? true)
  const [selection, setSelection] = createSignal(() => initialSelection(props))
  const [sent, setSent] = createSignal(false)
  const [sizes, setSizes] = createSignal<PreviewSizes>(new Map())
  let canvas!: HTMLDivElement
  const issues = createMemo(() => props.elements.filter((element) => element.issue))
  const issue = () => issues().find((element) => element.id === selection().elementId)?.issue
  const viewport = createMemo(() => selection().viewport)
  const pin = createMemo(() => designPin(props, selection(), sizes()))
  const targets = () => canvas.querySelectorAll<HTMLElement>("[data-preview-id]")
  createEffect(
    () => [props.elements, viewport(), mode()] as const,
    () => {
      const nodes = targets()
      const measure = () => setSizes(previewSizes(nodes))
      measure()
      const observer = new ResizeObserver(measure)
      nodes.forEach((node) => observer.observe(node))
      return () => observer.disconnect()
    },
  )
  createEffect(selection, (current, prior) => {
    if (prior && (prior.elementId !== null || current.elementId !== null)) {
      props.onPinChange?.(designPin(props, current, previewSizes(targets())))
    }
  })
  const update = (patch: Partial<PreviewSelection>) => {
    const next = { ...selection(), ...patch }
    if (selection().elementId !== next.elementId) next.note = ""
    setSelection(next)
    setSent(false)
  }
  const clear = () => {
    canvas.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus({ preventScroll: true })
    update({ elementId: null })
  }
  const send = () => {
    const current = pin()
    if (!current || !props.onSendPin) return
    props.onSendPin(current)
    setSent(true)
  }

  return (
    <section
      data-slot="design-preview"
      data-sodium-block=""
      data-design-mode={mode() ? "" : undefined}
      data-viewport={viewport()}
      aria-label="Design preview"
    >
      <header data-slot="design-preview-toolbar">
        <div data-sd-preview-address="">
          <Icon name="globe" />
          <code title={props.url}>{props.url}</code>
          <span role="status">
            <StatusGlyph status={issues().length ? "waiting" : "complete"} />
            {issues().length ? `${issues().length} a11y ${issues().length === 1 ? "note" : "notes"}` : "0 issues"}
          </span>
        </div>
        <SegmentedControl<PreviewViewport>
          size="xs"
          aria-label="Preview viewport"
          value={viewport()}
          onValueChange={(value) => value && update({ viewport: value })}
        >
          <SegmentedControlItem value="desktop" aria-label="Desktop" title="Desktop">
            <Icon name="desktop" />
            <span>Desktop</span>
          </SegmentedControlItem>
          <SegmentedControlItem value="mobile" aria-label="Mobile" title="Mobile">
            <Icon name="mobile" />
            <span>Mobile</span>
          </SegmentedControlItem>
        </SegmentedControl>
        <SegmentedControl<PreviewTheme>
          size="xs"
          aria-label="Preview theme"
          value={selection().theme}
          onValueChange={(theme) => theme && update({ theme })}
        >
          <SegmentedControlItem value="dark" aria-label="Dark" title="Dark">
            <Icon name="dark" />
            <span>Dark</span>
          </SegmentedControlItem>
          <SegmentedControlItem value="light" aria-label="Light" title="Light">
            <Icon name="light" />
            <span>Light</span>
          </SegmentedControlItem>
        </SegmentedControl>
        <Button
          size="sm"
          variant={mode() ? "primary" : "outline"}
          aria-pressed={mode() ? "true" : "false"}
          onClick={() => setMode(!mode())}
        >
          <Icon name="inspect" />
          Design mode
        </Button>
      </header>
      <div data-sd-preview-body="">
        <div data-sd-preview-stage="">
          <div
            ref={canvas}
            data-slot="design-preview-canvas"
            data-theme={selection().theme}
            role="group"
            aria-label="Page preview"
          >
            {props.elements.length === 0 && <span>No elements to preview</span>}
            <For each={props.elements}>
              {(element) => (
                <Button
                  variant="ghost"
                  data-preview-id={element.id}
                  data-preview-slot={element.slot}
                  style={{
                    width: `${element.bounds.width}px`,
                    "min-height": `${element.bounds.height}px`,
                    "border-radius": element.styles.radius,
                    padding: element.styles.padding,
                    font: `${element.styles.font}, var(--sd-font)`,
                  }}
                  disabled={!mode()}
                  aria-label={mode() ? previewLabel(element, props.elements) : element.label}
                  aria-pressed={mode() ? (selection().elementId === element.id ? "true" : "false") : undefined}
                  onClick={() => update({ elementId: element.id })}
                >
                  {element.slot === "summary" && <Icon name="summary" />}
                  {element.slot === "caption" && <Icon name="caption" />}
                  <For each={element.label.split("\n")}>{(line) => <span>{line}</span>}</For>
                  {element.slot === "button" && <Icon name="button" />}
                  <span data-sd-preview-bounds="" aria-hidden="true">
                    <span>{element.slot}</span>
                    <span>{previewSize(sizes().get(element.id) ?? element.bounds)}</span>
                  </span>
                </Button>
              )}
            </For>
          </div>
        </div>
        <Show when={mode()}>
          <aside data-slot="design-preview-inspector" aria-label="Element inspector">
            <div data-sd-preview-title="">
              <Icon name="pin" />
              <Dynamic component={`h${props.headingLevel ?? 2}` as const} data-slot="design-preview-title">
                {pin() ? "Pinned element" : "Inspect element"}
              </Dynamic>
              <Show when={pin()}>
                <Button size="sm" variant="ghost" aria-label="Clear pin" title="Clear pin" onClick={clear}>
                  <Icon name="close" />
                </Button>
              </Show>
            </div>
            <Show when={pin()} fallback={<p>Select an element in the preview to pin it here.</p>}>
              {(current) => (
                <>
                  <div data-sd-preview-target="" aria-live="polite">
                    <strong>{current().slot}</strong>
                    <span>{previewSize(current().bounds)}</span>
                    <code>{current().selector}</code>
                  </div>
                  <dl data-sd-preview-tokens="">
                    <For each={previewTokens}>
                      {([key, label]) => (
                        <div>
                          <dt>{label}</dt>
                          <dd>{current().styles[key]}</dd>
                        </div>
                      )}
                    </For>
                  </dl>
                  <Show when={issue()}>
                    <div data-sd-preview-issue="">
                      <StatusGlyph status="waiting" />
                      {issue()}
                    </div>
                  </Show>
                  <div data-sd-preview-handoff="">
                    <label>
                      Fix note
                      <Input
                        placeholder="Describe the change…"
                        value={selection().note}
                        onValueChange={(note) => update({ note })}
                      />
                    </label>
                    <CopyButton label="Copy context" text={formatDesignPin(current())} size="sm" variant="ghost" />
                    <Button size="sm" onClick={send} disabled={!props.onSendPin}>
                      <span aria-live="polite">{sent() ? "Sent to agent" : "Send to agent"}</span>
                      <Icon name={sent() ? "check" : "send"} />
                    </Button>
                  </div>
                </>
              )}
            </Show>
          </aside>
        </Show>
      </div>
    </section>
  )
}
