"use client"
import type { ComponentProps } from "react"
import {
  Pagination as PaginationPrimitive,
  PaginationList,
  PaginationItem,
  PaginationLink,
  PaginationEllipsis,
  PaginationPrevious,
  PaginationNext,
} from "@ui-sdk/react/pagination"
import "./pagination.css"

type PaginationProps = Omit<ComponentProps<typeof PaginationPrimitive>, "children"> & { compact?: boolean }

function Pagination({ compact, ...rest }: PaginationProps) {
  return (
    <PaginationPrimitive
      aria-label="Pagination"
      siblings={compact ? 0 : 1}
      data-compact={compact ? "" : undefined}
      {...rest}
    >
      <PaginationList>
        {(state) => (
          <>
            <PaginationItem>
              <PaginationPrevious aria-label="Previous page">
                <svg
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="m10 4-4 4 4 4" />
                </svg>
              </PaginationPrevious>
            </PaginationItem>
            {state.items.map((item) => (
              <PaginationItem key={item}>
                {typeof item === "number" ? (
                  <PaginationLink page={item}>
                    <span data-sd-page-content="">{item}</span>
                  </PaginationLink>
                ) : (
                  <PaginationEllipsis />
                )}
              </PaginationItem>
            ))}
            <PaginationItem>
              <PaginationNext aria-label="Next page">
                <svg
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="m6 4 4 4-4 4" />
                </svg>
              </PaginationNext>
            </PaginationItem>
          </>
        )}
      </PaginationList>
    </PaginationPrimitive>
  )
}

export { Pagination }
export type { PaginationProps }
