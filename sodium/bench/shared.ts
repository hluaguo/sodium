export type BenchOps = {
  mount(n: number): void
  clear(): void
  toggleOne(index: number): void
  toggleAll(): void
  editEvery(step: number): void
  mountSelect(n: number): void
  openSelect(): void
  closeSelect(): void
  agentAct(index: number): Promise<boolean>
}

export type Timing = { sync: number; paint: number }

export type Bridge = {
  snapshot(): unknown
  act(request: { steps: { ref: string; action: string; args?: unknown[] }[] }): Promise<{ ok: boolean }>
}

export type BenchWindow = Window & {
  bench: {
    framework: "solid" | "react"
    agent: Bridge
    ops: BenchOps
    measure(op: keyof BenchOps, ...args: unknown[]): Promise<Timing>
    verify(): { rows: number; checked: number; edited: number; options: number }
  }
}

export const label = (i: number) => `Row ${i}`

export const nextPaint = () => new Promise<void>((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)))

export function install(framework: "solid" | "react", ops: BenchOps, agent: Bridge) {
  ;(window as unknown as BenchWindow).bench = {
    framework,
    agent,
    ops,
    async measure(op, ...args) {
      const start = performance.now()
      const result = (ops[op] as (...a: unknown[]) => unknown)(...args)
      if (result instanceof Promise) await result
      const sync = performance.now() - start
      await nextPaint()
      return { sync, paint: performance.now() - start }
    },
    verify() {
      return {
        rows: document.querySelectorAll("[data-row]").length,
        checked: document.querySelectorAll('[data-slot="switch"][data-checked]').length,
        edited: [...document.querySelectorAll<HTMLInputElement>('[data-slot="input"]')].filter((el) =>
          el.value.endsWith("edited"),
        ).length,
        options: document.querySelectorAll('[data-slot="select-item"]').length,
      }
    },
  }
}
