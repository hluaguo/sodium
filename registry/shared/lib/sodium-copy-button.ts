import { definePrimitive } from "@ui-sdk/core"

export type CopyButtonProps = {
  text: string
  label?: string
  copiedLabel?: string
  variant?: "primary" | "secondary" | "outline" | "ghost" | "danger" | "accent"
  size?: "sm" | "md" | "lg" | "icon"
  disabled?: boolean
  resetAfter?: number
  onCopy?: (text: string) => void
}

type CopyState = { value: "idle" | "copied" | "error"; disabled: boolean }

export const copyButtonPrimitive = definePrimitive({
  name: "copy-button",
  options: { text: "string", resetAfter: "number", disabled: "boolean", onCopy: "callback" },
  state: (options: Pick<CopyButtonProps, "text" | "resetAfter" | "disabled" | "onCopy">): CopyState => ({
    value: "idle",
    disabled: !!options.disabled,
  }),
  sync: (options) => ({ disabled: !!options.disabled }),
  api: (context) => {
    let timer: ReturnType<typeof setTimeout> | undefined
    let pending = false
    let alive = true
    context.onDestroy(() => {
      alive = false
      clearTimeout(timer)
    })
    return {
      async copy() {
        if (pending || context.options().disabled) return
        pending = true
        clearTimeout(timer)
        const text = context.options().text
        try {
          await navigator.clipboard.writeText(text)
        } catch {
          if (alive) context.store.set({ value: "error" })
          pending = false
          if (alive)
            timer = setTimeout(() => context.store.set({ value: "idle" }), context.options().resetAfter ?? 2000)
          return
        }
        pending = false
        if (!alive) return
        context.store.set({ value: "copied" })
        timer = setTimeout(() => context.store.set({ value: "idle" }), context.options().resetAfter ?? 2000)
        context.options().onCopy?.(text)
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
