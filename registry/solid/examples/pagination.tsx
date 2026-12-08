import { createSignal } from "solid-js"
import { Pagination } from "@/components/ui/pagination"

export function Example(props: { compact?: boolean } = {}) {
  const [page, setPage] = createSignal(3)
  return (
    <div style={{ display: "grid", gap: "0.75rem", "justify-items": "center" }}>
      <Pagination
        aria-label="Catalog pages"
        total={120}
        pageSize={10}
        page={page()}
        onPageChange={setPage}
        compact={props.compact}
      />
      <span
        aria-live="polite"
        style={{
          "font-size": "var(--sd-text-sm)",
          color: "var(--sd-muted-fg)",
          "font-variant-numeric": "tabular-nums",
        }}
      >
        Showing {(page() - 1) * 10 + 1}–{page() * 10} of 120
      </span>
    </div>
  )
}
