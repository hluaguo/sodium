import { For } from "solid-js"
import { path } from "../router"
import { GitHubLink } from "./github"
import { ChevronIcon } from "./icons"
import { focusPanel } from "./focus-panel"
import { LIBRARY_TYPES, SECTIONS } from "./nav-sections"
import { GuideLinkGroups } from "./sidebar"
import { ThemeToggle } from "./theme-toggle"

const collections = [...LIBRARY_TYPES, { href: "/recipes", label: "Recipes" }, { href: "/brand", label: "Brand kit" }]
const here = (href: string) => path().replace(/\/$/, "") === href.replace(/\/$/, "")

export default function SiteMenu() {
  let root!: HTMLDivElement
  focusPanel(() => root)
  return (
    <div class="bar-panel site-menu" id="site-menu" role="group" aria-label="Menu" ref={root}>
      <nav class="site-menu-main" aria-label="Sections">
        <For each={SECTIONS}>
          {(section) => (
            <a href={section.href} aria-current={section.match(path()) ? "page" : undefined}>
              {section.label}
            </a>
          )}
        </For>
      </nav>
      <nav class="site-menu-more" aria-label="Collections">
        <For each={collections}>
          {(item) => (
            <a href={item.href} aria-current={here(item.href) ? "page" : undefined}>
              {item.label}
            </a>
          )}
        </For>
      </nav>
      <details class="site-menu-guides" open={/^\/docs(\/|$)/.test(path())}>
        <summary>
          Guides <ChevronIcon />
        </summary>
        <nav aria-label="Guides">
          <GuideLinkGroups />
        </nav>
      </details>
      <div class="site-menu-tools">
        <GitHubLink />
        <ThemeToggle />
      </div>
    </div>
  )
}
