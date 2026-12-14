import { definePrimitive } from "@ui-sdk/core"
import { copyText } from "./sodium-clipboard"

export type CopyControlOptions = {
  text: string
  disabled?: boolean
  resetAfter?: number
  onCopy?: (text: string) => void
}

type CopyState = { value: "idle" | "copied" | "error"; disabled: boolean }

export function createCopyControl(name: string) {
  return definePrimitive({
    name,
    options: { text: "string", resetAfter: "number", disabled: "boolean", onCopy: "callback" },
    state: (options: CopyControlOptions): CopyState => ({
      value: "idle",
      disabled: !!options.disabled,
    }),
    sync: (options) => ({ disabled: !!options.disabled }),
    api: (context) => {
      let timer: ReturnType<typeof setTimeout> | undefined
      let pending = false
      let alive = true
      let content = context.options().text
      context.onOptions(({ text }) => {
        if (text === content) return
        content = text
        clearTimeout(timer)
        context.store.set({ value: "idle" })
      })
      context.onDestroy(() => {
        alive = false
        clearTimeout(timer)
      })
      return {
        async copy() {
          if (pending || context.options().disabled) return
          pending = true
          clearTimeout(timer)
          const { text, onCopy } = context.options()
          const copied = await copyText(text)
          pending = false
          if (!alive) return
          if (content === text) {
            context.store.set({ value: copied ? "copied" : "error" })
            timer = setTimeout(() => context.store.set({ value: "idle" }), context.options().resetAfter ?? 2000)
          }
          if (copied) onCopy?.(text)
        },
      }
    },
    agent: { actions: ["copy"] },
    slots: (slot) => ({
      root: slot<{}, { value: CopyState["value"] }>({
        attrs: (state) => ({
          type: "button",
          "data-state": state.value,
          disabled: state.disabled ? "" : undefined,
          "data-disabled": state.disabled ? "" : undefined,
        }),
        state: (state) => ({ value: state.value }),
        press: ({ api }) => {
          void api.copy()
        },
      }),
    }),
  })
}
export const copyButtonPrimitive = createCopyControl("copy-button")
