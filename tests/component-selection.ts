import { components } from "../sodium/registry/registry.ts"

/** Both browser runners accept registry names as positional arguments. No arguments runs every case. */
export function componentSelection(names = process.argv.slice(2)) {
  const selected = new Set(names)
  const sharedOnly = selected.delete("--shared-only")
  const componentsOnly = selected.delete("--components-only")
  if ((sharedOnly && (componentsOnly || selected.size)) || (componentsOnly && !selected.size))
    throw new Error("Invalid browser case selection")
  for (const name of selected) {
    if (!components.some((item) => item.name === name)) throw new Error(`Unknown component: ${name}`)
  }
  return { shared: !componentsOnly, includes: (name: string) => !sharedOnly && (!selected.size || selected.has(name)) }
}
