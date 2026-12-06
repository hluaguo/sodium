import { createSignal } from "solid-js"
import { Input, InputClear, InputGroup } from "@/components/ui/input"

function Example() {
  const [query, setQuery] = createSignal("")

  return (
    <div style={{ display: "grid", gap: "0.5rem", width: "min(100%, 20rem)" }}>
      <InputGroup>
        <Input
          type="search"
          aria-label="Search projects"
          placeholder="Search projects"
          value={query()}
          onValueChange={(value) => setQuery(value)}
        />
        <InputClear />
      </InputGroup>
      <p style={{ margin: 0, color: "var(--sd-muted-fg)", "font-size": "0.8125rem" }}>
        {query() ? `Searching for “${query()}”` : "Type to search."}
      </p>
    </div>
  )
}

export { Example }
