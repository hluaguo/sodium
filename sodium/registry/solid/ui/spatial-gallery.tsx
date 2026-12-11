import type { JSX } from "@solidjs/web"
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
} from "@ui-sdk/solid/carousel"
import { SegmentedControl, SegmentedControlIndicator, SegmentedControlItem } from "@ui-sdk/solid/segmented-control"
import { createMemo, createSignal, For, Show } from "solid-js"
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
  preview?: () => JSX.Element
}

export type SpatialGalleryProps = {
  items: SpatialGalleryItem[]
  label?: string
  value?: string
  defaultValue?: string
  onValueChange?: (id: string, details: ChangeDetails<CarouselPageChangeReason>) => void
  projection?: SpatialGalleryProjection
  defaultProjection?: SpatialGalleryProjection
  onProjectionChange?: (
    projection: SpatialGalleryProjection,
    details: ChangeDetails<SegmentedControlValueChangeReason>,
  ) => void
  showProjectionToggle?: boolean
  selectionMode?: SpatialGallerySelectionMode
  selected?: string[]
  defaultSelected?: string[]
  onSelectedChange?: (selected: string[]) => void
  loop?: boolean
}

export function SpatialGallery(props: SpatialGalleryProps) {
  const carousel = createCarouselController()
  const [internalId, setInternalId] = createSignal<string | undefined>(undefined)
  const [internalProjection, setInternalProjection] = createSignal<SpatialGalleryProjection | undefined>(undefined)
  const [internalSelected, setInternalSelected] = createSignal<string[] | undefined>(undefined)

  const activeIndex = createMemo(() => {
    const id = props.value ?? internalId() ?? props.defaultValue
    return resolveGalleryIndex(props.items, id)
  })
  const activeItem = createMemo(() => props.items[activeIndex()])
  const projection = createMemo<SpatialGalleryProjection>(
    () => props.projection ?? internalProjection() ?? props.defaultProjection ?? "depth",
  )
  const selectionMode = createMemo<SpatialGallerySelectionMode>(() => props.selectionMode ?? "multiple")
  const selectedIds = createMemo<string[]>(() => props.selected ?? internalSelected() ?? props.defaultSelected ?? [])
  const activeSelected = createMemo(() => {
    const item = activeItem()
    return item ? selectedIds().includes(item.id) : false
  })

  const handlePageChange = (page: number, details: ChangeDetails<CarouselPageChangeReason>) => {
    const next = props.items[clampGalleryIndex(page - 1, props.items.length)]
    if (!next) return
    if (props.value === undefined) setInternalId(next.id)
    props.onValueChange?.(next.id, details)
  }

  const handleProjectionChange = (next: string | null, details: ChangeDetails<SegmentedControlValueChangeReason>) => {
    if (next !== "depth" && next !== "flat") return
    if (props.projection === undefined) setInternalProjection(next)
    props.onProjectionChange?.(next, details)
  }

  const handleToggleSelect = () => {
    const item = activeItem()
    if (!item || selectionMode() === "none") return
    const next = toggleGallerySelection(selectedIds(), item.id, selectionMode())
    if (props.selected === undefined) setInternalSelected(next)
    props.onSelectedChange?.(next)
  }

  return (
    <div data-slot="spatial-gallery" data-sodium-block="" data-projection={projection()}>
      <div data-sd-gallery-bar="">
        <div data-sd-gallery-index="">
          <span data-sd-gallery-counter="">{formatGalleryCounter(activeIndex(), props.items.length)}</span>
          <Show when={activeItem()?.category}>
            <span data-sd-gallery-category="">{activeItem()?.category}</span>
          </Show>
        </div>
        <div data-sd-gallery-controls="">
          <Show when={props.showProjectionToggle ?? true}>
            <SegmentedControl
              aria-label="Projection"
              data-sd-gallery-projection=""
              value={projection()}
              onValueChange={handleProjectionChange}
            >
              <SegmentedControlIndicator />
              <SegmentedControlItem value="depth">Depth</SegmentedControlItem>
              <SegmentedControlItem value="flat">Flat</SegmentedControlItem>
            </SegmentedControl>
          </Show>
          <div data-sd-gallery-nav="">
            <CarouselPrevious controller={carousel} {...buttonAttrs("outline", "icon")} aria-label="Previous item">
              <svg
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                stroke-width="1.5"
                stroke-linecap="round"
                stroke-linejoin="round"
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
                stroke-width="1.5"
                stroke-linecap="round"
                stroke-linejoin="round"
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
        page={activeIndex() + 1}
        onPageChange={handlePageChange}
      >
        <div data-sd-gallery-stage="">
          <CarouselViewport>
            <CarouselContent>
              <For each={props.items}>
                {(item) => {
                  const isSelected = () => selectedIds().includes(item.id)
                  return (
                    <CarouselItem aria-label={item.title}>
                      <figure data-sd-gallery-frame="" data-selected={isSelected() ? "" : undefined}>
                        <div data-sd-gallery-media="">
                          <Show
                            when={item.preview}
                            fallback={
                              <Show when={item.image}>
                                <img src={item.image} alt={item.alt ?? item.title} loading="lazy" draggable={false} />
                              </Show>
                            }
                          >
                            {item.preview?.()}
                          </Show>
                        </div>
                        <span data-sd-gallery-selected-mark="" aria-hidden="true">
                          <svg
                            viewBox="0 0 16 16"
                            fill="none"
                            stroke="currentColor"
                            stroke-width="1.5"
                            stroke-linecap="round"
                            stroke-linejoin="round"
                          >
                            <path d="m3.5 8.5 3 3 6-6.5" />
                          </svg>
                        </span>
                      </figure>
                    </CarouselItem>
                  )
                }}
              </For>
            </CarouselContent>
          </CarouselViewport>

          <div data-sd-gallery-rail="">
            <div data-sd-gallery-progress="" aria-hidden="true">
              <span />
            </div>
            <CarouselIndicatorGroup aria-label="Choose item">
              <For each={props.items}>
                {(item, index) => (
                  <CarouselIndicator
                    page={index() + 1}
                    aria-label={item.title}
                    data-selected-item={selectedIds().includes(item.id) ? "" : undefined}
                  />
                )}
              </For>
            </CarouselIndicatorGroup>
          </div>
        </div>
      </Carousel>

      <Show when={activeItem()}>
        {(item) => (
          <div data-sd-gallery-ledger="">
            <div data-sd-gallery-info="">
              <strong data-sd-gallery-title="">{item().title}</strong>
              <Show when={item().description}>
                <p data-sd-gallery-desc="">{item().description}</p>
              </Show>
              <Show when={item().meta?.length}>
                <dl data-sd-gallery-meta="">
                  <For each={item().meta}>
                    {(entry) => (
                      <div>
                        <dt>{entry.label}</dt>
                        <dd>{entry.value}</dd>
                      </div>
                    )}
                  </For>
                </dl>
              </Show>
            </div>
            <Show when={selectionMode() !== "none"}>
              <div data-sd-gallery-actions="">
                <Toggle
                  variant="outline"
                  size="sm"
                  aria-label={`Select ${item().title}`}
                  pressed={activeSelected()}
                  onPressedChange={handleToggleSelect}
                >
                  <svg
                    viewBox="0 0 16 16"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.5"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    aria-hidden="true"
                  >
                    <path d="m3.5 8.5 3 3 6-6.5" />
                  </svg>
                  {activeSelected() ? "Selected" : "Select"}
                </Toggle>
                <Show when={selectedIds().length > 0}>
                  <span data-sd-gallery-count="" role="status">
                    {selectedIds().length} selected
                  </span>
                </Show>
              </div>
            </Show>
          </div>
        )}
      </Show>
    </div>
  )
}
