"use client"
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent } from "react"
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
  type YearChapter,
  type YearInReviewProps,
} from "@/lib/sodium-year-in-review"
import { ActivityHeatmap } from "./activity-heatmap"
import { Button } from "./button"
import { RankedBreakdown } from "./ranked-breakdown"
import "./year-in-review.css"

export type { YearChapter, YearInReviewProps, YearItem, YearLayout } from "@/lib/sodium-year-in-review"

export function YearInReview(props: YearInReviewProps) {
  const pieces = useMemo(() => yearPieces(props.items), [props.items])
  const stats = yearStats(props, pieces)
  const chapters = yearChapters(props, pieces, stats)
  const [index, setIndex] = useState(0)
  const [area, setArea] = useState<YearArea>()
  const [held, setHeld] = useState<string>()
  const [notice, setNotice] = useState("")
  const [sharing, setSharing] = useState(false)
  const chapter = chapters[Math.min(index, chapters.length - 1)] as YearChapter | undefined
  const last = index >= chapters.length - 1
  const scene = chapter && area ? yearScene(chapter, pieces, stats, area) : undefined
  const heldPiece = pieces.find((entry) => entry.item.id === held)
  const caption = heldPiece ? yearCaption(heldPiece, stats, props.locale) : undefined
  const words = (chapter?.title ?? "").split(" ").map((text, at) => ({ id: `${chapter?.id}-${at}-${text}`, text }))
  const days = useMemo(() => yearDays({ days: props.days, items: props.items }), [props.days, props.items])
  const periods = useMemo(() => yearPeriods(props.year), [props.year])
  const level = props.headingLevel ?? 1
  const Heading = `h${level}` as "h1" | "h2" | "h3"
  const Subheading = `h${level + 1}` as "h2" | "h3" | "h4"
  const stage = useRef<HTMLDivElement>(null)
  const space = useRef<HTMLDivElement>(null)
  const numbers = useRef<HTMLElement>(null)

  useLayoutEffect(() => setArea(yearSpace(space.current!)), [chapter?.id])
  useEffect(() => {
    setSharing(canShareYearCard())
    const observer = new ResizeObserver(() => setArea(yearSpace(space.current!)))
    observer.observe(space.current!)
    observer.observe(stage.current!)
    return () => observer.disconnect()
  }, [])

  const show = (next: number) => {
    setHeld(undefined)
    setNotice("")
    setIndex(Math.max(0, Math.min(chapters.length - 1, next)))
  }
  const turn = (direction: number) => direction && show(index + direction)
  const [swipe] = useState(yearSwipe)
  const keep = async (share: boolean) => setNotice(await keepYearCard(stage.current!, props, pieces, stats, share))
  const hold = (event: PointerEvent) =>
    setHeld((event.target as Element).closest<HTMLElement>("[data-year-item]")?.dataset.yearItem)

  return (
    <div data-slot="year-in-review">
      <section
        data-slot="year-in-review-story"
        data-layout={chapter?.layout}
        aria-label={`${props.year} in review`}
        onKeyDown={(event) => {
          const direction = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0
          if (!direction) return
          event.preventDefault()
          turn(direction)
        }}
        onTouchStart={(event) => swipe.start(event.nativeEvent)}
        onTouchEnd={(event) => turn(swipe.end(event.nativeEvent))}
      >
        <nav data-slot="year-in-review-progress" aria-label="Chapters">
          {chapters.map((entry, position) => (
            <button
              key={entry.id}
              type="button"
              aria-label={entry.title}
              aria-current={position === index ? "step" : undefined}
              data-past={position <= index ? "" : undefined}
              onClick={() => show(position)}
            />
          ))}
        </nav>
        <div data-slot="year-in-review-scene">
          <div data-slot="year-in-review-text" aria-live="polite">
            <Heading>
              {words.map((word, position) => (
                <span key={word.id} style={{ "--i": position } as CSSProperties}>
                  {word.text}{" "}
                </span>
              ))}
            </Heading>
            {chapter?.detail && <p key={chapter.detail}>{chapter.detail}</p>}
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
            {scene?.card && (
              <div
                data-slot="year-in-review-card"
                style={{
                  left: scene.card.x,
                  top: scene.card.y,
                  width: scene.card.width,
                  height: scene.card.height,
                }}
              >
                <b>{props.year}</b>
                {yearCardLines(pieces, stats).map((line) => (
                  <span key={line}>{line}</span>
                ))}
              </div>
            )}
            {scene?.lines.map((line, position) => (
              <i key={position} style={{ left: line.x, top: line.y, width: line.width }} />
            ))}
            {scene?.labels.map((label) => (
              <span
                key={label.text}
                data-year-label={label.strong ? "strong" : ""}
                style={{ left: label.x, top: label.y, width: label.width }}
              >
                {label.text}
              </span>
            ))}
            {scene &&
              pieces.map(({ item, tone, length, depth }, position) => (
                <div
                  key={item.id}
                  data-year-item={item.id}
                  data-tone={tone}
                  data-held={held === item.id ? "" : undefined}
                  data-focus={chapter?.layout === "solo" && chapter.focus === item.id ? "" : undefined}
                  data-dim={scene.places.get(item.id)?.dim ? "" : undefined}
                  style={
                    {
                      "--i": position,
                      "--length": `${length}px`,
                      "--depth": `${depth}px`,
                      transform: yearPlaceStyle(scene.places.get(item.id)),
                    } as CSSProperties
                  }
                >
                  <span>{item.title}</span>
                  <small>{item.by}</small>
                </div>
              ))}
          </div>
        </div>
        <footer data-slot="year-in-review-controls">
          <p data-slot="year-in-review-caption" role="status">
            {caption ? (
              <>
                <span>{caption[0]}</span>
                <span>{caption[1]}</span>
              </>
            ) : (
              notice
            )}
          </p>
          {last && pieces.length > 0 && (
            <>
              <Button
                data-year-numbers=""
                variant="ghost"
                onClick={() => numbers.current?.scrollIntoView({ block: "start" })}
              >
                All the numbers
              </Button>
              {sharing && (
                <Button variant="outline" onClick={() => void keep(true)}>
                  Share
                </Button>
              )}
              <Button variant="outline" onClick={() => void keep(false)}>
                Save image
              </Button>
            </>
          )}
          {chapters.length > 1 && (
            <>
              <Button variant="ghost" disabled={index === 0} focusableWhenDisabled onClick={() => show(index - 1)}>
                Back
              </Button>
              <Button onClick={() => show(last ? 0 : index + 1)}>{last ? "Replay" : "Next"}</Button>
            </>
          )}
        </footer>
      </section>
      <section ref={numbers} data-slot="year-in-review-numbers" aria-label="All the numbers">
        <Subheading>All the numbers</Subheading>
        <ActivityHeatmap
          title={`${props.unit[1][0].toUpperCase()}${props.unit[1].slice(1)} a day`}
          unit={props.unit[1]}
          unitSingular={props.unit[0]}
          data={days}
          periods={periods}
          showIntensityFilter={false}
        />
        {stats.groups.length > 1 && (
          <RankedBreakdown title={props.groupsLabel ?? "By group"} items={stats.groups} formatValue={stats.amount} />
        )}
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
            {pieces.map(({ item, pace }) => (
              <tr key={item.id}>
                <th scope="row">
                  {item.title}
                  <span>{item.by}</span>
                </th>
                <td>{yearDates(item, props.locale)}</td>
                <td>{stats.number(item.amount)}</td>
                <td>{stats.number(pace)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  )
}
