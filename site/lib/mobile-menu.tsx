import { createEffect, createMemo, For, Show } from "solid-js"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { path } from "../router"
import { SECTIONS } from "./nav-sections"
import { CollectionLinks, GuideLinkGroups } from "./sidebar"

export default function MobileMenu(props: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const collection = createMemo(() => {
    const match = path().match(/^\/(components|blocks|templates)\/[^/]+/)
    return match?.[1] as "components" | "blocks" | "templates" | undefined
  })
  let local: HTMLDivElement | undefined
  createEffect(
    () => props.open,
    (open) => {
      if (open)
        requestAnimationFrame(() => {
          local?.querySelector('[aria-current="page"]')?.scrollIntoView({ block: "nearest", behavior: "instant" })
        })
    },
  )
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogContent class="mobile-menu chrome-glass" data-agent-hidden>
        <DialogTitle class="mobile-menu-title">Navigation</DialogTitle>
        <nav
          class="mobile-menu-nav"
          aria-label="Sections"
          onClick={(event) => (event.target as Element).closest("a") && props.onOpenChange(false)}
        >
          <div class="mobile-menu-sections" role="group" aria-label="Main sections">
            <For each={SECTIONS}>
              {(section) => (
                <a href={section.href} aria-current={section.match(path()) ? "page" : undefined}>
                  {section.label}
                </a>
              )}
            </For>
          </div>
          <Show
            when={collection()}
            fallback={
              <div class="mobile-menu-guides" role="group" aria-label="Docs guides">
                <GuideLinkGroups />
              </div>
            }
          >
            <div class="mobile-collection-nav sidebar" ref={local} role="group" aria-label="Collection navigation">
              <CollectionLinks mode={collection()!} />
            </div>
          </Show>
          <div class="mobile-menu-meta">
            <a href="/playground" class="chip-link">
              Playground
            </a>
            <a href="/brand" class="chip-link">
              Brand kit
            </a>
          </div>
        </nav>
      </DialogContent>
    </Dialog>
  )
}
