import type { JSX } from "@solidjs/web"
import type { ChangeDetails } from "@ui-sdk/core"
import type { SegmentedControlValueChangeReason } from "@ui-sdk/core/segmented-control"
import { SegmentedControl, SegmentedControlItem } from "./segmented-control"
import { createMemo, createSignal, For, Show } from "solid-js"
import { CopyButton } from "./copy-button"
import { ColorSwatch } from "./color-swatch"
import { Tabs, TabsList, TabsPanel, TabsTab } from "./tabs"
import { Toggle } from "./toggle"
import {
  BRAND_SURFACE_HEX,
  formatBrandColor,
  formatBrandTokensCss,
  formatTypeScaleCss,
  inspectBrandMark,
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
  preview: () => JSX.Element
}

export type BrandKitProps = {
  name: string
  version?: string
  label?: string
  marks: BrandMark[]
  palette: BrandColor[]
  typography: BrandTypeface[]
  section?: BrandKitSection
  defaultSection?: BrandKitSection
  onSectionChange?: (section: BrandKitSection) => void
  surface?: BrandSurface
  defaultSurface?: BrandSurface
  onSurfaceChange?: (surface: BrandSurface, details: ChangeDetails<SegmentedControlValueChangeReason>) => void
  colorFormat?: BrandColorFormat
  defaultColorFormat?: BrandColorFormat
  onColorFormatChange?: (format: BrandColorFormat, details: ChangeDetails<SegmentedControlValueChangeReason>) => void
  onCopy?: (payload: BrandCopyPayload) => void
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

export function BrandKit(props: BrandKitProps) {
  const [internalSection, setInternalSection] = createSignal<BrandKitSection | undefined>(undefined)
  const [internalSurface, setInternalSurface] = createSignal<BrandSurface | undefined>(undefined)
  const [internalFormat, setInternalFormat] = createSignal<BrandColorFormat | undefined>(undefined)
  const [showGrid, setShowGrid] = createSignal(false)
  const [selectedFamilyId, setSelectedFamilyId] = createSignal<string | undefined>(undefined)
  const [selectedWeight, setSelectedWeight] = createSignal<number | undefined>(undefined)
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
            size="xs"
            value={surface()}
            onValueChange={handleSurfaceChange}
          >
            <SegmentedControlItem value="light">Light</SegmentedControlItem>
            <SegmentedControlItem value="dark">Dark</SegmentedControlItem>
          </SegmentedControl>

          <CopyButton
            size="sm"
            label="Copy CSS"
            aria-label="Copy CSS tokens"
            text={formatBrandTokensCss(props.name, props.palette, props.typography)}
            onCopy={(value) => props.onCopy?.({ kind: "tokens", id: "tokens", label: "CSS tokens", value })}
          />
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
              {(mark) => (
                <div data-sd-brand-mark="" data-grid={showGrid() ? "" : undefined}>
                  <div
                    data-sd-brand-mark-stage=""
                    onPointerMove={inspectBrandMark}
                    onPointerLeave={inspectBrandMark}
                    onPointerCancel={inspectBrandMark}
                  >
                    <div data-sd-brand-mark-plane="">
                      <ConstructionGrid />
                      <div data-sd-brand-mark-art="">{mark.preview()}</div>
                    </div>
                  </div>
                  <div data-sd-brand-mark-foot="">
                    <div data-sd-brand-mark-meta="">
                      <strong>{mark.name}</strong>
                      <small>
                        {mark.usage} · {mark.spec}
                      </small>
                    </div>
                    <CopyButton
                      variant="ghost"
                      size="sm"
                      label="SVG"
                      aria-label={`Copy ${mark.name} SVG`}
                      text={mark.svg}
                      onCopy={(value) => props.onCopy?.({ kind: "svg", id: mark.id, label: `${mark.name} SVG`, value })}
                    />
                  </div>
                </div>
              )}
            </For>
          </div>
        </TabsPanel>

        <TabsPanel value="palette">
          <div data-sd-brand-toolbar="">
            <span data-sd-brand-hint="">Contrast vs {BRAND_SURFACE_HEX[surface()]}</span>
            <SegmentedControl
              aria-label="Color format"
              size="xs"
              value={colorFormat()}
              onValueChange={handleFormatChange}
            >
              <SegmentedControlItem value="hex">HEX</SegmentedControlItem>
              <SegmentedControlItem value="oklch">OKLCH</SegmentedControlItem>
              <SegmentedControlItem value="token">Token</SegmentedControlItem>
            </SegmentedControl>
          </div>

          <div data-sd-brand-palette="">
            <For each={props.palette}>
              {(color) => (
                <ColorSwatch
                  label={color.name}
                  hex={color.hex}
                  value={formatBrandColor(color, colorFormat())}
                  description={color.role}
                  compareTo={BRAND_SURFACE_HEX[surface()]}
                  onCopy={(value) =>
                    props.onCopy?.({ kind: "color", id: color.id, label: `${color.name} (${value})`, value })
                  }
                />
              )}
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
                      size="xs"
                      value={tf().id}
                      onValueChange={(next) => {
                        if (next) setSelectedFamilyId(next)
                      }}
                    >
                      <For each={props.typography}>
                        {(family) => <SegmentedControlItem value={family.id}>{family.name}</SegmentedControlItem>}
                      </For>
                    </SegmentedControl>
                  </Show>

                  <SegmentedControl
                    aria-label="Font weight"
                    size="xs"
                    value={String(activeWeight())}
                    onValueChange={(next) => {
                      if (next) setSelectedWeight(Number(next))
                    }}
                  >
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
                    {(step) => (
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
                        <CopyButton
                          variant="ghost"
                          size="sm"
                          label="CSS"
                          aria-label={`Copy ${step.role} CSS`}
                          text={formatTypeScaleCss(tf(), step, activeWeight())}
                          onCopy={(value) =>
                            props.onCopy?.({
                              kind: "type",
                              id: `${tf().id}:${step.id}`,
                              label: `${step.role} CSS`,
                              value,
                            })
                          }
                        />
                      </div>
                    )}
                  </For>
                </div>
              </>
            )}
          </Show>
        </TabsPanel>
      </Tabs>
    </section>
  )
}
