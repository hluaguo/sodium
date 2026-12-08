import { For } from "solid-js"
import { render, type JSX } from "@solidjs/web"
import { createAgent } from "@ui-sdk/solid/agent"
import "@registry/shared/styles/theme.css"
import "../parity.css"
import { pick } from "../shared"
import { getItem } from "@registry/registry"

const examples = pick(
  import.meta.glob<{ Example: () => JSX.Element }>("../../../registry/solid/examples/*.tsx", { eager: true }),
  import.meta.glob<{ Example: () => JSX.Element }>("../../../registry/solid/variants/*/*.tsx", { eager: true }),
)
;(window as unknown as { agent: unknown }).agent = createAgent()

render(
  () => (
    <main>
      <For each={examples}>
        {(e) => {
          const Example = e.mod.Example
          return (
            <section data-example={e.name} data-block={getItem(e.name)?.block ? "" : undefined}>
              <Example />
            </section>
          )
        }}
      </For>
    </main>
  ),
  document.getElementById("app")!,
)
