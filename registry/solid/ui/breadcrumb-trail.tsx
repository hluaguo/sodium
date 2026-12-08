import { For, Show } from "solid-js"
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
  const range = () => breadcrumbRange(props.segments, props.maxVisible)
  const current = () => props.segments.at(-1)?.value
  const segment = (item: BreadcrumbSegment) => (
    <li data-sd-breadcrumb-segment="">
      <Show
        when={current() === item.value}
        fallback={
          <Button variant="ghost" onClick={() => props.onSelect?.(item.value)}>
            {item.label}
          </Button>
        }
      >
        <span aria-current="page">{item.label}</span>
      </Show>
    </li>
  )
  return (
    <nav data-slot="breadcrumb-trail" aria-label={props.label ?? "Breadcrumb"}>
      <ol>
        <For each={range().first}>{segment}</For>
        <Show when={range().hidden.length > 0}>
          <li data-sd-breadcrumb-segment="">
            <Menu onAction={(value) => props.onSelect?.(value)}>
              <MenuTrigger variant="ghost" aria-label="Show hidden path segments">
                …
              </MenuTrigger>
              <MenuContent>
                <For each={range().hidden}>{(item) => <MenuItem value={item.value}>{item.label}</MenuItem>}</For>
              </MenuContent>
            </Menu>
          </li>
        </Show>
        <For each={range().tail}>{segment}</For>
      </ol>
    </nav>
  )
}

export { BreadcrumbTrail }
export type { BreadcrumbTrailProps, BreadcrumbSegment }
