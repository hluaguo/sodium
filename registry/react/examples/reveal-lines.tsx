"use client"
import { RevealLines } from "@/components/ui/reveal-lines"

const phrases = ["Less, but better.\nEvery detail counts.", "Shape the rhythm.\nKeep the meaning."]

export function Example() {
  return <RevealLines phrases={phrases} />
}
