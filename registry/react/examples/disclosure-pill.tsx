"use client"
import { DisclosurePill } from "@/components/ui/disclosure-pill"

const options = [
  { id: "all", label: "All projects" },
  { id: "active", label: "Active" },
  { id: "archived", label: "Archived" },
]
export function Example() {
  return <DisclosurePill label="Projects" options={options} defaultValue="all" />
}
