import { Toggle, ToggleGroup } from "@/components/ui/toggle"

function Example() {
  return (
    <ToggleGroup aria-label="Text style" multiple defaultValue={["bold"]}>
      <Toggle value="bold" aria-label="Bold">
        <svg
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="M4.5 3h4.25a2.5 2.5 0 0 1 0 5H4.5zM4.5 8h5a2.5 2.5 0 0 1 0 5h-5z" />
        </svg>
      </Toggle>
      <Toggle value="italic" aria-label="Italic">
        <svg
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
          aria-hidden="true"
        >
          <path d="M10 3H6.5M9.5 13H6M9 3 7 13" />
        </svg>
      </Toggle>
      <Toggle value="underline" aria-label="Underline">
        <svg
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
          aria-hidden="true"
        >
          <path d="M4.5 2.5V7a3.5 3.5 0 0 0 7 0V2.5M3.5 13.5h9" />
        </svg>
      </Toggle>
      <Toggle value="strike" aria-label="Strikethrough">
        <svg
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
          aria-hidden="true"
        >
          <path d="M2.5 8h11M11 4.5C10.5 3.5 9.4 3 8 3 6.3 3 5 3.9 5 5.25 5 6.4 5.9 7.1 7.5 7.6M5 11.5c.5 1 1.6 1.5 3 1.5 1.7 0 3-.9 3-2.25" />
        </svg>
      </Toggle>
    </ToggleGroup>
  )
}

export { Example }
