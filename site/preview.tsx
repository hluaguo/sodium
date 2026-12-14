import { Errored, lazy, Loading } from "solid-js"
import { render } from "@solidjs/web"
import { readAppearance, themeVars } from "./lib/theme-settings"
import { isCustomization } from "./lib/playground-settings"
import examples from "virtual:sodium-docs/examples"
import "@fontsource-variable/geist"
import "@fontsource-variable/geist-mono"
import "@registry/shared/styles/theme.css"
import "./preview.css"
import "./agent"

const root = document.getElementById("example")!
const params = new URLSearchParams(location.search)
const id = params.get("example") ?? ""
const appearance = readAppearance(params)
if (appearance) {
  for (const [property, value] of Object.entries(themeVars(appearance))) {
    document.documentElement.style.setProperty(property, value)
  }
}

const pageItems = params.get("layout") === "page" ? (params.get("items") ?? "").split(",") : []
const selected = [...new Set(pageItems.filter((name) => Object.hasOwn(examples, name)))]
if (selected.length || Object.hasOwn(examples, id)) {
  const example = examples[id]
  document.title = (selected.length ? "Page preview" : example.title) + " · Sodium"
  root.toggleAttribute("data-template", !!selected.length || !!example?.template)
  const Example = lazy(async () => {
    if (selected.length) {
      const { StarterComposition, readPageLayout } = await import("./lib/starter-composition")
      const page = readPageLayout(params, pageItems)!
      if (page.heading.trim()) document.title = page.heading.trim() + " · Sodium"
      return { default: () => <StarterComposition items={selected} page={page} /> }
    }
    if (isCustomization(location.hash)) {
      const { configuredExample } = await import("./custom-preview")
      const preview = configuredExample(id, location.hash)
      if (preview) return { default: preview }
    }
    return { default: (await example.load()).Example }
  })
  render(
    () => (
      <Errored
        fallback={() => (
          <div class="preview-message" role="alert" data-agent-hidden>
            <p>Couldn’t load this example.</p>
            <a href={location.href}>Reload preview</a>
          </div>
        )}
      >
        <Loading
          fallback={
            <span class="preview-message" role="status" data-agent-hidden>
              Loading example…
            </span>
          }
        >
          <Example />
        </Loading>
      </Errored>
    ),
    root,
  )
} else {
  render(
    () => (
      <div class="preview-message" data-agent-hidden>
        <h1>Example unavailable</h1>
        <p>This link doesn’t match a Sodium example.</p>
        <a href="/components">Browse components</a>
      </div>
    ),
    root,
  )
}
