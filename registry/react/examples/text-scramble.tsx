"use client"
import { TextScramble } from "@/components/ui/text-scramble"

const phrases = ["SIGNAL FOUND", "LINK ACTIVE", "SYSTEM READY"]

export function Example() {
  return <TextScramble phrases={phrases} />
}
