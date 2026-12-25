import { downloadBlob } from "./sodium-download-text"

export type YearItem = {
  id: string
  title: string
  by?: string
  amount: number
  start: string
  end: string
  group?: string
}
export type YearLayout = "shelf" | "pile" | "pace" | "months" | "solo" | "card"
export type YearChapter = {
  id: string
  layout: YearLayout
  title: string
  detail?: string
  focus?: string
}
export type YearInReviewProps = {
  year: number
  items: YearItem[]
  noun: [one: string, many: string]
  unit: [one: string, many: string]
  title?: string
  comparison?: string
  groupsLabel?: string
  chapters?: (chapters: YearChapter[]) => YearChapter[]
  days?: { date: string; count: number }[]
  locale?: string
  headingLevel?: 1 | 2 | 3
  onSave?: (image: Blob) => void
}

export type YearPiece = {
  item: YearItem
  length: number
  depth: number
  tone: number
  days: number
  pace: number
  month: number
}
export type YearPlace = { x: number; y: number; scale: number; turn: number; dim: boolean }
export type YearScene = {
  places: Map<string, YearPlace>
  labels: { text: string; x: number; y: number; width: number; strong: boolean }[]
  lines: { y: number; width: number; x: number }[]
  card?: YearArea
}
export type YearArea = { x: number; y: number; width: number; height: number }

const dayMs = 86400000
const time = (date: string) => Date.parse(`${date}T00:00:00Z`)
const isoDay = (value: number) => new Date(value).toISOString().slice(0, 10)
const gap = 2
const spine = 220
const shelfGap = 26
const [cardWidth, cardHeight] = [1080, 1350]

export function yearPieces(items: readonly YearItem[]): YearPiece[] {
  const most = Math.max(...items.map((item) => item.amount), 1)
  return items
    .toSorted((a, b) => a.end.localeCompare(b.end) || a.start.localeCompare(b.start))
    .map((item, index) => {
      const days = Math.max(1, Math.round((time(item.end) - time(item.start)) / dayMs) + 1)
      return {
        item,
        length: spine - ((index * 7) % 5) * 7,
        depth: Math.round(14 + 38 * Math.sqrt(item.amount / most) ** 1.6),
        tone: (index * 3 + (index % 4)) % 5,
        days,
        pace: item.amount / days,
        month: new Date(time(item.end)).getUTCMonth(),
      }
    })
}

const yearDigits = (items: readonly YearItem[]) => (items.every((item) => Number.isInteger(item.amount)) ? 0 : 1)

export function yearStats(props: YearInReviewProps, pieces: readonly YearPiece[]) {
  const digits = yearDigits(props.items)
  const number = new Intl.NumberFormat(props.locale ?? "en-US", { maximumFractionDigits: digits })
  const plural = (count: number, [one, many]: [string, string]) =>
    `${number.format(count)} ${Number(count.toFixed(digits)) === 1 ? one : many}`
  const total = pieces.reduce((sum, piece) => sum + piece.item.amount, 0)
  const months = Array.from({ length: 12 }, (_, month) => {
    const read = pieces.filter((piece) => piece.month === month)
    const date = new Date(Date.UTC(props.year, month, 1))
    const name = (style: "long" | "short") =>
      date.toLocaleDateString(props.locale ?? "en-US", { month: style, timeZone: "UTC" })
    return {
      month,
      name: name("long"),
      short: name("short"),
      count: read.length,
      amount: read.reduce((sum, piece) => sum + piece.item.amount, 0),
    }
  })
  const best = months.reduce((a, b) => (b.count > a.count || (b.count === a.count && b.amount > a.amount) ? b : a))
  const top = (value: (piece: YearPiece) => number): YearPiece | undefined =>
    pieces.reduce<YearPiece | undefined>((a, b) => (!a || value(b) > value(a) ? b : a), undefined)
  const groups = new Map<string, number>()
  for (const { item } of pieces) if (item.group) groups.set(item.group, (groups.get(item.group) ?? 0) + item.amount)
  return {
    total,
    months,
    best,
    longest: top((piece) => piece.item.amount),
    fastest: top((piece) => piece.pace),
    slowest: top((piece) => -piece.pace),
    groups: [...groups].map(([label, value]) => ({ id: label, label, value })),
    count: (value: number) => plural(value, props.noun),
    amount: (value: number) => plural(value, props.unit),
    number: (value: number) => number.format(value),
  }
}
export type YearStats = ReturnType<typeof yearStats>

export function yearChapters(props: YearInReviewProps, pieces: readonly YearPiece[], stats: YearStats): YearChapter[] {
  const { longest, fastest, slowest, best } = stats
  if (!longest || !fastest || !slowest)
    return [
      {
        id: "empty",
        layout: "shelf",
        title: `No ${props.noun[1]} in ${props.year} yet.`,
        detail: "The story starts with the first one you finish.",
      },
    ]
  const quiet = stats.months.filter((month) => !month.count).map((month) => month.name)
  const gap = quiet.length > 2 ? `${quiet.length} of the months` : quiet.join(" or ")
  const day = (days: number) => (days === 1 ? "one day" : `${stats.number(days)} days`)
  const chapters: YearChapter[] = [
    {
      id: "shelf",
      layout: "shelf",
      title: props.title ?? `Your ${props.year} in ${props.noun[1]}`,
      detail: `${stats.count(pieces.length)}, in the order you finished them.`,
    },
    {
      id: "total",
      layout: "pile",
      title: `${stats.amount(stats.total)}.`,
      detail: props.comparison ?? `About ${stats.amount(stats.total / 365)} a day.`,
    },
    {
      id: "pace",
      layout: "pace",
      title: `${fastest.item.title} took ${day(fastest.days)}.`,
      detail: `Quickest to the right, at ${stats.amount(fastest.pace)} a day. ${slowest.item.title} moved at ${stats.number(slowest.pace)}.`,
      focus: fastest.item.id,
    },
    {
      id: "months",
      layout: "months",
      title: `${best.name} was your month.`,
      detail: `${stats.count(best.count)} and ${stats.amount(best.amount)}.${gap ? ` You finished nothing in ${gap}.` : ""}`,
    },
    {
      id: "longest",
      layout: "solo",
      title: `And ${longest.item.title}.`,
      detail: `${stats.amount(longest.item.amount)} over ${day(longest.days)}. The longest of the year.`,
      focus: longest.item.id,
    },
    {
      id: "card",
      layout: "card",
      title: `That was ${props.year}.`,
      detail: "Keep the picture, or read the numbers below.",
    },
  ]
  const told = pieces.length < 3 ? chapters.filter((chapter) => chapter.id !== "pace") : chapters
  return props.chapters ? props.chapters(told) : told
}

const widthOf = (pieces: readonly YearPiece[]) => pieces.reduce((sum, { depth }) => sum + depth + gap, 0)

function shelves(
  pieces: readonly YearPiece[],
  area: YearArea,
  places: Map<string, YearPlace>,
  { most = 4, limit = 1.8, dim = false } = {},
) {
  const total = widthOf(pieces)
  const split = (count: number) => {
    const rows: YearPiece[][] = Array.from({ length: count }, () => [])
    let used = 0
    for (const piece of pieces) {
      rows[Math.min(count - 1, Math.floor(((used + piece.depth / 2) / total) * count))].push(piece)
      used += piece.depth + gap
    }
    const widest = Math.max(...rows.map(widthOf))
    const height = count * spine + (count - 1) * shelfGap
    return { rows, scale: Math.min(limit, area.width / widest, area.height / height) }
  }
  const { rows, scale } = Array.from({ length: most }, (_, index) => split(index + 1)).reduce((a, b) =>
    b.scale > a.scale * 1.15 ? b : a,
  )
  return rows.map((row, index) => {
    const bottom = area.y + area.height - (rows.length - 1 - index) * (spine + shelfGap) * scale
    let x = area.x
    for (const { item, depth, length } of row) {
      places.set(item.id, { x: x + (depth * scale) / 2, y: bottom - (length * scale) / 2, scale, turn: -90, dim })
      x += (depth + gap) * scale
    }
    return { x: area.x, y: bottom, width: area.width }
  })
}

function cardArea({ x, y, width }: YearArea): YearArea {
  const unit = width / cardWidth
  return { x: x + 84 * unit, y: y + 520 * unit, width: 912 * unit, height: 746 * unit }
}

export function yearScene(
  chapter: YearChapter,
  pieces: readonly YearPiece[],
  stats: YearStats,
  area: YearArea,
): YearScene {
  const places = new Map<string, YearPlace>()
  const labels: YearScene["labels"] = []
  const height = widthOf(pieces)
  const { layout, focus } = chapter

  if (layout === "shelf") return { places, labels, lines: shelves(pieces, area, places) }
  if (layout === "card") {
    const width = Math.min(area.width, (area.height * cardWidth) / cardHeight)
    const height = (width * cardHeight) / cardWidth
    const card = { x: area.x + (area.width - width) / 2, y: area.y + (area.height - height) / 2, width, height }
    return { places, labels, card, lines: shelves(pieces, cardArea(card), places, { limit: 4 }) }
  }
  if (layout === "pile") {
    const scale = Math.min(1.5, area.height / height, area.width / spine)
    let y = area.y + area.height
    for (const [index, { item, depth }] of pieces.entries()) {
      const sway = Math.sin(index * 2.4) * 7 * scale
      places.set(item.id, {
        x: area.x + area.width / 2 + sway,
        y: y - (depth * scale) / 2,
        scale,
        turn: Math.sin(index * 5.1) * 0.7,
        dim: false,
      })
      y -= (depth + gap) * scale
    }
  }
  if (layout === "pace") {
    const sorted = pieces.toSorted((a, b) => a.pace - b.pace)
    const scale = Math.min(1.2, area.height / height, (area.width * 0.6) / spine)
    const quickest = Math.max(...pieces.map((piece) => piece.pace))
    let y = area.y + area.height
    for (const { item, depth, length, pace } of sorted) {
      places.set(item.id, {
        x: area.x + (length * scale) / 2 + (area.width - length * scale) * (pace / quickest),
        y: y - (depth * scale) / 2,
        scale,
        turn: 0,
        dim: false,
      })
      y -= (depth + gap) * scale
    }
  }
  if (layout === "months") {
    const columns = area.width > area.height * 1.2 ? 6 : 3
    const cell = area.width / columns
    const label = 28
    const heights = stats.months.map(({ month }) => widthOf(pieces.filter((piece) => piece.month === month)))
    const rows = Array.from({ length: 12 / columns }, (_, index) =>
      Math.max(...heights.slice(index * columns, (index + 1) * columns)),
    )
    const tallest = rows.reduce((sum, height) => sum + height, 0)
    const scale = Math.min(1, (cell * 0.88) / spine, (area.height - rows.length * (label + 8)) / tallest)
    const space = (area.height - tallest * scale) / rows.length - label
    let floor = area.y
    for (const { month, short, count } of stats.months) {
      if (month % columns === 0) floor += space + rows[month / columns] * scale + (month ? label : 0)
      const x = area.x + ((month % columns) + 0.5) * cell
      let y = floor
      labels.push({ text: short, x, y, width: spine * scale, strong: month === stats.best.month && count > 0 })
      for (const { item, depth } of pieces.filter((piece) => piece.month === month)) {
        places.set(item.id, { x, y: y - (depth * scale) / 2, scale, turn: 0, dim: false })
        y -= (depth + gap) * scale
      }
    }
  }
  if (layout === "solo") {
    const strip = Math.min(area.height * 0.32, 130)
    shelves(
      pieces.filter((piece) => piece.item.id !== focus),
      { ...area, y: area.y + area.height - strip, height: strip },
      places,
      { most: 1, limit: 0.8, dim: true },
    )
    const hero = pieces.find((piece) => piece.item.id === focus)
    if (hero)
      places.set(hero.item.id, {
        x: area.x + area.width / 2,
        y: area.y + (area.height - strip) / 2,
        scale: Math.min((area.width * 0.96) / hero.length, 4),
        turn: -5,
        dim: false,
      })
  }
  return { places, labels, lines: [] }
}

export const yearPeriods = (year: number) => [
  { value: String(year), label: String(year), startDate: `${year}-01-01`, endDate: `${year}-12-31` },
]

export function yearDays({ days, items }: Pick<YearInReviewProps, "days" | "items">) {
  if (days) return days
  const step = 10 ** yearDigits(items)
  const counts = new Map<string, number>()
  for (const { amount, start, end } of items) {
    const first = time(start)
    const length = Math.max(1, Math.round((time(end) - first) / dayMs) + 1)
    for (let day = 0; day < length; day++) {
      const upTo = (part: number) => Math.round(((amount * part) / length) * step)
      const share = (upTo(day + 1) - upTo(day)) / step
      const date = isoDay(first + day * dayMs)
      counts.set(date, (counts.get(date) ?? 0) + share)
    }
  }
  return [...counts].map(([date, count]) => ({ date, count: Math.round(count * step) / step }))
}

export function yearDates({ start, end }: YearItem, locale = "en-US") {
  const format = new Intl.DateTimeFormat(locale, { month: "short", day: "numeric", timeZone: "UTC" })
  return start === end ? format.format(time(start)) : format.formatRange(time(start), time(end))
}

export const yearCardLines = (pieces: readonly YearPiece[], stats: YearStats) => [
  `${stats.count(pieces.length)}, ${stats.amount(stats.total)}`,
  stats.longest ? `Longest: ${stats.longest.item.title}` : "",
]

async function drawYearCard(
  stage: HTMLElement,
  props: YearInReviewProps,
  pieces: readonly YearPiece[],
  stats: YearStats,
) {
  const canvas = stage.ownerDocument.createElement("canvas")
  const margin = 84
  canvas.width = cardWidth
  canvas.height = cardHeight
  const pen = canvas.getContext("2d")
  if (!pen) return
  const style = getComputedStyle(stage)
  const color = (name: string) => style.getPropertyValue(name).trim()
  const tones = [0, 1, 2, 3, 4].map((tone) => {
    const sample = stage.querySelector(`[data-tone="${tone}"]`)
    const { backgroundColor, color } = getComputedStyle(sample ?? stage)
    return { fill: backgroundColor, ink: color }
  })
  pen.fillStyle = color("--sd-bg")
  pen.fillRect(0, 0, cardWidth, cardHeight)
  pen.fillStyle = color("--sd-fg")
  pen.textBaseline = "alphabetic"
  pen.font = `600 260px ${style.fontFamily}`
  pen.letterSpacing = "-14px"
  pen.fillText(String(props.year), margin - 16, 280)
  pen.letterSpacing = "-1px"
  pen.font = `500 44px ${style.fontFamily}`
  pen.fillText(yearCardLines(pieces, stats)[0], margin, 370)
  pen.fillStyle = color("--sd-muted-fg")
  pen.font = `400 36px ${style.fontFamily}`
  if (stats.longest) pen.fillText(yearCardLines(pieces, stats)[1], margin, 424)
  const places = new Map<string, YearPlace>()
  pen.fillStyle = color("--sd-fg")
  const area = cardArea({ x: 0, y: 0, width: cardWidth, height: cardHeight })
  for (const { x, y, width } of shelves(pieces, area, places, { limit: 4 })) pen.fillRect(x, y, width, 3)
  for (const { item, length, depth, tone } of pieces) {
    const place = places.get(item.id)!
    pen.save()
    pen.translate(place.x, place.y)
    pen.rotate((place.turn * Math.PI) / 180)
    pen.scale(place.scale, place.scale)
    pen.fillStyle = tones[tone].fill
    pen.beginPath()
    pen.roundRect(-length / 2, -depth / 2, length, depth, 2)
    pen.fill()
    pen.fillStyle = tones[tone].ink
    pen.letterSpacing = "0px"
    pen.font = `500 ${depth < 18 ? 8 : 10}px ${style.fontFamily}`
    pen.textBaseline = "middle"
    pen.fillText(item.title, 16 - length / 2, 0.5, length - 32)
    pen.restore()
  }
  return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"))
}

export async function keepYearCard(
  stage: HTMLElement,
  props: YearInReviewProps,
  pieces: readonly YearPiece[],
  stats: YearStats,
  share: boolean,
) {
  const image = await drawYearCard(stage, props, pieces, stats)
  if (!image) return "The picture could not be made in this browser."
  const name = `${props.year}-${props.noun[1].replaceAll(" ", "-")}.png`
  if (share)
    return navigator.share({ files: [new File([image], name, { type: image.type })] }).then(
      () => "",
      (error: unknown) => (error instanceof DOMException && error.name === "AbortError" ? "" : "Sharing did not work."),
    )
  if (props.onSave) {
    props.onSave(image)
    return ""
  }
  downloadBlob(name, image)
  return `Saved ${name}`
}

export const canShareYearCard = () =>
  !!navigator.canShare?.({ files: [new File([], "year.png", { type: "image/png" })] })

export function yearPlaceStyle(place: YearPlace | undefined) {
  if (!place) return "none"
  const round = (value: number) => Math.round(value * 100) / 100
  return `translate(${round(place.x)}px, ${round(place.y)}px) rotate(${round(place.turn)}deg) scale(${round(place.scale)})`
}

export function yearSpace(space: HTMLElement): YearArea {
  return { x: space.offsetLeft, y: space.offsetTop, width: space.offsetWidth, height: space.offsetHeight }
}

export function yearCaption(piece: YearPiece, stats: YearStats, locale?: string) {
  const { item, pace } = piece
  return [
    item.by ? `${item.title}, ${item.by}` : item.title,
    `${stats.amount(item.amount)}, ${yearDates(item, locale)}, ${stats.number(pace)} a day`,
  ]
}

export function yearSwipe() {
  let from: { x: number; y: number } | undefined
  return {
    start: (event: TouchEvent) => {
      const { clientX: x, clientY: y } = event.touches[0]
      from = event.touches.length === 1 ? { x, y } : undefined
    },
    end: (event: TouchEvent) => {
      if (!from) return 0
      const { clientX, clientY } = event.changedTouches[0]
      const [x, y] = [clientX - from.x, clientY - from.y]
      from = undefined
      return Math.abs(x) > 48 && Math.abs(x) > Math.abs(y) * 1.5 ? -Math.sign(x) : 0
    },
  }
}
