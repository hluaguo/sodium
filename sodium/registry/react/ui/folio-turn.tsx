"use client"
import type { CSSProperties } from "react"
import { createParts } from "@ui-sdk/react/primitive"
import { folioTurnPrimitive, type FolioTurnOptions } from "@/lib/sodium-folio-turn"
import { buttonAttrs } from "./button"
import "./folio-turn.css"

export type FolioTurnImage = { src: string; alt: string }
export type FolioTurnProps = FolioTurnOptions & {
  cover: FolioTurnImage
  inside: FolioTurnImage
  page: FolioTurnImage
  label?: string
  openLabel?: string
  closeLabel?: string
  showControls?: boolean
  style?: CSSProperties & { [key: `--${string}`]: string | number | undefined }
}

const { Root, Toggle } = createParts(folioTurnPrimitive, { root: "div", toggle: "button" })

/** A two-sided articulated sheet rotating around a fixed spine. */
export function FolioTurn(props: FolioTurnProps) {
  return (
    <Root
      style={props.style}
      opened={props.opened}
      defaultOpened={props.defaultOpened}
      onOpenedChange={props.onOpenedChange}
      aria-label={props.label ?? "Folio turn"}
    >
      {(state) => (
        <>
          <div
            data-slot="folio-turn-stage"
            role="img"
            aria-label={state.opened ? `${props.inside.alt}; ${props.page.alt}` : props.cover.alt}
          >
            <div data-slot="folio-turn-spread" aria-hidden="true">
              <img data-slot="folio-turn-page" src={props.page.src} alt="" />
              <div data-slot="folio-turn-leaf">
                <div data-sd-folio-panel="spine">
                  <div data-sd-folio-face="front">
                    <img src={props.cover.src} alt="" />
                  </div>
                  <div data-sd-folio-face="back">
                    <img src={props.inside.src} alt="" />
                  </div>
                </div>
                <div data-sd-folio-panel="tip">
                  <div data-sd-folio-face="front">
                    <img src={props.cover.src} alt="" />
                  </div>
                  <div data-sd-folio-face="back">
                    <img src={props.inside.src} alt="" />
                  </div>
                </div>
              </div>
            </div>
            <div data-slot="folio-turn-flat" aria-hidden="true">
              <div data-sd-folio-flat-open="">
                <img src={props.inside.src} alt="" />
                <img src={props.page.src} alt="" />
              </div>
              <img data-sd-folio-flat-closed="" src={props.cover.src} alt="" />
            </div>
          </div>
          {props.showControls !== false && (
            <div data-slot="folio-turn-toolbar">
              <span aria-live="polite">{state.opened ? props.page.alt : props.cover.alt}</span>
              <Toggle {...buttonAttrs("outline", "sm")} aria-pressed={state.opened ? "true" : "false"}>
                <span data-sd-folio-control-label="">
                  <span data-sd-folio-open-label="">{props.openLabel ?? "Open folio"}</span>
                  <span data-sd-folio-close-label="">{props.closeLabel ?? "Close folio"}</span>
                </span>
              </Toggle>
            </div>
          )}
        </>
      )}
    </Root>
  )
}
