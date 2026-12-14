import type { Control } from "./catalog.ts"

const prefix = "#customize"

export function isCustomization(hash: string) {
  return hash === prefix || hash.startsWith(prefix + "?")
}

export function readControls(controls: readonly Control[] = [], hash = "") {
  const params = new URLSearchParams(isCustomization(hash) ? hash.slice(prefix.length) : "")
  return Object.fromEntries(
    controls.map((control) => {
      const value = params.get(control.name)
      if (value !== null) {
        if (control.kind === "text") return [control.name, value]
        if (control.kind === "select" && control.options.includes(value)) return [control.name, value]
        if (control.kind === "boolean" && (value === "true" || value === "false"))
          return [control.name, value === "true"]
      }
      return [control.name, control.default]
    }),
  )
}

export function controlHash(controls: readonly Control[] = [], values: Record<string, unknown>) {
  const params = new URLSearchParams()
  for (const control of controls) {
    const value = values[control.name]
    if (value !== control.default) params.set(control.name, String(value))
  }
  return params.size ? prefix + "?" + params : ""
}

export function jsxAttribute(value: string) {
  return /["&<>\\\r\n]/.test(value) ? "{" + JSON.stringify(value) + "}" : '"' + value + '"'
}

export function jsxText(value: string) {
  return /[<>&{}\r\n]|^\s|\s$/.test(value) ? "{" + JSON.stringify(value) + "}" : value
}
