import { createMemo, createSignal, For, onCleanup, Show } from "solid-js"
import {
  contrastInk,
  contrastRatio,
  copyBrandText,
  formatContrast,
  weightLabel,
} from "@registry/shared/lib/sodium-brand-kit"
import { CheckIcon, CopyIcon } from "../lib/copy"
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
  const [copiedKey, setCopiedKey] = createSignal<string | null>(null)
  const [announcement, setAnnouncement] = createSignal("")

  let timer: ReturnType<typeof setTimeout> | undefined
  onCleanup(() => {
    if (timer) clearTimeout(timer)
  })

  const activeType = createMemo(
    () => SODIUM_BRAND_TYPOGRAPHY.find((t) => t.id === typeId()) ?? SODIUM_BRAND_TYPOGRAPHY[0],
  )
  const activeWeight = createMemo(() => {
    const tf = activeType()
    return tf.weights.includes(weight()) ? weight() : tf.weights[0]
  })

  const copy = async (key: string, label: string, value: string) => {
    await copyBrandText(value)
    setCopiedKey(key)
    setAnnouncement(`Copied ${label}`)
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => setCopiedKey((curr) => (curr === key ? null : curr)), 1800)
  }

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
          <p class="brand-lede">
            Marks, typography, and warm mineral surfaces for the Sodium website. Copy clean SVGs or CSS tokens directly.
          </p>
        </div>

        <div class="brand-head-actions">
          <div class="brand-seg" role="group" aria-label="Preview surface">
            <button
              type="button"
              aria-pressed={surface() === "light" ? "true" : "false"}
              onClick={() => setSurface("light")}
            >
              Light
            </button>
            <button
              type="button"
              aria-pressed={surface() === "dark" ? "true" : "false"}
              onClick={() => setSurface("dark")}
            >
              Dark
            </button>
          </div>
          <button
            type="button"
            class={["brand-pill-btn", { active: showGrid() }]}
            aria-pressed={showGrid() ? "true" : "false"}
            onClick={() => setShowGrid((v) => !v)}
          >
            <GridIcon />
            Grid
          </button>
          <button
            type="button"
            class={["brand-pill-btn", { copied: copiedKey() === "tokens" }]}
            onClick={() => void copy("tokens", "CSS tokens", SODIUM_BRAND_CSS)}
          >
            <Show when={copiedKey() === "tokens"} fallback={<CopyIcon />}>
              <CheckIcon />
            </Show>
            {copiedKey() === "tokens" ? "Copied CSS" : "Copy CSS"}
          </button>
        </div>
      </header>

      <section class="brand-section" aria-labelledby="brand-marks-title">
        <div class="brand-section-head">
          <h2 id="brand-marks-title">Marks &amp; Lockups</h2>
          <span class="brand-spec-meta">180° symmetric kinetic rails · 2px channel · {surface()} preview</span>
        </div>

        <div class="brand-marks-grid">
          <For each={SODIUM_BRAND_ASSETS}>
            {(asset) => {
              const key = () => `svg:${asset.id}`
              const copied = () => copiedKey() === key()
              return (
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
                      <button
                        type="button"
                        class={["brand-ghost-btn", { copied: copied() }]}
                        onClick={() => void copy(key(), `${asset.name} SVG`, asset.svg(surface()))}
                      >
                        <Show when={copied()} fallback={<CopyIcon />}>
                          <CheckIcon />
                        </Show>
                        {copied() ? "Copied" : "SVG"}
                      </button>
                      <a
                        class="brand-ghost-btn"
                        href={assetDownloadHref(asset)}
                        download={asset.filename}
                        aria-label={`Download ${asset.name} SVG`}
                      >
                        <DownloadIcon />
                      </a>
                    </div>
                  </div>
                </div>
              )
            }}
          </For>
        </div>
      </section>

      <section class="brand-section" aria-labelledby="brand-type-title">
        <div class="brand-section-head">
          <h2 id="brand-type-title">Typography</h2>
          <div class="brand-inline-controls">
            <div class="brand-seg" role="group" aria-label="Typeface">
              <For each={SODIUM_BRAND_TYPOGRAPHY}>
                {(tf) => (
                  <button
                    type="button"
                    aria-pressed={activeType().id === tf.id ? "true" : "false"}
                    onClick={() => setTypeId(tf.id)}
                  >
                    {tf.name}
                  </button>
                )}
              </For>
            </div>
            <div class="brand-seg" role="group" aria-label="Weight">
              <For each={activeType().weights}>
                {(w) => (
                  <button
                    type="button"
                    aria-pressed={activeWeight() === w ? "true" : "false"}
                    aria-label={`${weightLabel(w)} ${w}`}
                    onClick={() => setWeight(w)}
                  >
                    {w}
                  </button>
                )}
              </For>
            </div>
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
              const key = () => `type:${activeType().id}:${step.role}`
              const copied = () => copiedKey() === key()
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
                  <button
                    type="button"
                    class={["brand-ghost-btn", { copied: copied() }]}
                    onClick={() => void copy(key(), `${step.role} CSS`, css())}
                  >
                    <Show when={copied()} fallback={<CopyIcon />}>
                      <CheckIcon />
                    </Show>
                    {copied() ? "Copied" : "CSS"}
                  </button>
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
            <div class="brand-seg" role="group" aria-label="Color format">
              <button
                type="button"
                aria-pressed={format() === "hex" ? "true" : "false"}
                onClick={() => setFormat("hex")}
              >
                HEX
              </button>
              <button
                type="button"
                aria-pressed={format() === "oklch" ? "true" : "false"}
                onClick={() => setFormat("oklch")}
              >
                OKLCH
              </button>
              <button
                type="button"
                aria-pressed={format() === "token" ? "true" : "false"}
                onClick={() => setFormat("token")}
              >
                Token
              </button>
            </div>
          </div>
        </div>

        <div class="brand-palette-grid">
          <For each={SODIUM_BRAND_PALETTE}>
            {(swatch) => {
              const key = () => `color:${swatch.id}`
              const copied = () => copiedKey() === key()
              const name = () => swatchName(swatch)
              const hex = () => swatchHex(swatch)
              const val = () => swatchValue(swatch)
              const ratio = () => formatContrast(contrastRatio(hex(), SURFACE_HEX[surface()]))
              return (
                <button
                  type="button"
                  class={["brand-swatch", { copied: copied() }]}
                  onClick={() => void copy(key(), `${name()} (${val()})`, val())}
                >
                  <span class="brand-swatch-chip" style={{ background: hex(), color: contrastInk(hex()) }}>
                    <span>{ratio()}</span>
                  </span>
                  <span class="brand-swatch-info">
                    <span class="brand-swatch-top">
                      <strong>{name()}</strong>
                      <span class="brand-swatch-status">{copied() ? "Copied" : "Copy"}</span>
                    </span>
                    <span class="brand-swatch-val">{val()}</span>
                    <small>{swatch.role}</small>
                  </span>
                </button>
              )
            }}
          </For>
        </div>
      </section>

      <section class="brand-section" aria-labelledby="brand-rules-title">
        <div class="brand-section-head">
          <h2 id="brand-rules-title">Proportions &amp; Restraint</h2>
          <span class="brand-spec-meta">4px grid · 95:5 monochrome ratio</span>
        </div>
        <div class="brand-rules">
          <div class="brand-rule">
            <strong>Clearspace</strong>
            <p>
              Maintain at least 25% of the mark height in open negative space on all four sides of the doublet rails.
            </p>
          </div>
          <div class="brand-rule">
            <strong>Optical scale</strong>
            <p>
              Use the enclosed App Tile at 16px–20px favicons, the unboxed Signal Mark from 20px up, and the Lockup from
              96px.
            </p>
          </div>
          <div class="brand-rule">
            <strong>589 nm signal discipline</strong>
            <p>
              Reserve Sodium D-Line amber strictly for the doublet dot and live status indicators—never for fills,
              borders, or gradients.
            </p>
          </div>
        </div>
      </section>

      <span class="brand-sr" role="status" aria-live="polite">
        {announcement()}
      </span>
    </div>
  )
}
