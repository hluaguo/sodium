import { components } from "../sodium/registry/registry.ts"

/** Both browser runners accept registry names as positional arguments. No arguments runs every case. */
export function componentSelection(names = process.argv.slice(2)) {
  const selected = new Set(names)
  for (const name of selected) {
    if (!components.some((item) => item.name === name)) throw new Error(`Unknown component: ${name}`)
  }
  return (name: string) => !selected.size || selected.has(name)
}
