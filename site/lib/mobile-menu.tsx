import { For } from "solid-js"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { path } from "../router"
import { LIBRARY_TYPES, SECTIONS } from "./nav-sections"
import { GuideLinkGroups } from "./sidebar"

export default function MobileMenu(props: { open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogContent class="mobile-menu" data-agent-hidden>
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
          <div class="mobile-menu-sections" role="group" aria-label="Library">
            <For each={LIBRARY_TYPES}>
              {(type) => (
                <a href={type.href} aria-current={path().startsWith(type.href) ? "page" : undefined}>
                  {type.label}
                </a>
              )}
            </For>
          </div>
          <div class="mobile-menu-guides" role="group" aria-label="Docs guides">
            <GuideLinkGroups />
          </div>
          <div class="mobile-menu-meta">
            <a href="/recipes" class="chip-link">
              Recipes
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
