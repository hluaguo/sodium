import type { ReactElement } from "react"
import { createRoot } from "react-dom/client"
import { createAgent } from "@ui-sdk/react/agent"
import "@registry/shared/styles/theme.css"
import "../parity.css"
import { pick } from "../shared"

const examples = await pick<ReactElement>()
;(window as unknown as { agent: unknown }).agent = createAgent()

createRoot(document.getElementById("app")!).render(
  <main>
    {examples.map(({ name, Example, block }) => (
      <section key={name} data-example={name} data-block={block ? "" : undefined}>
        <Example />
      </section>
    ))}
  </main>,
)
