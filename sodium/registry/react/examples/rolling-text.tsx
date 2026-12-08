"use client"
import { RollingText } from "@/components/ui/rolling-text"

const phrases = ["Make it clear.", "Make it move.", "Make it count."]

export function Example() {
  return <RollingText phrases={phrases} />
}
