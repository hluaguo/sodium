import { createMemo, createSignal, For, Show } from "solid-js"
import { weightLabel } from "@registry/shared/lib/sodium-brand-kit"
import { CopyButton } from "@/components/ui/copy-button"
import { ColorSwatch } from "@/components/ui/color-swatch"
import { buttonAttrs } from "@/components/ui/button"
import { SegmentedControl, SegmentedControlItem } from "@/components/ui/segmented-control"
import { Toggle } from "@/components/ui/toggle"
import {
  SODIUM_BRAND_ASSETS,
  SODIUM_BRAND_CSS,
  SODIUM_BRAND_PALETTE,
  SODIUM_BRAND_TYPOGRAPHY,
  SodiumMark,
  type BrandAsset,
  type BrandSwatch,
  type BrandTypeSpec,
} from "../lib/brand"
import "./brand.css"

type Surface = "light" | "dark"
type ColorFormat = "hex" | "oklch" | "token"

const SURFACE_HEX: Record<Surface, string> = {
  light: "#FAF9F6",
  dark: "#141311",
}

function DownloadIcon() {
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
      <path d="M8 2.5v7.5m0 0-3-3m3 3 3-3M2.5 12.5h11" />
    </svg>
  )
}

function GridIcon() {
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
      <rect x="2.5" y="2.5" width="11" height="11" rx="1.5" />
      <path d="M8 2.5v11M2.5 8h11" />
    </svg>
  )
}

function ConstructionGrid() {
  return (
    <svg
      class="brand-grid"
      viewBox="0 0 320 180"
      preserveAspectRatio="none"
      fill="none"
      stroke="currentColor"
      stroke-width="1"
      aria-hidden="true"
    >
      <rect x="40" y="28" width="240" height="124" stroke-dasharray="3 4" vector-effect="non-scaling-stroke" />
      <line x1="160" y1="0" x2="160" y2="180" vector-effect="non-scaling-stroke" />
      <line x1="0" y1="90" x2="320" y2="90" vector-effect="non-scaling-stroke" />
      <line x1="40" y1="0" x2="40" y2="180" vector-effect="non-scaling-stroke" />
      <line x1="280" y1="0" x2="280" y2="180" vector-effect="non-scaling-stroke" />
    </svg>
  )
}

function MarkPreview(props: { id: string }) {
  return (
    <>
      <Show when={props.id === "lockup"}>
        <span class="brand-stage-lockup">
          <SodiumMark size={40} />
          <span class="brand-stage-wordmark">Sodium</span>
        </span>
      </Show>
      <Show when={props.id === "signal"}>
        <SodiumMark size={56} />
      </Show>
      <Show when={props.id === "app-icon"}>
        <div class="brand-tile-showcase">
          <SodiumMark size={52} tile />
          <div class="brand-tab-chip" aria-hidden="true">
            <SodiumMark size={14} tile />
            <span>Sodium</span>
          </div>
        </div>
      </Show>
      <Show when={props.id === "mono"}>
        <SodiumMark size={56} mono />
      </Show>
    </>
  )
}

function initialSurface(): Surface {
  if (typeof document === "undefined") return "light"
  const explicit = document.documentElement.dataset.theme
  if (explicit === "light" || explicit === "dark") return explicit
  return matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"
}

export function BrandPage() {
  const [surface, setSurface] = createSignal<Surface>(initialSurface())
  const [showGrid, setShowGrid] = createSignal(false)
  const [format, setFormat] = createSignal<ColorFormat>("hex")
  const [typeId, setTypeId] = createSignal<BrandTypeSpec["id"]>("display")
  const [weight, setWeight] = createSignal<number>(600)
  const activeType = createMemo(
    () => SODIUM_BRAND_TYPOGRAPHY.find((t) => t.id === typeId()) ?? SODIUM_BRAND_TYPOGRAPHY[0],
  )
  const activeWeight = createMemo(() => {
    const tf = activeType()
    return tf.weights.includes(weight()) ? weight() : tf.weights[0]
  })

  const swatchName = (swatch: BrandSwatch) => (surface() === "dark" ? swatch.darkName : swatch.name)
  const swatchHex = (swatch: BrandSwatch) => (surface() === "dark" ? swatch.darkHex : swatch.hex)
  const swatchValue = (swatch: BrandSwatch) => {
    if (format() === "token") return `var(${swatch.token})`
    if (format() === "oklch") return surface() === "dark" ? swatch.darkOklch : swatch.oklch
    return swatchHex(swatch)
  }

  const assetDownloadHref = (asset: BrandAsset) => {
    if (asset.id === "lockup")
      return surface() === "dark" ? "/brand/sodium-lockup-dark.svg" : "/brand/sodium-lockup-light.svg"
    if (asset.id === "signal") return surface() === "dark" ? "/brand/sodium-mark-dark.svg" : "/brand/sodium-mark.svg"
    return asset.href
  }

  return (
    <div class="brand-page" data-surface={surface()} data-agent-hidden>
      <header class="brand-head">
        <div class="brand-head-copy">
          <p class="eyebrow">Spectral Doublet · Na 11 · 589 nm</p>
          <h1>Sodium Brand Kit</h1>
        </div>

        <div class="brand-head-actions">
          <SegmentedControl<Surface>
            size="xs"
            aria-label="Preview surface"
            value={surface()}
            onValueChange={(value) => {
              if (value) setSurface(value)
            }}
          >
            <SegmentedControlItem value="light">Light</SegmentedControlItem>
            <SegmentedControlItem value="dark">Dark</SegmentedControlItem>
          </SegmentedControl>
          <Toggle
            variant="outline"
            size="sm"
            pressed={showGrid()}
            onPressedChange={setShowGrid}
            aria-label="Show construction grid"
          >
            <GridIcon />
            Grid
          </Toggle>
          <CopyButton size="sm" label="Copy CSS" text={SODIUM_BRAND_CSS} />
        </div>
      </header>

      <section class="brand-section" aria-labelledby="brand-marks-title">
        <div class="brand-section-head">
          <h2 id="brand-marks-title">Marks &amp; Lockups</h2>
          <span class="brand-spec-meta">180° symmetry · 2px gap</span>
        </div>

        <div class="brand-marks-grid">
          <For each={SODIUM_BRAND_ASSETS}>
            {(asset) => (
              <div class="brand-mark-card" data-grid={showGrid() ? "" : undefined}>
                <div class="brand-mark-stage">
                  <ConstructionGrid />
                  <div class="brand-mark-art">
                    <MarkPreview id={asset.id} />
                  </div>
                </div>
                <div class="brand-mark-foot">
                  <div class="brand-mark-meta">
                    <strong>{asset.name}</strong>
                    <span>
                      {asset.usage} · {asset.spec}
                    </span>
                  </div>
                  <div class="brand-mark-actions">
                    <CopyButton
                      label="SVG"
                      aria-label={`Copy ${asset.name} SVG`}
                      size="sm"
                      variant="ghost"
                      text={asset.svg(surface())}
                    />
                    <a
                      {...buttonAttrs("ghost", "icon")}
                      href={assetDownloadHref(asset)}
                      download={asset.filename}
                      aria-label={`Download ${asset.name} SVG`}
                    >
                      <DownloadIcon />
                    </a>
                  </div>
                </div>
              </div>
            )}
          </For>
        </div>
      </section>

      <section class="brand-section" aria-labelledby="brand-type-title">
        <div class="brand-section-head">
          <h2 id="brand-type-title">Typography</h2>
          <div class="brand-inline-controls">
            <SegmentedControl<BrandTypeSpec["id"]>
              size="xs"
              aria-label="Typeface"
              value={activeType().id}
              onValueChange={(value) => {
                if (value) setTypeId(value)
              }}
            >
              <For each={SODIUM_BRAND_TYPOGRAPHY}>
                {(tf) => <SegmentedControlItem value={tf.id}>{tf.name}</SegmentedControlItem>}
              </For>
            </SegmentedControl>
            <SegmentedControl
              size="xs"
              aria-label="Weight"
              value={String(activeWeight())}
              onValueChange={(value) => {
                if (value) setWeight(Number(value))
              }}
            >
              <For each={activeType().weights}>
                {(weight) => (
                  <SegmentedControlItem value={String(weight)} aria-label={`${weightLabel(weight)} ${weight}`}>
                    {weight}
                  </SegmentedControlItem>
                )}
              </For>
            </SegmentedControl>
          </div>
        </div>

        <div
          class="brand-type-specimen"
          style={{
            "font-family": activeType().stack,
            "font-weight": String(activeWeight()),
          }}
        >
          <div class="brand-type-hero">
            <span class="brand-type-aa">Aa</span>
            <p class="brand-type-sample">{activeType().sample}</p>
          </div>
          <div class="brand-type-meta">
            <span>
              {activeType().name} · {weightLabel(activeWeight())} {activeWeight()} · {activeType().role}
            </span>
            <span>{activeType().specimen}</span>
          </div>
        </div>

        <div class="brand-type-scale">
          <For each={activeType().scale}>
            {(step) => {
              const css = () =>
                [
                  `font-family: ${activeType().stack};`,
                  `font-size: ${step.size};`,
                  `font-weight: ${activeWeight()};`,
                  step.tracking !== "0" ? `letter-spacing: ${step.tracking};` : "",
                ]
                  .filter(Boolean)
                  .join("\n")
              return (
                <div class="brand-scale-row">
                  <div class="brand-scale-label">
                    <strong>{step.role}</strong>
                    <span>
                      {step.size} · {step.tracking === "0" ? "normal" : step.tracking}
                    </span>
                  </div>
                  <span
                    class="brand-scale-sample"
                    style={{
                      "font-family": activeType().stack,
                      "font-size": step.size,
                      "font-weight": String(activeWeight()),
                      "letter-spacing": step.tracking,
                    }}
                  >
                    {step.sample}
                  </span>
                  <CopyButton label="CSS" aria-label={`Copy ${step.role} CSS`} size="sm" variant="ghost" text={css()} />
                </div>
              )
            }}
          </For>
        </div>
      </section>

      <section class="brand-section" aria-labelledby="brand-palette-title">
        <div class="brand-section-head">
          <h2 id="brand-palette-title">Color &amp; Surfaces</h2>
          <div class="brand-inline-controls">
            <span class="brand-spec-meta">Contrast vs {SURFACE_HEX[surface()]}</span>
            <SegmentedControl<ColorFormat>
              aria-label="Color format"
              size="xs"
              value={format()}
              onValueChange={(value) => {
                if (value) setFormat(value)
              }}
            >
              <SegmentedControlItem value="hex">HEX</SegmentedControlItem>
              <SegmentedControlItem value="oklch">OKLCH</SegmentedControlItem>
              <SegmentedControlItem value="token">Token</SegmentedControlItem>
            </SegmentedControl>
          </div>
        </div>

        <div class="brand-palette-grid">
          <For each={SODIUM_BRAND_PALETTE}>
            {(swatch) => (
              <ColorSwatch
                label={swatchName(swatch)}
                hex={swatchHex(swatch)}
                value={swatchValue(swatch)}
                description={swatch.role}
                compareTo={SURFACE_HEX[surface()]}
              />
            )}
          </For>
        </div>
      </section>

      <section class="brand-section" aria-labelledby="brand-rules-title">
        <div class="brand-section-head">
          <h2 id="brand-rules-title">Usage</h2>
          <span class="brand-spec-meta">4px grid · 95:5 monochrome ratio</span>
        </div>
        <div class="brand-rules">
          <div class="brand-rule">
            <strong>Clear space</strong>
            <p>Leave at least a quarter of the mark’s height clear on each side.</p>
          </div>
          <div class="brand-rule">
            <strong>Optical scale</strong>
            <p>Use the App Tile for favicons at 16–20px, the Signal Mark from 20px, and the full lockup from 96px.</p>
          </div>
          <div class="brand-rule">
            <strong>Signal amber</strong>
            <p>Reserve amber for the dot in the mark and live status indicators.</p>
          </div>
        </div>
      </section>
    </div>
  )
}
