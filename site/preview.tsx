import { Errored, lazy, Loading } from "solid-js"
import { render } from "@solidjs/web"
import { readAppearance, themeVars } from "./lib/theme-settings"
import { isCustomization } from "./lib/playground-settings"
import examples from "virtual:sodium-docs/examples"
import "@fontsource-variable/geist"
import "@fontsource-variable/geist-mono"
import "@registry/shared/styles/theme.css"
import { DesktopPreview } from "./lib/desktop-preview"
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

if (Object.hasOwn(examples, id)) {
  const example = examples[id]
  document.title = example.title + " · Sodium"
  root.toggleAttribute("data-template", !!example.template)
  const Example = lazy(async () => {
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
        <DesktopPreview viewport={example.viewport}>
          <Loading
            fallback={
              <span class="preview-message" role="status" data-agent-hidden>
                Loading example…
              </span>
            }
          >
            <Example />
          </Loading>
        </DesktopPreview>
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
