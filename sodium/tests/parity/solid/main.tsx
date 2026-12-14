import { For } from "solid-js"
import { render, type JSX } from "@solidjs/web"
import { createAgent } from "@ui-sdk/solid/agent"
import "@registry/shared/styles/theme.css"
import "../parity.css"
import { pick } from "../shared"

const examples = await pick<JSX.Element>()
;(window as unknown as { agent: unknown }).agent = createAgent()

render(
  () => (
    <main>
      <For each={examples}>
        {(e) => {
          const Example = e.Example
          return (
            <section data-example={e.name} data-block={e.block ? "" : undefined}>
              <Example />
            </section>
          )
        }}
      </For>
    </main>
  ),
  document.getElementById("app")!,
)
