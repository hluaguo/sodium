/**
 * The contract both benchmark apps implement. Each op changes app state and
 * flushes it to the DOM synchronously (Solid's flush(), React's flushSync), so
 * `sync` is the time to an updated DOM and `paint` adds styles, layout and the frame.
 */
export type BenchOps = {
  /** Render n rows. Each row is a Checkbox, a Switch, an Input and a Button. */
  mount(n: number): void
  clear(): void
  /** Flip one row's switch through app state. */
  toggleOne(index: number): void
  /** Flip every switch through app state. */
  toggleAll(): void
  /** Set the text of every `step`th input. */
  editEvery(step: number): void
  /** Render a Select with n items, closed. */
  mountSelect(n: number): void
  openSelect(): void
  closeSelect(): void
  /** Turn one switch on through the ui-sdk agent bridge, by its label. */
  agentAct(index: number): Promise<boolean>
}

export type Timing = { sync: number; paint: number }

/** The ui-sdk agent bridge, the same API in @ui-sdk/solid/agent and @ui-sdk/react/agent. */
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

/** Resolves after the next frame has painted. */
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
    // Reads the DOM, not app state, so both apps are checked the same way.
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
