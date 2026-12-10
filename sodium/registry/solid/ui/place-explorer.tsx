import { createSignal, createMemo, For } from "solid-js"
import type { JSX } from "@solidjs/web"
import { Button } from "./button"
import { Input, InputClear, InputGroup } from "./input"
import { Toggle } from "./toggle"
import { flipKeyed } from "@/lib/sodium-flip"
import { hoverCollection } from "@/lib/sodium-hover-collection"
import {
  derivePlaceCategories,
  filterPlaces,
  resolveActivePlace,
  toggleSavedPlaceId,
  clampMapPercent,
  formatPinNumber,
  savedTrailPath,
  type PlaceItem,
  type PlaceExplorerBaseProps,
  type PlaceExplorerMapContext,
} from "@/lib/sodium-place-explorer"
import "./place-explorer.css"

export type { PlaceItem, PlaceExplorerMapContext }
export type PlaceExplorerProps = PlaceExplorerBaseProps & {
  /** Optional map artwork factory. Draw a schematic SVG; interactive pins render above it. */
  renderMap?: (context: PlaceExplorerMapContext) => JSX.Element
}

function PinIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path d="M19 10c0 5-7 10-7 10S5 15 5 10a7 7 0 1 1 14 0Z" />
      <circle cx="12" cy="10" r="2.5" />
    </svg>
  )
}
function SaveIcon(props: { saved: boolean }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill={props.saved ? "currentColor" : "none"}
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path d="M4 2.5h8v11l-4-3-4 3z" />
    </svg>
  )
}

/** Neutral schematic artwork, not a geographic map or real navigation service. */
function MapArtwork() {
  return (
    <svg data-pe-map-svg="" viewBox="0 0 600 380" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 0H600V380H0Z" fill="var(--sd-muted)" />
      <path
        d="M0 0H245Q205 62 252 113T226 213Q183 249 220 308L245 380H0Z"
        fill="var(--sd-surface)"
        stroke="currentColor"
        stroke-opacity=".14"
        stroke-width="1.5"
      />
      <g fill="var(--sd-surface)" stroke="currentColor" stroke-opacity=".1" stroke-width="1.5" stroke-linejoin="round">
        <path d="m270 21 95-3 15 67-101 16ZM382 18h91l-6 51-72 14ZM489 18h93v51l-101 4ZM281 117l104-18 11 66-106 16ZM412 100l64-18 104 8v64l-158 10ZM265 199l115-19 12 72-122 20ZM415 184l165-12v74l-157 6ZM267 286l123-17 15 91H280ZM426 269l154-8v99H442Z" />
        <path d="m18 19 116 4 25 56-141-4ZM18 94l149 3 7 65H18ZM18 183l151-4-12 63-139 11ZM18 270l139-9 24 99H18Z" />
      </g>
      <g fill="none" stroke="var(--sd-surface)" stroke-width="8" stroke-linecap="round">
        <path d="M246 0Q218 78 265 101T251 248L242 380" />
        <path d="M0 86Q165 84 276 110T600 78M0 172 243 183 600 162M0 262 260 280 600 253" />
        <path d="M373 0 423 380M477 0 482 380" />
      </g>
      <g fill="none" stroke="currentColor" stroke-opacity=".13" stroke-width="1.5">
        <path d="M20 115h120m-120 18h120m-120 18h120M18 298h136M18 319h136M18 340h136M304 205h64M304 229h64M447 295h103M447 319h103M447 343h103" />
      </g>
      <text data-pe-map-label="" x="43" y="56">
        West bank
      </text>
      <text data-pe-map-label="" x="309" y="48">
        Old town
      </text>
      <text data-pe-map-label="" x="436" y="245">
        East quarter
      </text>
      <path
        d="M560 30V52m-5-17 5-5 5 5"
        fill="none"
        stroke="currentColor"
        stroke-width="1.5"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
      <text data-pe-map-label="" x="556" y="25">
        N
      </text>
    </svg>
  )
}

export function PlaceExplorer(props: PlaceExplorerProps) {
  const [localActive, setActive] = createSignal<string | null | undefined>(undefined)
  const [localSaved, setSaved] = createSignal<readonly string[] | undefined>(undefined)
  const [localCategory, setCategory] = createSignal<string | undefined>(undefined)
  const [localQuery, setQuery] = createSignal<string | undefined>(undefined)
  const [localSavedOnly, setSavedOnly] = createSignal<boolean | undefined>(undefined)
  const [pointerId, setHover] = createSignal<string | null>(null)
  const [focusedId, setFocusedId] = createSignal<string | null>(null)
  let listEl: HTMLDivElement | undefined
  const flipPlaces = (fn: () => void) =>
    flipKeyed(listEl, "[data-pe-row]", "data-place-id", () => {
      fn()
      return true
    })
  const saved = createMemo(() => props.savedIds ?? localSaved() ?? props.defaultSavedIds ?? [])
  const category = createMemo(() => props.category ?? localCategory() ?? props.defaultCategory ?? "all")
  const query = createMemo(() => props.query ?? localQuery() ?? props.defaultQuery ?? "")
  const savedOnly = createMemo(() => props.savedOnly ?? localSavedOnly() ?? props.defaultSavedOnly ?? false)
  const categories = createMemo(() => [
    "all",
    ...derivePlaceCategories(props.places, props.categories).filter((name) => name !== "all"),
  ])
  const visible = createMemo(() =>
    filterPlaces(props.places, { query: query(), category: category(), savedOnly: savedOnly(), savedIds: saved() }),
  )
  const hover = createMemo(() => {
    const id = pointerId() ?? focusedId()
    return visible().some((place) => place.id === id) ? id : null
  })
  const active = createMemo(() =>
    resolveActivePlace(
      visible(),
      props.activeId !== undefined ? props.activeId : (localActive() ?? props.defaultActiveId),
    ),
  )

  const selectPlace = (id: string) => {
    setActive(id)
    props.onActiveChange?.(id)
  }
  const toggleSave = (id: string) => {
    const ids = toggleSavedPlaceId(saved(), id)
    setSaved(ids)
    props.onSavedChange?.(ids)
  }
  const changeCategory = (value: string) =>
    flipPlaces(() => {
      setCategory(value)
      props.onCategoryChange?.(value)
    })
  const changeQuery = (value: string) =>
    flipPlaces(() => {
      setQuery(value)
      props.onQueryChange?.(value)
    })
  const changeSavedOnly = (value: boolean) =>
    flipPlaces(() => {
      setSavedOnly(value)
      props.onSavedOnlyChange?.(value)
    })
  const context = (): PlaceExplorerMapContext => ({
    places: props.places,
    visiblePlaces: visible(),
    activePlace: active(),
    hoveredId: hover(),
    savedIds: saved(),
    selectPlace,
    hoverPlace: setHover,
    toggleSave,
  })
  const clearFilters = () =>
    flipPlaces(() => {
      setCategory("all")
      props.onCategoryChange?.("all")
      setQuery("")
      props.onQueryChange?.("")
      setSavedOnly(false)
      props.onSavedOnlyChange?.(false)
    })

  return (
    <section
      data-slot="place-explorer"
      data-sodium-block=""
      aria-label={props.label ?? props.title ?? "Place explorer"}
    >
      <header data-pe-header="">
        <div data-pe-head-row="">
          <div data-pe-title-group="">
            <span data-pe-symbol="" aria-hidden="true">
              <PinIcon />
            </span>
            <div data-pe-title-copy="">
              <h3 data-slot="place-explorer-title">{props.title ?? "Place explorer"}</h3>
              {props.region ? <span data-pe-region="">{props.region}</span> : null}
            </div>
          </div>
          <span data-pe-counts="" aria-live="polite">
            <strong>{visible().length}</strong> of {props.places.length} places
          </span>
        </div>
        <div data-pe-toolbar="">
          <div data-pe-search="">
            <InputGroup>
              <Input
                size="sm"
                aria-label="Search places"
                placeholder="Search places"
                value={query()}
                onValueChange={changeQuery}
              />
              <InputClear aria-label="Clear place search" />
            </InputGroup>
          </div>
          <div data-pe-filters="" role="group" aria-label="Place categories">
            <For each={categories()}>
              {(name) => (
                <Toggle
                  size="sm"
                  variant="ghost"
                  pressed={category() === name}
                  onPressedChange={() => changeCategory(name)}
                  aria-label={name === "all" ? "All places" : name}
                >
                  {name === "all" ? "All" : name}
                </Toggle>
              )}
            </For>
          </div>
          <Toggle
            variant="outline"
            size="sm"
            data-pe-saved-toggle=""
            pressed={savedOnly()}
            onPressedChange={changeSavedOnly}
            aria-label="Saved places"
          >
            <SaveIcon saved={savedOnly()} />
            <span>Saved</span>
            <span data-pe-saved-count="">{saved().length}</span>
          </Toggle>
        </div>
      </header>
      <div data-pe-layout="">
        <div data-pe-map-column="">
          <div data-pe-map-stage="">
            {props.renderMap ? props.renderMap(context()) : <MapArtwork />}
            <svg
              viewBox="0 0 600 380"
              preserveAspectRatio="none"
              style={{ position: "absolute", inset: "0", width: "100%", height: "100%", "pointer-events": "none" }}
              aria-hidden="true"
            >
              <path data-pe-saved-trail="" d={savedTrailPath(visible(), saved())} />
            </svg>
            {active() ? (
              <div data-pe-reticle-layer="" aria-hidden="true">
                <div
                  data-pe-reticle-track=""
                  style={{
                    transform: `translate3d(${clampMapPercent(active()!.x)}%, ${clampMapPercent(active()!.y)}%, 0)`,
                  }}
                >
                  <span data-pe-reticle-ring="" />
                </div>
              </div>
            ) : null}
            <div data-pe-pins="" aria-label="Map pins">
              <For each={visible()}>
                {(place, index) => (
                  <Button
                    variant="ghost"
                    data-pe-pin=""
                    data-active={active()?.id === place.id ? "" : undefined}
                    data-highlighted={hover() === place.id ? "" : undefined}
                    data-saved={saved().includes(place.id) ? "" : undefined}
                    aria-label={`Map pin: ${place.name}`}
                    aria-pressed={active()?.id === place.id ? "true" : "false"}
                    style={{ left: `${clampMapPercent(place.x)}%`, top: `${clampMapPercent(place.y)}%` }}
                    onPointerEnter={(event) => {
                      if (event.pointerType !== "touch") setHover(place.id)
                    }}
                    onPointerLeave={() => setHover((id) => (id === place.id ? null : id))}
                    onPointerCancel={() => setHover((id) => (id === place.id ? null : id))}
                    onFocus={(event) => {
                      if (event.target.matches(":focus-visible")) setFocusedId(place.id)
                    }}
                    onBlur={() => setFocusedId((id) => (id === place.id ? null : id))}
                    onClick={() => selectPlace(place.id)}
                  >
                    <span data-pe-pin-visual="" aria-hidden="true">
                      {formatPinNumber(index())}
                      <span data-pe-pin-saved-dot="" />
                    </span>
                  </Button>
                )}
              </For>
            </div>
            <div data-pe-map-hud="" aria-hidden="true">
              <span>Schematic</span>
              <span>{props.region ?? "Place map"}</span>
            </div>
          </div>
          <div data-pe-detail="" aria-label="Place details">
            <For
              each={active() ? [active()!] : []}
              fallback={<p data-pe-detail-desc="">Select a place to view details.</p>}
            >
              {(place) => (
                <div data-pe-detail-body="">
                  <div data-pe-detail-head="">
                    <div data-pe-detail-title-group="">
                      <span data-pe-detail-eyebrow="">
                        {place.category} · {place.neighborhood}
                      </span>
                      <h4 data-slot="place-explorer-detail-title">{place.name}</h4>
                    </div>
                    <Toggle
                      variant="outline"
                      size="sm"
                      aria-label={`Save selected place: ${place.name}`}
                      pressed={saved().includes(place.id)}
                      onPressedChange={() => toggleSave(place.id)}
                    >
                      <SaveIcon saved={saved().includes(place.id)} />
                      {saved().includes(place.id) ? "Saved" : "Save"}
                    </Toggle>
                  </div>
                  <p data-pe-detail-desc="">{place.description}</p>
                  <dl data-pe-detail-meta="">
                    {place.distance ? (
                      <div>
                        <dt>Distance</dt>
                        <dd>{place.distance}</dd>
                      </div>
                    ) : null}
                    {place.hours ? (
                      <div>
                        <dt>Hours</dt>
                        <dd>{place.hours}</dd>
                      </div>
                    ) : null}
                    {place.rating ? (
                      <div>
                        <dt>Rating</dt>
                        <dd>{place.rating}</dd>
                      </div>
                    ) : null}
                    {place.coordinates ? (
                      <div>
                        <dt>Coordinates</dt>
                        <dd>{place.coordinates}</dd>
                      </div>
                    ) : null}
                  </dl>
                  {props.onPlaceAction ? (
                    <div data-pe-detail-actions="">
                      <Button size="sm" onClick={() => props.onPlaceAction?.(place)}>
                        {props.actionLabel ?? "Add to itinerary"}
                      </Button>
                    </div>
                  ) : null}
                </div>
              )}
            </For>
          </div>
        </div>
        <div data-pe-list-column="">
          <div
            ref={(el) => {
              listEl = el
            }}
            data-pe-list=""
            {...hoverCollection((item) => setHover(item?.dataset.sdHoverItem ?? null))}
            role="list"
            aria-label="Places"
          >
            {!visible().length ? (
              <div data-pe-empty="">
                <p>No places match your filters.</p>
                <Button variant="outline" size="sm" onClick={clearFilters}>
                  Clear filters
                </Button>
              </div>
            ) : null}
            <For each={visible()}>
              {(place, index) => (
                <div
                  role="listitem"
                  data-pe-row=""
                  data-place-id={place.id}
                  data-sd-hover-item={place.id}
                  data-active={active()?.id === place.id ? "" : undefined}
                  data-highlighted={hover() === place.id ? "" : undefined}
                  data-saved={saved().includes(place.id) ? "" : undefined}
                  onFocusIn={(event) => {
                    if ((event.target as HTMLElement).matches(":focus-visible")) setFocusedId(place.id)
                  }}
                  onFocusOut={(event) => {
                    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                      setFocusedId((id) => (id === place.id ? null : id))
                    }
                  }}
                >
                  <Button
                    variant="ghost"
                    data-pe-row-btn=""
                    aria-label={`Select ${place.name}`}
                    aria-pressed={active()?.id === place.id ? "true" : "false"}
                    onClick={() => selectPlace(place.id)}
                  >
                    <span data-pe-row-num="" aria-hidden="true">
                      {formatPinNumber(index())}
                    </span>
                    <span data-pe-row-copy="">
                      <span data-pe-row-name="">{place.name}</span>
                      <span data-pe-row-meta="">
                        <span>{place.category}</span>
                        <span>·</span>
                        <span>{place.neighborhood}</span>
                      </span>
                    </span>
                    {place.distance ? <span data-pe-row-distance="">{place.distance}</span> : null}
                  </Button>
                  <Toggle
                    variant="ghost"
                    size="sm"
                    data-pe-row-save=""
                    pressed={saved().includes(place.id)}
                    onPressedChange={() => toggleSave(place.id)}
                    aria-label={`Save ${place.name}`}
                  >
                    <SaveIcon saved={saved().includes(place.id)} />
                  </Toggle>
                </div>
              )}
            </For>
          </div>
        </div>
      </div>
    </section>
  )
}
