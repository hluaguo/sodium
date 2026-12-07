"use client"
import { useState, type ReactNode } from "react"
import type { ChangeDetails } from "@ui-sdk/core"
import type { CarouselPageChangeReason } from "@ui-sdk/core/carousel"
import type { SegmentedControlValueChangeReason } from "@ui-sdk/core/segmented-control"
import {
  Carousel,
  CarouselContent,
  CarouselIndicator,
  CarouselIndicatorGroup,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  CarouselViewport,
  createCarouselController,
} from "@ui-sdk/react/carousel"
import { SegmentedControl, SegmentedControlIndicator, SegmentedControlItem } from "@ui-sdk/react/segmented-control"
import { buttonAttrs } from "./button"
import { Toggle } from "./toggle"
import {
  clampGalleryIndex,
  formatGalleryCounter,
  resolveGalleryIndex,
  toggleGallerySelection,
  type SpatialGalleryItemBase,
  type SpatialGalleryMeta,
  type SpatialGalleryProjection,
  type SpatialGallerySelectionMode,
} from "@/lib/sodium-spatial-gallery"
import "./spatial-gallery.css"

export type { SpatialGalleryMeta, SpatialGalleryProjection, SpatialGallerySelectionMode }

export type SpatialGalleryItem = SpatialGalleryItemBase & {
  /** Custom visual artwork rendered inside the frame in place of `image`. */
  preview?: () => ReactNode
}

export type SpatialGalleryProps = {
  items: SpatialGalleryItem[]
  /** Accessible name for the gallery region. Defaults to `"Spatial gallery"`. */
  label?: string
  /** Controlled active item id. */
  value?: string
  /** Starting active item id when uncontrolled. Defaults to the first item. */
  defaultValue?: string
  /** Called when the active item changes through buttons, indicators, keys, or swipes. */
  onValueChange?: (id: string, details: ChangeDetails<CarouselPageChangeReason>) => void
  /** Controlled projection mode: `"depth"` (perspective deck) or `"flat"` (planar strip). */
  projection?: SpatialGalleryProjection
  /** Starting projection when uncontrolled. Defaults to `"depth"`. */
  defaultProjection?: SpatialGalleryProjection
  onProjectionChange?: (
    projection: SpatialGalleryProjection,
    details: ChangeDetails<SegmentedControlValueChangeReason>,
  ) => void
  /** Show the Depth / Flat projection control. Defaults to `true`. */
  showProjectionToggle?: boolean
  /** Shortlist selection mode for the active frame: `"multiple"` (default), `"single"`, or `"none"`. */
  selectionMode?: SpatialGallerySelectionMode
  /** Controlled selected item ids. */
  selected?: string[]
  /** Initial selected item ids when uncontrolled. */
  defaultSelected?: string[]
  onSelectedChange?: (selected: string[]) => void
  /** Loop seamlessly from the last item back to the first. */
  loop?: boolean
}

/**
 * An interactive dimensional gallery powered by ui-sdk Carousel. Frames angle along
 * a CSS-only perspective plane driven by `--carousel-item-progress`, with stable
 * keyboard/pointer navigation, Depth/Flat projection switching, and item selection.
 */
export function SpatialGallery(props: SpatialGalleryProps) {
  const [carousel] = useState(createCarouselController)
  const [internalId, setInternalId] = useState<string | undefined>(undefined)
  const [internalProjection, setInternalProjection] = useState<SpatialGalleryProjection | undefined>(undefined)
  const [internalSelected, setInternalSelected] = useState<string[] | undefined>(undefined)

  const activeIndex = resolveGalleryIndex(props.items, props.value ?? internalId ?? props.defaultValue)
  const activeItem = props.items[activeIndex]
  const projection: SpatialGalleryProjection =
    props.projection ?? internalProjection ?? props.defaultProjection ?? "depth"
  const selectionMode: SpatialGallerySelectionMode = props.selectionMode ?? "multiple"
  const selectedIds: string[] = props.selected ?? internalSelected ?? props.defaultSelected ?? []
  const activeSelected = activeItem ? selectedIds.includes(activeItem.id) : false
  const showProjectionToggle = props.showProjectionToggle ?? true

  const handlePageChange = (page: number, details: ChangeDetails<CarouselPageChangeReason>) => {
    const next = props.items[clampGalleryIndex(page - 1, props.items.length)]
    if (!next) return
    if (props.value === undefined) setInternalId(next.id)
    props.onValueChange?.(next.id, details)
  }

  const handleProjectionChange = (
    next: string | null,
    details: ChangeDetails<SegmentedControlValueChangeReason>,
  ) => {
    if (next !== "depth" && next !== "flat") return
    if (props.projection === undefined) setInternalProjection(next)
    props.onProjectionChange?.(next, details)
  }

  const handleToggleSelect = () => {
    if (!activeItem || selectionMode === "none") return
    const next = toggleGallerySelection(selectedIds, activeItem.id, selectionMode)
    if (props.selected === undefined) setInternalSelected(next)
    props.onSelectedChange?.(next)
  }

  return (
    <div
      data-slot="spatial-gallery"
      data-sodium-block=""
      data-projection={projection}
    >
      <div data-sd-gallery-bar="">
        <div data-sd-gallery-index="">
          <span data-sd-gallery-counter="">{formatGalleryCounter(activeIndex, props.items.length)}</span>
          {activeItem?.category ? <span data-sd-gallery-category="">{activeItem.category}</span> : null}
        </div>
        <div data-sd-gallery-controls="">
          {showProjectionToggle ? (
            <SegmentedControl
              aria-label="Projection"
              data-sd-gallery-projection=""
              value={projection}
              onValueChange={handleProjectionChange}
            >
              <SegmentedControlIndicator />
              <SegmentedControlItem value="depth">Depth</SegmentedControlItem>
              <SegmentedControlItem value="flat">Flat</SegmentedControlItem>
            </SegmentedControl>
          ) : null}
          <div data-sd-gallery-nav="">
            <CarouselPrevious controller={carousel} {...buttonAttrs("outline", "icon")} aria-label="Previous item">
              <svg
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M10 3.5 5.5 8 10 12.5" />
              </svg>
            </CarouselPrevious>
            <CarouselNext controller={carousel} {...buttonAttrs("outline", "icon")} aria-label="Next item">
              <svg
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M6 3.5 10.5 8 6 12.5" />
              </svg>
            </CarouselNext>
          </div>
        </div>
      </div>

      <Carousel
        controller={carousel}
        aria-label={props.label ?? "Spatial gallery"}
        align="center"
        loop={props.loop}
        page={activeIndex + 1}
        onPageChange={handlePageChange}
      >
        <div data-sd-gallery-stage="">
          <CarouselViewport>
            <CarouselContent>
              {props.items.map((item) => {
                const isSelected = selectedIds.includes(item.id)
                return (
                  <CarouselItem key={item.id} aria-label={item.title}>
                    <figure
                      data-sd-gallery-frame=""
                      data-selected={isSelected ? "" : undefined}
                    >
                      <div data-sd-gallery-media="">
                        {item.preview ? (
                          item.preview()
                        ) : item.image ? (
                          <img
                            src={item.image}
                            alt={item.alt ?? item.title}
                            loading="lazy"
                            draggable={false}
                          />
                        ) : null}
                      </div>
                      <span data-sd-gallery-selected-mark="" aria-hidden="true">
                        <svg
                          viewBox="0 0 16 16"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="m3.5 8.5 3 3 6-6.5" />
                        </svg>
                      </span>
                    </figure>
                  </CarouselItem>
                )
              })}
            </CarouselContent>
          </CarouselViewport>

          <div data-sd-gallery-rail="">
            <div data-sd-gallery-progress="" aria-hidden="true">
              <span />
            </div>
            <CarouselIndicatorGroup aria-label="Choose item">
              {props.items.map((item, index) => (
                <CarouselIndicator
                  key={item.id}
                  page={index + 1}
                  aria-label={item.title}
                  data-selected-item={selectedIds.includes(item.id) ? "" : undefined}
                />
              ))}
            </CarouselIndicatorGroup>
          </div>
        </div>
      </Carousel>

      {activeItem ? (
        <div data-sd-gallery-ledger="">
          <div data-sd-gallery-info="">
            <strong data-sd-gallery-title="">{activeItem.title}</strong>
            {activeItem.description ? <p data-sd-gallery-desc="">{activeItem.description}</p> : null}
            {activeItem.meta?.length ? (
              <dl data-sd-gallery-meta="">
                {activeItem.meta.map((entry) => (
                  <div key={entry.label}>
                    <dt>{entry.label}</dt>
                    <dd>{entry.value}</dd>
                  </div>
                ))}
              </dl>
            ) : null}
          </div>
          {selectionMode !== "none" ? (
            <div data-sd-gallery-actions="">
              <Toggle
                variant="outline"
                size="sm"
                aria-label={`Select ${activeItem.title}`}
                pressed={activeSelected}
                onPressedChange={handleToggleSelect}
              >
                <svg
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="m3.5 8.5 3 3 6-6.5" />
                </svg>
                {activeSelected ? "Selected" : "Select"}
              </Toggle>
              {selectedIds.length > 0 ? (
                <span data-sd-gallery-count="" role="status">
                  {selectedIds.length} selected
                </span>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
