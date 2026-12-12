import { createSignal } from "solid-js"
import { Updates } from "../updates"

export function Example() {
  const [updated, setUpdated] = createSignal(false)
  const [log, setLog] = createSignal<string[]>([])
  return (
    <>
      <Updates
        updated={updated()}
        update={() => setUpdated(true)}
        report={(msg) => setLog((items) => [...items, msg])}
      />
      <output>{log().join("|")}</output>
    </>
  )
}
