import type { ReactElement } from "react"
import { createRoot } from "react-dom/client"
import { createAgent } from "@ui-sdk/react/agent"
import "@registry/shared/styles/theme.css"
import "../parity.css"
import { pick } from "../shared"

const examples = pick(import.meta.glob<{ Example: () => ReactElement }>("../../../registry/react/examples/*.tsx", { eager: true }))
;(window as unknown as { agent: unknown }).agent = createAgent()

createRoot(document.getElementById("app")!).render(
  <main>
    {examples.map(({ name, mod: { Example } }) => (
      <section key={name} data-example={name}>
        <Example />
      </section>
    ))}
  </main>,
)
