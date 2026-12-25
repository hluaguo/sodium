import { Dynamic } from "@solidjs/web"
import { createEffect, createMemo, createSignal, For, onSettled, Show } from "solid-js"
import {
  canShareYearCard,
  keepYearCard,
  yearCaption,
  yearCardLines,
  yearChapters,
  yearDates,
  yearDays,
  yearPeriods,
  yearPieces,
  yearPlaceStyle,
  yearScene,
  yearSpace,
  yearStats,
  yearSwipe,
  type YearArea,
  type YearInReviewProps,
} from "@/lib/sodium-year-in-review"
import { ActivityHeatmap } from "./activity-heatmap"
import { Button } from "./button"
import { RankedBreakdown } from "./ranked-breakdown"
import "./year-in-review.css"

export type { YearChapter, YearInReviewProps, YearItem, YearLayout } from "@/lib/sodium-year-in-review"

export function YearInReview(props: YearInReviewProps) {
  const pieces = createMemo(() => yearPieces(props.items))
  const stats = createMemo(() => yearStats(props, pieces()))
  const chapters = createMemo(() => yearChapters(props, pieces(), stats()))
  const [index, setIndex] = createSignal(0)
  const [area, setArea] = createSignal<YearArea>()
  const [held, setHeld] = createSignal<string>()
  const [notice, setNotice] = createSignal("")
  const [sharing, setSharing] = createSignal(false)
  const chapter = () => chapters()[Math.min(index(), chapters().length - 1)]
  const last = () => index() >= chapters().length - 1
  const scene = createMemo(() => {
    const [current, space] = [chapter(), area()]
    return current && space ? yearScene(current, pieces(), stats(), space) : undefined
  })
  const caption = createMemo(() => {
    const piece = pieces().find((entry) => entry.item.id === held())
    return piece ? yearCaption(piece, stats(), props.locale) : undefined
  })
  const words = createMemo(() =>
    (chapter()?.title ?? "").split(" ").map((text, at) => ({ id: `${chapter()?.id}-${at}-${text}`, text })),
  )
  const level = () => props.headingLevel ?? 1
  let stage!: HTMLDivElement
  let space!: HTMLDivElement
  let numbers!: HTMLElement

  const measure = () => setArea(yearSpace(space))
  createEffect(chapter, () => {
    measure()
  })
  onSettled(() => {
    setSharing(canShareYearCard())
    const observer = new ResizeObserver(measure)
    observer.observe(space)
    observer.observe(stage)
    return () => observer.disconnect()
  })

  const show = (next: number) => {
    setHeld(undefined)
    setNotice("")
    setIndex(Math.max(0, Math.min(chapters().length - 1, next)))
  }
  const turn = (direction: number) => direction && show(index() + direction)
  const swipe = yearSwipe()
  const keep = async (share: boolean) => setNotice(await keepYearCard(stage, props, pieces(), stats(), share))
  const hold = (event: PointerEvent) =>
    setHeld((event.target as Element).closest<HTMLElement>("[data-year-item]")?.dataset.yearItem)

  return (
    <div data-slot="year-in-review">
      <section
        data-slot="year-in-review-story"
        data-layout={chapter()?.layout}
        aria-label={`${props.year} in review`}
        onKeyDown={(event) => {
          const direction = { ArrowRight: 1, ArrowLeft: -1 }[event.key]
          if (!direction) return
          event.preventDefault()
          turn(direction)
        }}
        onTouchStart={swipe.start}
        onTouchEnd={(event) => turn(swipe.end(event))}
      >
        <nav data-slot="year-in-review-progress" aria-label="Chapters">
          <For each={chapters()} keyed={(entry) => entry.id}>
            {(entry, position) => (
              <button
                type="button"
                aria-label={entry().title}
                aria-current={position() === index() ? "step" : undefined}
                data-past={position() <= index() ? "" : undefined}
                onClick={() => show(position())}
              />
            )}
          </For>
        </nav>
        <div data-slot="year-in-review-scene">
          <div data-slot="year-in-review-text" aria-live="polite">
            <Dynamic component={`h${level()}` as "h1" | "h2" | "h3"}>
              <For each={words()} keyed={(word) => word.id}>
                {(word, position) => <span style={{ "--i": position() }}>{word().text} </span>}
              </For>
            </Dynamic>
            <Show when={chapter()?.detail} keyed>
              {(detail) => <p>{detail}</p>}
            </Show>
          </div>
          <div ref={space} data-slot="year-in-review-space" />
          <div
            ref={stage}
            data-slot="year-in-review-stage"
            aria-hidden="true"
            onPointerOver={hold}
            onPointerDown={hold}
            onPointerLeave={(event) => event.pointerType === "mouse" && setHeld(undefined)}
          >
            <Show when={scene()?.card}>
              {(card) => (
                <div
                  data-slot="year-in-review-card"
                  style={{
                    left: `${card().x}px`,
                    top: `${card().y}px`,
                    width: `${card().width}px`,
                    height: `${card().height}px`,
                  }}
                >
                  <b>{props.year}</b>
                  <For each={yearCardLines(pieces(), stats())} keyed={(line) => line}>
                    {(line) => <span>{line()}</span>}
                  </For>
                </div>
              )}
            </Show>
            <Show when={scene()}>
              <For each={scene()?.lines ?? []} keyed={false}>
                {(line) => <i style={{ left: `${line().x}px`, top: `${line().y}px`, width: `${line().width}px` }} />}
              </For>
              <For each={scene()?.labels ?? []} keyed={(label) => label.text}>
                {(label) => (
                  <span
                    data-year-label={label().strong ? "strong" : ""}
                    style={{ left: `${label().x}px`, top: `${label().y}px`, width: `${label().width}px` }}
                  >
                    {label().text}
                  </span>
                )}
              </For>
              <For each={pieces()} keyed={(piece) => piece.item.id}>
                {(piece, position) => (
                  <div
                    data-year-item={piece().item.id}
                    data-tone={piece().tone}
                    data-held={held() === piece().item.id ? "" : undefined}
                    data-focus={chapter()?.layout === "solo" && chapter()?.focus === piece().item.id ? "" : undefined}
                    data-dim={scene()?.places.get(piece().item.id)?.dim ? "" : undefined}
                    style={{
                      "--i": position(),
                      "--length": `${piece().length}px`,
                      "--depth": `${piece().depth}px`,
                      transform: yearPlaceStyle(scene()?.places.get(piece().item.id)),
                    }}
                  >
                    <span>{piece().item.title}</span>
                    <small>{piece().item.by}</small>
                  </div>
                )}
              </For>
            </Show>
          </div>
        </div>
        <footer data-slot="year-in-review-controls">
          <p data-slot="year-in-review-caption" role="status">
            <Show when={caption()} fallback={notice()}>
              {(lines) => (
                <>
                  <span>{lines()[0]}</span>
                  <span>{lines()[1]}</span>
                </>
              )}
            </Show>
          </p>
          <Show when={last() && pieces().length > 0}>
            <Button data-year-numbers="" variant="ghost" onClick={() => numbers.scrollIntoView({ block: "start" })}>
              All the numbers
            </Button>
            <Show when={sharing()}>
              <Button variant="outline" onClick={() => void keep(true)}>
                Share
              </Button>
            </Show>
            <Button variant="outline" onClick={() => void keep(false)}>
              Save image
            </Button>
          </Show>
          <Show when={chapters().length > 1}>
            <Button variant="ghost" disabled={index() === 0} focusableWhenDisabled onClick={() => show(index() - 1)}>
              Back
            </Button>
            <Button onClick={() => show(last() ? 0 : index() + 1)}>{last() ? "Replay" : "Next"}</Button>
          </Show>
        </footer>
      </section>
      <section ref={numbers} data-slot="year-in-review-numbers" aria-label="All the numbers">
        <Dynamic component={`h${level() + 1}` as "h2" | "h3" | "h4"}>All the numbers</Dynamic>
        <ActivityHeatmap
          title={`${props.unit[1][0].toUpperCase()}${props.unit[1].slice(1)} a day`}
          unit={props.unit[1]}
          unitSingular={props.unit[0]}
          data={yearDays(props)}
          periods={yearPeriods(props.year)}
          showIntensityFilter={false}
        />
        <Show when={stats().groups.length > 1}>
          <RankedBreakdown
            title={props.groupsLabel ?? "By group"}
            items={stats().groups}
            formatValue={(value) => stats().amount(value)}
          />
        </Show>
        <table data-slot="year-in-review-table">
          <thead>
            <tr>
              <th scope="col">Title</th>
              <th scope="col">Dates</th>
              <th scope="col">{props.unit[1]}</th>
              <th scope="col">a day</th>
            </tr>
          </thead>
          <tbody>
            <For each={pieces()} keyed={(piece) => piece.item.id}>
              {(piece) => (
                <tr>
                  <th scope="row">
                    {piece().item.title}
                    <span>{piece().item.by}</span>
                  </th>
                  <td>{yearDates(piece().item, props.locale)}</td>
                  <td>{stats().number(piece().item.amount)}</td>
                  <td>{stats().number(piece().pace)}</td>
                </tr>
              )}
            </For>
          </tbody>
        </table>
      </section>
    </div>
  )
}
