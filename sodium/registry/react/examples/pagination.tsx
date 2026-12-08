"use client"
import { useState } from "react"
import { Pagination } from "@/components/ui/pagination"

export function Example(props: { compact?: boolean } = {}) {
  const [page, setPage] = useState(3)
  return (
    <div style={{ display: "grid", gap: "0.75rem", justifyItems: "center" }}>
      <Pagination
        aria-label="Catalog pages"
        total={120}
        pageSize={10}
        page={page}
        onPageChange={setPage}
        compact={props.compact}
      />
      <span
        aria-live="polite"
        style={{ fontSize: "var(--sd-text-sm)", color: "var(--sd-muted-fg)", fontVariantNumeric: "tabular-nums" }}
      >
        Showing {(page - 1) * 10 + 1}–{page * 10} of 120
      </span>
    </div>
  )
}
