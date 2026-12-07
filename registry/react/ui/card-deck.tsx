"use client"
import { useState, useRef, type ReactNode, type CSSProperties, type PointerEvent } from "react"
import { Button } from "./button"
import { stepStackIndex, formatStackCounter } from "@/lib/sodium-depth-stack"
import { clampDrag } from "@/lib/sodium-card-deck"
import "./card-deck.css"

export type CardDeckItem = {
  id: string
  title: string
  description: string
  artwork: () => ReactNode
}
export type CardDeckProps = { items: readonly CardDeckItem[]; label?: string }

export function CardDeck(props: CardDeckProps) {
  const [index, setIndex] = useState(0)
  const [offset, setOffset] = useState(0)
  const [dragging, setDragging] = useState(false)
  const [departure, setDeparture] = useState<{ index: number; x: number; direction: number } | undefined>(undefined)
  const pointer = useRef<{ id: number; x: number } | undefined>(undefined)
  const active = () => props.items.length ? index % props.items.length : 0
  const move = (delta: number) => {
    if (props.items.length < 2) return
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      setDeparture({ index: active(), x: offset, direction: delta > 0 ? -1 : 1 })
    else setDeparture(undefined)
    setIndex(i => stepStackIndex(i, delta < 0 ? -1 : 1, props.items.length, true))
    setOffset(0)
  }
  const reset = () => { setDeparture(undefined); setIndex(0); setOffset(0) }
  const start = (e: PointerEvent<HTMLDivElement>) => {
    if (!e.isPrimary || e.button !== 0 || props.items.length < 2) return
    pointer.current = { id: e.pointerId, x: e.clientX }
    e.currentTarget.setPointerCapture(e.pointerId)
    setDragging(true)
  }
  const drag = (e: PointerEvent<HTMLDivElement>) => {
    if (pointer.current?.id === e.pointerId) setOffset(clampDrag(e.clientX - pointer.current.x, e.currentTarget.clientWidth))
  }
  const end = (e: PointerEvent<HTMLDivElement>, cancel = false) => {
    if (pointer.current?.id !== e.pointerId) return
    const dx = e.clientX - pointer.current.x
    pointer.current = undefined
    setDragging(false)
    if (!cancel && Math.abs(dx) >= Math.min(64, e.currentTarget.clientWidth / 4)) move(dx < 0 ? 1 : -1)
    else setOffset(0)
  }
  const depth = (i: number) => (i - active() + props.items.length) % props.items.length
  return (
    <section data-slot="card-deck" aria-label={props.label ?? "Card deck"}>
      <header data-deck-header=""><strong>{props.label ?? "Card deck"}</strong><span data-deck-counter="" aria-live="polite">{formatStackCounter(active(), props.items.length)}</span></header>
      <div data-deck-stage="" data-dragging={dragging ? "" : undefined} onPointerDown={start} onPointerMove={drag} onPointerUp={e => end(e)} onPointerCancel={e => end(e, true)} onLostPointerCapture={e => end(e, true)}>
        {props.items.map((item, i) => (
          <article key={item.id} data-deck-card="" data-active={depth(i) === 0 ? "" : undefined} data-departing={departure?.index === i ? "" : undefined} onAnimationEnd={() => { if (departure?.index === i) setDeparture(undefined) }} aria-hidden={depth(i) !== 0 ? "true" : undefined} style={{ "--deck-exit-x": departure?.index === i ? departure?.x + "px" : "0px", "--deck-exit-dir": departure?.index === i ? departure?.direction : 0, "--deck-exit-rotate": departure?.index === i ? ((departure?.x ?? 0) / 12) + "deg" : "0deg", "--deck-depth": Math.min(depth(i), 3), "--deck-z": props.items.length - depth(i), "--deck-x": depth(i) === 0 ? offset + "px" : "0px", "--deck-rotate": depth(i) === 0 ? offset / 12 + "deg" : "0deg", "--deck-opacity": depth(i) > 3 ? 0 : 1 } as CSSProperties}>
            <div data-deck-art="" aria-hidden="true">{item.artwork()}</div><strong>{item.title}</strong><span>{item.description}</span>
          </article>
        ))}
      </div>
      <div data-deck-controls=""><Button size="sm" variant="outline" disabled={props.items.length < 2} onClick={() => move(-1)}>Previous card</Button><Button size="sm" variant="outline" disabled={props.items.length < 2} onClick={() => move(1)}>Next card</Button><Button size="sm" variant="ghost" onClick={reset}>Reset deck</Button></div>
    </section>
  )
}
