import { For, createSignal } from "solid-js"
import {
  NavigationMenu,
  NavigationMenuList,
  NavigationMenuItem,
  NavigationMenuTrigger,
  NavigationMenuContent,
  NavigationMenuLink,
} from "@ui-sdk/solid/navigation-menu"
import type { NavigationRailSection, NavigationRailRoute } from "@/lib/sodium-navigation-rail"
import "./navigation-rail.css"

type NavigationRailProps = {
  sections: NavigationRailSection[]
  value?: string
  onSelect?: (route: NavigationRailRoute) => void
  orientation?: "horizontal" | "vertical"
  label?: string
}

/** Route selection is independent of the temporary disclosure state. */
function NavigationRail(props: NavigationRailProps) {
  const [open, setOpen] = createSignal<string | null>(null)
  const activeIndex = () =>
    props.sections.findIndex((section) =>
      open() ? section.value === open() : section.routes.some((route) => route.value === props.value),
    )
  return (
    <NavigationMenu
      aria-label={props.label ?? "Navigation"}
      orientation={props.orientation ?? "horizontal"}
      value={open()}
      onValueChange={setOpen}
    >
      <NavigationMenuList
        style={{
          "--sd-rail-count": String(props.sections.length || 1),
          "--sd-rail-index": String(Math.max(0, activeIndex())),
        }}
        data-active={activeIndex() >= 0 ? "" : undefined}
      >
        <For each={props.sections}>
          {(section) => (
            <NavigationMenuItem value={section.value}>
              <NavigationMenuTrigger
                data-current-section={section.routes.some((route) => route.value === props.value) ? "" : undefined}
              >
                {section.label}
                <svg
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.5"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true"
                >
                  <path d="m4 6 4 4 4-4" />
                </svg>
              </NavigationMenuTrigger>
              <NavigationMenuContent sideOffset={8} align="start">
                <For each={section.routes}>
                  {(route) => (
                    <NavigationMenuLink
                      href={route.href}
                      current={route.value === props.value}
                      onClick={(event) => {
                        if (
                          !props.onSelect ||
                          event.metaKey ||
                          event.ctrlKey ||
                          event.shiftKey ||
                          event.altKey ||
                          event.button !== 0
                        )
                          return
                        event.preventDefault()
                        props.onSelect(route)
                      }}
                    >
                      {route.label}
                    </NavigationMenuLink>
                  )}
                </For>
              </NavigationMenuContent>
            </NavigationMenuItem>
          )}
        </For>
      </NavigationMenuList>
    </NavigationMenu>
  )
}

export { NavigationRail }
export type { NavigationRailProps, NavigationRailSection, NavigationRailRoute }
