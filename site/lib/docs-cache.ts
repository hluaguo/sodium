import { createEffect, createSignal } from "solid-js"
import type { Framework } from "./catalog.ts"
import type { RegistryItem, DemoStep, SdkControl } from "@registry/contracts"
import docsIndex from "virtual:sodium-docs"

type Loader<T> = () => Promise<{ default: T }>
export type HighlightedSource = {
  code: string
  dependencies: string[]
  syntax: {
    palette: [light: string, dark: string][]
    spans: [gap: number, length: number, color: number][]
  }
}
export type SourceLoader = Loader<HighlightedSource>
export type FrameworkDocs = {
  uiSdk: SdkControl[]
  example: SourceLoader | null
  variants: Record<string, SourceLoader>
  files: { target: string; load: SourceLoader }[]
}
export type ApiDocs = Pick<
  RegistryItem,
  "props" | "attributes" | "keyboard" | "agent" | "parts" | "usage" | "usageReact"
> & {
  steps: DemoStep[]
  sources: Record<Framework, FrameworkDocs>
}

const resolvedCache = new WeakMap<Loader<unknown>, unknown>()
const pendingCache = new WeakMap<Loader<unknown>, Promise<unknown>>()

function loadCached<T>(load: Loader<T>): Promise<T> {
  if (resolvedCache.has(load)) return Promise.resolve(resolvedCache.get(load) as T)
  let pending = pendingCache.get(load) as Promise<T> | undefined
  if (!pending) {
    pending = load().then(
      ({ default: data }) => {
        resolvedCache.set(load, data)
        pendingCache.delete(load)
        return data
      },
      (error) => {
        pendingCache.delete(load)
        throw error
      },
    )
    pendingCache.set(load, pending)
  }
  return pending
}

export function prefetchApi(name: string) {
  const load = docsIndex[name]
  if (load && !resolvedCache.has(load)) void loadCached(load).catch(() => {})
}

function useModule<T>(loader: () => Loader<T> | undefined | null) {
  const [result, setResult] = createSignal<{ load: Loader<T>; data?: T }>()
  const [attempt, setAttempt] = createSignal(0)
  createEffect(
    () => [loader(), attempt()] as const,
    ([load]) => {
      if (!load) return
      if (resolvedCache.has(load)) {
        setResult({ load, data: resolvedCache.get(load) as T })
        return
      }
      let stale = false
      loadCached(load).then(
        (data) => {
          if (!stale) setResult({ load, data })
        },
        () => {
          if (!stale) setResult({ load })
        },
      )
      return () => {
        stale = true
      }
    },
  )
  const cached = () => {
    const load = loader()
    return load && resolvedCache.has(load) ? (resolvedCache.get(load) as T) : undefined
  }
  const current = () => (result()?.load === loader() ? result() : undefined)
  return {
    data: () => cached() ?? current()?.data,
    failed: () => Boolean(!cached() && current() && !current()?.data),
    retry: () => {
      setResult(undefined)
      setAttempt((n) => n + 1)
    },
  }
}

export function useApi(name: () => string) {
  return useModule(() => docsIndex[name()])
}

export function useSource(load: () => SourceLoader | undefined | null) {
  return useModule(load)
}
