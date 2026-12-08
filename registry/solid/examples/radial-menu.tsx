import { createSignal } from "solid-js"
import { RadialMenu, type RadialMenuItem } from "@/components/ui/radial-menu"

const actions = [
  ["Search", "M11.5 6.75a4.75 4.75 0 1 1-9.5 0 4.75 4.75 0 0 1 9.5 0ZM10.25 10.25 14 14"],
  ["Note", "M3 2.5h10v7L9 13.5H3zM9 13.5v-4h4M5.5 5.5h5M5.5 8h2.5"],
  ["Pin", "m6 2 7 7-2 1-2.5-1-3 2-2.5-2.5 2-3-1-2.5zM4.25 10.75 1.5 13.5"],
  ["Share", "M8 10V1.75m-3 3 3-3 3 3M4.5 7.5H3v6.75h10V7.5h-1.5"],
  ["Archive", "M2 2.5h12v3H2zM3 5.5v8h10v-8M6.5 8.5h3"],
]

export function Example() {
  const [selected, setSelected] = createSignal("")
  const items: RadialMenuItem[] = actions.map(([label, path]) => ({
    id: label.toLowerCase(),
    label,
    icon: (
      <svg
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        stroke-width="1.5"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <path d={path} />
      </svg>
    ),
  }))

  return (
    <div data-sd-radial-example="">
      <RadialMenu items={items} onSelect={(id) => setSelected(items.find((item) => item.id === id)?.label ?? id)} />
      <p data-sd-radial-status="" role="status">
        {selected() ? `Last action: ${selected()}` : "No action selected"}
      </p>
    </div>
  )
}
