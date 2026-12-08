import { buttonAttrs } from "@/components/ui/button"

function Example() {
  return (
    <div style={{ display: "flex", "flex-wrap": "wrap", "justify-content": "center", gap: "0.5rem" }}>
      <a href="https://ui-sdk.dev/docs" target="_blank" rel="noreferrer" {...buttonAttrs("primary")}>
        Get started
      </a>
      <a href="https://ui-sdk.dev/docs/agents" target="_blank" rel="noreferrer" {...buttonAttrs("outline")}>
        Read the docs
        <svg
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="M6 3.5h6.5V10M12.5 3.5 4 12" />
        </svg>
      </a>
    </div>
  )
}

export { Example }
