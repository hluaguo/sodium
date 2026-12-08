import { For, omit } from "solid-js"
import {
  Pagination as PaginationPrimitive,
  PaginationList,
  PaginationItem,
  PaginationLink,
  PaginationEllipsis,
  PaginationPrevious,
  PaginationNext,
} from "@ui-sdk/solid/pagination"
import "./pagination.css"

type PaginationProps = Omit<Parameters<typeof PaginationPrimitive>[0], "children"> & { compact?: boolean }

function Pagination(props: PaginationProps) {
  const rest = omit(props, "compact")
  return (
    <PaginationPrimitive
      aria-label="Pagination"
      siblings={props.compact ? 0 : 1}
      data-compact={props.compact ? "" : undefined}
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
                  stroke-width="1.5"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true"
                >
                  <path d="m10 4-4 4 4 4" />
                </svg>
              </PaginationPrevious>
            </PaginationItem>
            <For each={state.items}>
              {(item) => (
                <PaginationItem>
                  {typeof item === "number" ? (
                    <PaginationLink page={item}>
                      <span data-sd-page-content="">{item}</span>
                    </PaginationLink>
                  ) : (
                    <PaginationEllipsis />
                  )}
                </PaginationItem>
              )}
            </For>
            <PaginationItem>
              <PaginationNext aria-label="Next page">
                <svg
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.5"
                  stroke-linecap="round"
                  stroke-linejoin="round"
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
