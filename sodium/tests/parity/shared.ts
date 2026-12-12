import { examples } from "virtual:parity-examples"

export async function pick<T>() {
  const only = new URLSearchParams(location.search).get("only")
  const selected = examples.filter(({ name }) => (only ? name === only : name !== "updates"))
  if (!selected.length) throw new Error(`Missing parity example: ${only}`)
  return Promise.all(
    selected.map(async ({ name, block, load }) => ({ name, block, Example: (await load()) as () => T })),
  )
}
