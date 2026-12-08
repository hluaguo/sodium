"use client"
import {
  HoverCard as HoverCardPrimitive,
  HoverCardTrigger,
  HoverCardContent as HoverCardContentPrimitive,
} from "@ui-sdk/react/hover-card"
import "./hover-card.css"

function HoverCard(props: Parameters<typeof HoverCardPrimitive>[0]) {
  return <HoverCardPrimitive delay={240} closeDelay={160} {...props} />
}

function HoverCardContent(props: Parameters<typeof HoverCardContentPrimitive>[0]) {
  return <HoverCardContentPrimitive sideOffset={8} {...props} />
}

export { HoverCard, HoverCardTrigger, HoverCardContent }
