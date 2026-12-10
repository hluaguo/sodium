import type { JSX } from "@solidjs/web"
import type { ChangeDetails } from "@ui-sdk/core"
import type { SegmentedControlValueChangeReason } from "@ui-sdk/core/segmented-control"
import { Button as ButtonPrimitive } from "@ui-sdk/solid/button"
import { SegmentedControl, SegmentedControlIndicator, SegmentedControlItem } from "@ui-sdk/solid/segmented-control"
import { createMemo, createSignal, For, onCleanup, Show } from "solid-js"
import { Button } from "./button"
import { Tabs, TabsList, TabsPanel, TabsTab } from "./tabs"
import { Toggle } from "./toggle"
import {
  BRAND_SURFACE_HEX,
  contrastInk,
  contrastRatio,
  copyBrandText,
  formatBrandColor,
  formatBrandTokensCss,
  formatContrast,
  formatTypeScaleCss,
  weightLabel,
  type BrandColor,
  type BrandColorFormat,
  type BrandCopyPayload,
  type BrandKitSection,
  type BrandMarkBase,
  type BrandSurface,
  type BrandTypeface,
  type BrandTypeScale,
} from "@/lib/sodium-brand-kit"
import "./brand-kit.css"

export type {
  BrandColor,
  BrandColorFormat,
  BrandCopyPayload,
  BrandKitSection,
  BrandSurface,
  BrandTypeface,
  BrandTypeScale,
}

export type BrandMark = BrandMarkBase & {
  /** Rendered vector mark shown inside the preview stage. */
  preview: () => JSX.Element
}

export type BrandKitProps = {
  /** Brand or design system name shown in the header. */
  name: string
  /** Optional compact edition or version stamp (e.g. `"v2.4"`). */
  version?: string
  /** Accessible name for the brand kit region. Defaults to `"<name> brand kit"`. */
  label?: string
  marks: BrandMark[]
  palette: BrandColor[]
  typography: BrandTypeface[]
  /** Controlled active section tab. */
  section?: BrandKitSection
  /** Starting section tab when uncontrolled. Defaults to `"marks"`. */
  defaultSection?: BrandKitSection
  onSectionChange?: (section: BrandKitSection) => void
  /** Controlled preview surface polarity (`"light"` or `"dark"`). */
  surface?: BrandSurface
  /** Starting preview surface when uncontrolled. Defaults to `"light"`. */
  defaultSurface?: BrandSurface
  onSurfaceChange?: (surface: BrandSurface, details: ChangeDetails<SegmentedControlValueChangeReason>) => void
  /** Controlled color token representation in the palette panel. */
  colorFormat?: BrandColorFormat
  /** Starting color format when uncontrolled. Defaults to `"hex"`. */
  defaultColorFormat?: BrandColorFormat
  onColorFormatChange?: (format: BrandColorFormat, details: ChangeDetails<SegmentedControlValueChangeReason>) => void
  /** Called whenever the user copies an SVG, color token, type CSS rule, or full token sheet. */
  onCopy?: (payload: BrandCopyPayload) => void
}

function CopyIcon() {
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
      <rect x="5.5" y="5.5" width="8" height="8" rx="1.5" />
      <path d="M10.5 5.5V4A1.5 1.5 0 0 0 9 2.5H4A1.5 1.5 0 0 0 2.5 4v5A1.5 1.5 0 0 0 4 10.5h1.5" />
    </svg>
  )
}

function CheckIcon() {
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
      <path d="m3.5 8.5 3 3 6-6.5" />
    </svg>
  )
}

function ConstructionGrid() {
  return (
    <svg
      data-sd-brand-grid=""
      viewBox="0 0 160 90"
      preserveAspectRatio="none"
      fill="none"
      stroke="currentColor"
      stroke-width="1"
      aria-hidden="true"
    >
      <rect x="20" y="14" width="120" height="62" stroke-dasharray="2 3" vector-effect="non-scaling-stroke" />
      <line x1="80" y1="0" x2="80" y2="90" vector-effect="non-scaling-stroke" />
      <line x1="0" y1="45" x2="160" y2="45" vector-effect="non-scaling-stroke" />
      <line x1="20" y1="0" x2="20" y2="90" vector-effect="non-scaling-stroke" />
      <line x1="140" y1="0" x2="140" y2="90" vector-effect="non-scaling-stroke" />
    </svg>
  )
}

/**
 * A practical monochrome visual identity showcase: switch preview polarity between
 * light and dark surfaces, inspect mark construction grids, check live WCAG palette
 * contrast across formats, test type weights and scale steps, and copy clean assets.
 */
export function BrandKit(props: BrandKitProps) {
  const [internalSection, setInternalSection] = createSignal<BrandKitSection | undefined>(undefined)
  const [internalSurface, setInternalSurface] = createSignal<BrandSurface | undefined>(undefined)
  const [internalFormat, setInternalFormat] = createSignal<BrandColorFormat | undefined>(undefined)
  const [showGrid, setShowGrid] = createSignal(false)
  const [selectedFamilyId, setSelectedFamilyId] = createSignal<string | undefined>(undefined)
  const [selectedWeight, setSelectedWeight] = createSignal<number | undefined>(undefined)
  const [copiedKey, setCopiedKey] = createSignal<string | null>(null)
  const [announcement, setAnnouncement] = createSignal("")

  let copyTimer: ReturnType<typeof setTimeout> | undefined
  onCleanup(() => {
    if (copyTimer) clearTimeout(copyTimer)
  })

  const section = createMemo<BrandKitSection>(
    () => props.section ?? internalSection() ?? props.defaultSection ?? "marks",
  )
  const surface = createMemo<BrandSurface>(() => props.surface ?? internalSurface() ?? props.defaultSurface ?? "light")
  const colorFormat = createMemo<BrandColorFormat>(
    () => props.colorFormat ?? internalFormat() ?? props.defaultColorFormat ?? "hex",
  )
  const activeTypeface = createMemo<BrandTypeface | undefined>(() => {
    const id = selectedFamilyId()
    return props.typography.find((tf) => tf.id === id) ?? props.typography[0]
  })
  const activeWeight = createMemo<number>(() => {
    const tf = activeTypeface()
    if (!tf?.weights.length) return 400
    const preferred = selectedWeight() ?? 400
    return tf.weights.includes(preferred) ? preferred : tf.weights[0]
  })

  const triggerCopy = async (key: string, payload: BrandCopyPayload) => {
    if (!(await copyBrandText(payload.value))) {
      setCopiedKey(null)
      setAnnouncement(`Could not copy ${payload.label}`)
      return
    }
    setCopiedKey(key)
    setAnnouncement(`Copied ${payload.label}`)
    props.onCopy?.(payload)
    if (copyTimer) clearTimeout(copyTimer)
    copyTimer = setTimeout(() => {
      setCopiedKey((current) => (current === key ? null : current))
    }, 1800)
  }

  const handleSectionChange = (next: string | null) => {
    if (next !== "marks" && next !== "palette" && next !== "typography") return
    if (props.section === undefined) setInternalSection(next)
    props.onSectionChange?.(next)
  }

  const handleSurfaceChange = (next: string | null, details: ChangeDetails<SegmentedControlValueChangeReason>) => {
    if (next !== "light" && next !== "dark") return
    if (props.surface === undefined) setInternalSurface(next)
    props.onSurfaceChange?.(next, details)
  }

  const handleFormatChange = (next: string | null, details: ChangeDetails<SegmentedControlValueChangeReason>) => {
    if (next !== "hex" && next !== "oklch" && next !== "token") return
    if (props.colorFormat === undefined) setInternalFormat(next)
    props.onColorFormatChange?.(next, details)
  }

  return (
    <section
      data-slot="brand-kit"
      data-sodium-block=""
      data-surface={surface()}
      aria-label={props.label ?? `${props.name} brand kit`}
    >
      <header data-sd-brand-head="">
        <div data-sd-brand-identity="">
          <strong data-sd-brand-name="">{props.name}</strong>
          <Show when={props.version}>
            <span data-sd-brand-version="">{props.version}</span>
          </Show>
        </div>

        <div data-sd-brand-controls="">
          <SegmentedControl
            aria-label="Preview surface"
            data-sd-brand-segmented=""
            value={surface()}
            onValueChange={handleSurfaceChange}
          >
            <SegmentedControlIndicator />
            <SegmentedControlItem value="light">Light</SegmentedControlItem>
            <SegmentedControlItem value="dark">Dark</SegmentedControlItem>
          </SegmentedControl>

          <Button
            variant="outline"
            size="sm"
            data-sd-brand-copy-global=""
            data-copied={copiedKey() === "tokens" ? "" : undefined}
            aria-label="Copy CSS tokens"
            onClick={() => {
              void triggerCopy("tokens", {
                kind: "tokens",
                id: "tokens",
                label: "CSS tokens",
                value: formatBrandTokensCss(props.name, props.palette, props.typography),
              })
            }}
          >
            <Show when={copiedKey() === "tokens"} fallback={<CopyIcon />}>
              <CheckIcon />
            </Show>
            {copiedKey() === "tokens" ? "Copied" : "Copy CSS"}
          </Button>
        </div>
      </header>

      <Tabs value={section()} onValueChange={handleSectionChange}>
        <TabsList variant="underline" aria-label="Brand kit sections">
          <TabsTab value="marks">Marks</TabsTab>
          <TabsTab value="palette">Palette</TabsTab>
          <TabsTab value="typography">Typography</TabsTab>
        </TabsList>

        <TabsPanel value="marks">
          <div data-sd-brand-toolbar="">
            <span data-sd-brand-hint="">
              {props.marks.length} {props.marks.length === 1 ? "asset" : "assets"} · {surface()} surface
            </span>
            <Toggle
              variant="outline"
              size="sm"
              aria-label="Show construction grid"
              pressed={showGrid()}
              onPressedChange={(pressed) => setShowGrid(pressed)}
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
                <rect x="2.5" y="2.5" width="11" height="11" rx="1.5" />
                <path d="M8 2.5v11M2.5 8h11" />
              </svg>
              Grid
            </Toggle>
          </div>

          <div data-sd-brand-marks="">
            <For each={props.marks}>
              {(mark) => {
                const key = () => `mark:${mark.id}`
                const isCopied = () => copiedKey() === key()
                return (
                  <div data-sd-brand-mark="" data-grid={showGrid() ? "" : undefined}>
                    <div data-sd-brand-mark-stage="">
                      <ConstructionGrid />
                      <div data-sd-brand-mark-art="">{mark.preview()}</div>
                    </div>
                    <div data-sd-brand-mark-foot="">
                      <div data-sd-brand-mark-meta="">
                        <strong>{mark.name}</strong>
                        <small>
                          {mark.usage} · {mark.spec}
                        </small>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        data-sd-brand-copy=""
                        data-copied={isCopied() ? "" : undefined}
                        aria-label={`Copy ${mark.name} SVG`}
                        onClick={() => {
                          void triggerCopy(key(), {
                            kind: "svg",
                            id: mark.id,
                            label: `${mark.name} SVG`,
                            value: mark.svg,
                          })
                        }}
                      >
                        <Show when={isCopied()} fallback={<CopyIcon />}>
                          <CheckIcon />
                        </Show>
                        {isCopied() ? "Copied" : "SVG"}
                      </Button>
                    </div>
                  </div>
                )
              }}
            </For>
          </div>
        </TabsPanel>

        <TabsPanel value="palette">
          <div data-sd-brand-toolbar="">
            <span data-sd-brand-hint="">Contrast vs {BRAND_SURFACE_HEX[surface()]}</span>
            <SegmentedControl
              aria-label="Color format"
              data-sd-brand-segmented=""
              value={colorFormat()}
              onValueChange={handleFormatChange}
            >
              <SegmentedControlIndicator />
              <SegmentedControlItem value="hex">HEX</SegmentedControlItem>
              <SegmentedControlItem value="oklch">OKLCH</SegmentedControlItem>
              <SegmentedControlItem value="token">Token</SegmentedControlItem>
            </SegmentedControl>
          </div>

          <div data-sd-brand-palette="">
            <For each={props.palette}>
              {(color) => {
                const key = () => `color:${color.id}`
                const isCopied = () => copiedKey() === key()
                const formatted = () => formatBrandColor(color, colorFormat())
                const ratio = () => formatContrast(contrastRatio(color.hex, BRAND_SURFACE_HEX[surface()]))
                return (
                  <ButtonPrimitive
                    data-sd-brand-swatch=""
                    data-copied={isCopied() ? "" : undefined}
                    aria-label={`Copy ${color.name}`}
                    onClick={() => {
                      void triggerCopy(key(), {
                        kind: "color",
                        id: color.id,
                        label: `${color.name} (${formatted()})`,
                        value: formatted(),
                      })
                    }}
                  >
                    <span
                      data-sd-brand-chip=""
                      style={{
                        "background-color": color.hex,
                        color: contrastInk(color.hex),
                      }}
                    >
                      <span data-sd-brand-contrast="">{ratio()}</span>
                    </span>
                    <span data-sd-brand-swatch-info="">
                      <span data-sd-brand-swatch-top="">
                        <strong>{color.name}</strong>
                        <span data-sd-brand-swatch-status="">{isCopied() ? "Copied" : "Copy"}</span>
                      </span>
                      <code>{formatted()}</code>
                      <small>{color.role}</small>
                    </span>
                  </ButtonPrimitive>
                )
              }}
            </For>
          </div>
        </TabsPanel>

        <TabsPanel value="typography">
          <Show when={activeTypeface()}>
            {(tf) => (
              <>
                <div data-sd-brand-toolbar="">
                  <Show
                    when={props.typography.length > 1}
                    fallback={
                      <span data-sd-brand-hint="">
                        {tf().name} · {tf().role}
                      </span>
                    }
                  >
                    <SegmentedControl
                      aria-label="Typeface"
                      data-sd-brand-segmented=""
                      value={tf().id}
                      onValueChange={(next) => {
                        if (next) setSelectedFamilyId(next)
                      }}
                    >
                      <SegmentedControlIndicator />
                      <For each={props.typography}>
                        {(family) => <SegmentedControlItem value={family.id}>{family.name}</SegmentedControlItem>}
                      </For>
                    </SegmentedControl>
                  </Show>

                  <SegmentedControl
                    aria-label="Font weight"
                    data-sd-brand-segmented=""
                    value={String(activeWeight())}
                    onValueChange={(next) => {
                      if (next) setSelectedWeight(Number(next))
                    }}
                  >
                    <SegmentedControlIndicator />
                    <For each={tf().weights}>
                      {(w) => (
                        <SegmentedControlItem value={String(w)} aria-label={`${weightLabel(w)} ${w}`}>
                          {w}
                        </SegmentedControlItem>
                      )}
                    </For>
                  </SegmentedControl>
                </div>

                <div
                  data-sd-brand-specimen=""
                  style={{
                    "font-family": tf().stack,
                    "font-weight": String(activeWeight()),
                  }}
                >
                  <div data-sd-brand-specimen-top="">
                    <span data-sd-brand-glyph="">Aa</span>
                    <p data-sd-brand-sample="">{tf().sample}</p>
                  </div>
                  <div data-sd-brand-specimen-meta="">
                    <span>
                      {tf().name} · {weightLabel(activeWeight())} {activeWeight()}
                    </span>
                    <span>0123456789</span>
                  </div>
                </div>

                <div data-sd-brand-scale="">
                  <For each={tf().scale}>
                    {(step) => {
                      const key = () => `type:${tf().id}:${step.id}`
                      const isCopied = () => copiedKey() === key()
                      return (
                        <div data-sd-brand-scale-row="">
                          <div data-sd-brand-scale-label="">
                            <strong>{step.role}</strong>
                            <span>
                              {step.size} / {step.lineHeight}
                              {step.tracking ? ` · ${step.tracking}` : ""}
                            </span>
                          </div>
                          <span
                            data-sd-brand-scale-sample=""
                            style={{
                              "font-family": tf().stack,
                              "font-size": step.size,
                              "font-weight": String(activeWeight()),
                              "line-height": step.lineHeight,
                              ...(step.tracking ? { "letter-spacing": step.tracking } : {}),
                            }}
                          >
                            {step.sample}
                          </span>
                          <Button
                            variant="ghost"
                            size="sm"
                            data-sd-brand-copy=""
                            data-copied={isCopied() ? "" : undefined}
                            aria-label={`Copy ${step.role} CSS`}
                            onClick={() => {
                              void triggerCopy(key(), {
                                kind: "type",
                                id: `${tf().id}:${step.id}`,
                                label: `${step.role} CSS`,
                                value: formatTypeScaleCss(tf(), step, activeWeight()),
                              })
                            }}
                          >
                            <Show when={isCopied()} fallback={<CopyIcon />}>
                              <CheckIcon />
                            </Show>
                            {isCopied() ? "Copied" : "CSS"}
                          </Button>
                        </div>
                      )
                    }}
                  </For>
                </div>
              </>
            )}
          </Show>
        </TabsPanel>
      </Tabs>

      <span data-sd-brand-sr="" role="status" aria-live="polite">
        {announcement()}
      </span>
    </section>
  )
}
