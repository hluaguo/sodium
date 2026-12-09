import { createParts } from "@ui-sdk/solid/primitive"
import type { JSX } from "@solidjs/web"
import { borderGlowPrimitive, type BorderGlowOptions } from "@/lib/sodium-border-glow"
import "./border-glow.css"

export type BorderGlowGroupProps = BorderGlowOptions & {
  children?: JSX.Element
  label?: string
  style?: JSX.CSSProperties
}
export type BorderGlowCardProps = {
  id: string
  trace?: boolean
  loop?: boolean
  wide?: boolean
  children?: JSX.Element
}
const { Root, Card } = createParts(borderGlowPrimitive, { root: "div", card: "article" })
export function BorderGlowGroup(props: BorderGlowGroupProps) {
  return (
    <Root
      style={props.style}
      traceCard={props.traceCard}
      traceKey={props.traceKey}
      aria-label={props.label ?? "Border glow cards"}
    >
      {props.children}
    </Root>
  )
}
export function BorderGlowCard(props: BorderGlowCardProps) {
  return (
    <Card value={props.id} trace={props.trace} loop={props.loop} data-wide={props.wide ? "" : undefined}>
      <div data-sd-glow-halo="" aria-hidden="true">
        <div data-sd-glow-halo-blur="">
          <div data-sd-glow-halo-ring="">
            <div data-sd-glow-arc="" />
            <div data-sd-glow-trace="" />
          </div>
        </div>
      </div>
      <div data-sd-glow-ring="" aria-hidden="true">
        <div data-sd-glow-arc="" />
        <div data-sd-glow-trace="" />
      </div>
      {props.children}
    </Card>
  )
}
