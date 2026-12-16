"use client"
import { MotionStudio, readMotionHash } from "@/components/ui/motion-studio"

export function Example(props: { headingLevel?: 1 | 2 | 3; shareBase?: string } = {}) {
  const page = typeof location === "undefined" ? undefined : new URL(location.href)
  const settings = page && readMotionHash(page.hash)
  if (page) page.search = page.searchParams.get("example") === "motion-studio" ? "?example=motion-studio" : ""
  return (
    <MotionStudio
      headingLevel={props.headingLevel}
      defaultValue={settings ?? { scene: "fan" }}
      shareBase={props.shareBase ?? page?.href}
    />
  )
}
