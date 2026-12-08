"use client"
import { Button } from "./button"
import { Menu, MenuTrigger, MenuContent, MenuItem } from "./menu"
import { breadcrumbRange, type BreadcrumbSegment } from "@/lib/sodium-breadcrumb-trail"
import "./breadcrumb-trail.css"

type BreadcrumbTrailProps = {
  segments: BreadcrumbSegment[]
  maxVisible?: number
  label?: string
  onSelect?: (value: string) => void
}

function BreadcrumbTrail(props: BreadcrumbTrailProps) {
  const range = breadcrumbRange(props.segments, props.maxVisible)
  const current = props.segments.at(-1)?.value
  const segment = (item: BreadcrumbSegment) => (
    <li key={item.value} data-sd-breadcrumb-segment="">
      {current === item.value ? (
        <span aria-current="page">{item.label}</span>
      ) : (
        <Button variant="ghost" onClick={() => props.onSelect?.(item.value)}>
          {item.label}
        </Button>
      )}
    </li>
  )
  return (
    <nav data-slot="breadcrumb-trail" aria-label={props.label ?? "Breadcrumb"}>
      <ol>
        {range.first.map(segment)}
        {range.hidden.length > 0 && (
          <li data-sd-breadcrumb-segment="">
            <Menu onAction={(value) => props.onSelect?.(value)}>
              <MenuTrigger variant="ghost" aria-label="Show hidden path segments">
                …
              </MenuTrigger>
              <MenuContent>
                {range.hidden.map((item) => (
                  <MenuItem key={item.value} value={item.value}>
                    {item.label}
                  </MenuItem>
                ))}
              </MenuContent>
            </Menu>
          </li>
        )}
        {range.tail.map(segment)}
      </ol>
    </nav>
  )
}

export { BreadcrumbTrail }
export type { BreadcrumbTrailProps, BreadcrumbSegment }
