import type { JSX } from "@solidjs/web"
import { SegmentedControl, SegmentedControlIndicator, SegmentedControlItem } from "@ui-sdk/solid/segmented-control"
import { createMemo, createSignal, For, Show } from "solid-js"
import { Button } from "./button"
import { Toggle } from "./toggle"
import {
  computeDepthCardMetrics, formatStackCounter, formatStackIndex, resolveStackIndex, stepStackIndex,
  type DepthStackCardState, type DepthStackChangeReason, type DepthStackItemBase,
} from "@/lib/sodium-depth-stack"
import "./depth-stack.css"

export type { DepthStackMeta, DepthStackCardState, DepthStackChangeReason, DepthStackSide } from "@/lib/sodium-depth-stack"

export type DepthStackItem = DepthStackItemBase & { preview?: (state: DepthStackCardState) => JSX.Element }
export type DepthStackProps = {
  items: DepthStackItem[]
  label?: string
  value?: string
  defaultValue?: string
  onValueChange?: (id: string, details: { reason: DepthStackChangeReason }) => void
  fanned?: boolean
  defaultFanned?: boolean
  onFannedChange?: (value: boolean) => void
  loop?: boolean
}

function Chevron(props: { direction: "left" | "right" }) {
  return <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={props.direction === "left" ? "M10 3.5 5.5 8 10 12.5" : "M6 3.5 10.5 8 6 12.5"} /></svg>
}
function FanIcon() {
  return <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><path d="M6 4 2 5.5l2.5 7.5L8 12m2-8 4 1.5-2.5 7.5L8 12"/><rect x="5.5" y="2.5" width="5" height="10" rx="1"/></svg>
}

/** A stationary navigation rail and a separate 3D layer of artwork. The fan and
 * card changes animate from their current positions without locking input. */
export function DepthStack(props: DepthStackProps) {
  const [internal, setInternal] = createSignal<string | undefined>(undefined)
  const [open, setOpen] = createSignal<boolean | undefined>(undefined)
  const [hover, setHover] = createSignal<string | undefined>(undefined)
  const active = createMemo(() => resolveStackIndex(props.items, props.value ?? internal() ?? props.defaultValue))
  const item = createMemo(() => props.items[active()])
  const fanned = createMemo(() => props.fanned ?? open() ?? props.defaultFanned ?? false)
  const select = (id: string | null, reason: DepthStackChangeReason) => {
    if (!id || !props.items.some(entry => entry.id === id) || item()?.id === id) return
    if (props.value === undefined) setInternal(id)
    props.onValueChange?.(id, { reason })
  }
  const step = (delta: -1 | 1) => select(props.items[stepStackIndex(active(), delta, props.items.length, props.loop ?? false)]?.id ?? null, delta === 1 ? "next" : "previous")
  const toggle = (next: boolean) => {
    if (props.fanned === undefined) setOpen(next)
    props.onFannedChange?.(next)
  }
  const state = (index: number): DepthStackCardState => {
    const metric = computeDepthCardMetrics(index, active(), props.items.length)
    return { index, active: index === active(), fanned: fanned(), hovered: hover() === props.items[index]?.id, offset: metric.offset, absOffset: metric.absOffset, side: metric.side }
  }
  const metrics = (index: number) => computeDepthCardMetrics(index, active(), props.items.length)
  return (
    <section data-slot="depth-stack" data-sodium-block="" aria-label={props.label ?? "Depth stack"} data-state={fanned() ? "fanned" : "stacked"}>
      <div data-sd-depth-bar="">
        <div data-sd-depth-readout=""><span data-sd-depth-counter="">{formatStackCounter(active(), props.items.length)}</span><Show when={item()?.category}><span data-sd-depth-category="">{item()?.category}</span></Show></div>
        <div data-sd-depth-controls="">
          <Toggle variant="outline" size="sm" data-sd-depth-fan="" aria-label="Fan cards" pressed={fanned()} onPressedChange={toggle} disabled={props.items.length < 2}><FanIcon/> Fan</Toggle>
          <div data-sd-depth-nav="">
            <Button variant="outline" size="icon" data-sd-depth-nav-btn="" aria-label="Previous plate" disabled={props.items.length < 2 || (!props.loop && active() === 0)} onClick={() => step(-1)}><Chevron direction="left"/></Button>
            <Button variant="outline" size="icon" data-sd-depth-nav-btn="" aria-label="Next plate" disabled={props.items.length < 2 || (!props.loop && active() === props.items.length - 1)} onClick={() => step(1)}><Chevron direction="right"/></Button>
          </div>
        </div>
      </div>
      <div data-sd-depth-stage="">
        <div data-sd-depth-deck="">
          <div data-sd-depth-cards="" aria-hidden="true">
            <For each={props.items}>{(entry, index) => (
              <figure data-sd-depth-card="" data-active={index() === active() ? "" : undefined} data-hovered={hover() === entry.id ? "" : undefined} data-hidden-stack={metrics(index()).hiddenInStack ? "" : undefined}
                style={{"--sd-depth-z": String(metrics(index()).zIndex), "--sd-stack-offset": String(metrics(index()).stackOffset), "--sd-stack-abs": String(metrics(index()).stackAbs), "--sd-fan-norm": String(metrics(index()).fanNorm), "--sd-fan-tilt": String(metrics(index()).fanTilt)}}>
                <div data-sd-depth-artwork=""><Show when={entry.preview} fallback={<div data-sd-depth-fallback=""><span data-sd-depth-fallback-index="">{formatStackIndex(index())}</span><strong>{entry.title}</strong></div>}>{entry.preview?.(state(index()))}</Show></div>
                <figcaption data-sd-depth-plate-foot=""><span data-sd-depth-plate-title="">{entry.title}</span><span data-sd-depth-plate-num="">{formatStackIndex(index())}</span></figcaption>
              </figure>
            )}</For>
          </div>
          <Show when={!props.items.length}><p data-sd-depth-empty="">No plates to display.</p></Show>
        </div>
        <div data-sd-depth-rail-wrap="">
          <SegmentedControl data-sd-depth-rail="" aria-label="Choose plate" value={item()?.id ?? null} onValueChange={id => select(id, "select")}>
            <SegmentedControlIndicator />
            <For each={props.items}>{(entry, index) => (
              <SegmentedControlItem value={entry.id} aria-label={entry.title} onPointerEnter={() => setHover(entry.id)} onPointerLeave={() => setHover(undefined)}>{formatStackIndex(index())}</SegmentedControlItem>
            )}</For>
          </SegmentedControl>
        </div>
      </div>
      <Show when={item()}>{entry => (
        <div data-sd-depth-ledger="">
          <div data-sd-depth-info="" aria-live="polite"><strong data-sd-depth-title="">{entry().title}</strong><Show when={entry().description}><p data-sd-depth-desc="">{entry().description}</p></Show></div>
          <Show when={entry().meta?.length}><dl data-sd-depth-meta=""><For each={entry().meta}>{meta => <div><dt>{meta.label}</dt><dd>{meta.value}</dd></div>}</For></dl></Show>
        </div>
      )}</Show>
    </section>
  )
}
