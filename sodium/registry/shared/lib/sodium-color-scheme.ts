/**
 * Light, dark or system color scheme, framework-free. The preference is kept
 * in storage when it is available, follows the operating system while set to
 * "system", and stays in step across tabs. Sodium's theme reads
 * `:root[data-theme]`; "system" removes the attribute so the media query applies.
 */

export type ColorScheme = "light" | "dark" | "system"
export type ResolvedColorScheme = "light" | "dark"

export type ColorSchemeOptions = {
  /** Storage key for the preference. Pass `null` to keep it in memory only. Default "theme". */
  storageKey?: string | null
  /** Used when nothing is stored. Default "system". */
  defaultScheme?: ColorScheme
  /** The element that carries `data-theme`. Default `document.documentElement`. */
  target?: HTMLElement
  /** Reports the preference and the scheme in effect after every change, including system changes. */
  onChange?: (scheme: ColorScheme, resolved: ResolvedColorScheme) => void
}

export type ColorSchemeController = {
  get: () => ColorScheme
  resolved: () => ResolvedColorScheme
  set: (scheme: ColorScheme) => void
  destroy: () => void
}

export const COLOR_SCHEMES: readonly ColorScheme[] = ["light", "system", "dark"]
const isScheme = (value: unknown): value is ColorScheme => COLOR_SCHEMES.includes(value as ColorScheme)

function readStored(key: string | null | undefined): ColorScheme | undefined {
  if (!key) return undefined
  try {
    const value = localStorage.getItem(key)
    return isScheme(value) ? value : undefined
  } catch {
    return undefined
  }
}

/** The stored preference, or the explicit `data-theme` on the target, or `fallback`. */
export function readColorScheme(options: Pick<ColorSchemeOptions, "storageKey" | "target" | "defaultScheme"> = {}) {
  const stored = readStored(options.storageKey === undefined ? "theme" : options.storageKey)
  if (stored) return stored
  const attribute = (options.target ?? document.documentElement).dataset.theme
  return attribute === "light" || attribute === "dark" ? attribute : (options.defaultScheme ?? "system")
}

export function createColorScheme(options: ColorSchemeOptions = {}): ColorSchemeController {
  const key = options.storageKey === undefined ? "theme" : options.storageKey
  const target = options.target ?? document.documentElement
  const win = target.ownerDocument.defaultView ?? window
  const media = win.matchMedia("(prefers-color-scheme: dark)")
  let scheme = readColorScheme({ storageKey: key, target, defaultScheme: options.defaultScheme })
  const resolved = (): ResolvedColorScheme => (scheme === "system" ? (media.matches ? "dark" : "light") : scheme)
  const apply = () => {
    if (scheme === "system") {
      delete target.dataset.theme
      target.style.colorScheme = ""
    } else {
      target.dataset.theme = scheme
      target.style.colorScheme = scheme
    }
    options.onChange?.(scheme, resolved())
  }
  const set = (next: ColorScheme) => {
    if (!isScheme(next)) return
    scheme = next
    if (key)
      try {
        localStorage.setItem(key, next)
      } catch {}
    apply()
  }
  const system = () => {
    if (scheme === "system") options.onChange?.(scheme, resolved())
  }
  const storage = (event: StorageEvent) => {
    if (event.key !== key || !isScheme(event.newValue) || event.newValue === scheme) return
    scheme = event.newValue
    apply()
  }
  // Another switch on this page changed the theme: adopt its stored preference.
  const attribute = new MutationObserver(() => {
    const stored = readStored(key)
    if (!stored || stored === scheme) return
    scheme = stored
    options.onChange?.(scheme, resolved())
  })
  media.addEventListener("change", system)
  if (key) win.addEventListener("storage", storage)
  apply()
  if (key) attribute.observe(target, { attributes: true, attributeFilter: ["data-theme"] })
  return {
    get: () => scheme,
    resolved,
    set,
    destroy: () => {
      attribute.disconnect()
      media.removeEventListener("change", system)
      win.removeEventListener("storage", storage)
    },
  }
}
