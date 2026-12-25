import assert from "node:assert/strict"
import { test } from "node:test"
import {
  yearChapters,
  yearDates,
  yearDays,
  yearPieces,
  yearScene,
  yearStats,
  type YearInReviewProps,
  type YearItem,
} from "../registry/shared/lib/sodium-year-in-review.ts"

const book = (id: string, amount: number, start: string, end: string, group = "Novels"): YearItem => ({
  id,
  title: id,
  amount,
  start,
  end,
  group,
})
const items = [
  book("Long", 900, "2026-02-01", "2026-03-10"),
  book("Quick", 120, "2026-07-18", "2026-07-18", "Short"),
  book("Slow", 100, "2026-04-01", "2026-04-30"),
  book("Other", 301, "2026-07-01", "2026-07-07"),
]
const props = (over: Partial<YearInReviewProps> = {}): YearInReviewProps => ({
  year: 2026,
  items,
  noun: ["book", "books"],
  unit: ["page", "pages"],
  ...over,
})
const story = (input: YearInReviewProps) => {
  const pieces = yearPieces(input.items)
  const stats = yearStats(input, pieces)
  return { pieces, stats, chapters: yearChapters(input, pieces, stats) }
}

test("the figures and sentences come from the items", () => {
  const { pieces, stats, chapters } = story(props())
  assert.deepEqual(
    pieces.map((piece) => piece.item.id),
    ["Long", "Slow", "Other", "Quick"],
  )
  assert.equal(stats.total, 1421)
  const said = Object.fromEntries(chapters.map((chapter) => [chapter.id, `${chapter.title} ${chapter.detail}`]))
  assert.match(said.total, /^1,421 pages\. About 4 pages a day\./)
  assert.match(said.pace, /^Quick took one day\. .*120 pages a day\. Slow moved at 3\.$/)
  assert.match(said.months, /^July was your month\. 2 books and 421 pages\. You finished nothing in 9 of the months\.$/)
  assert.match(said.longest, /^And Long\. 900 pages over 38 days\./)
  assert.deepEqual(
    stats.groups.map(({ label, value }) => [label, value]),
    [
      ["Novels", 1301],
      ["Short", 120],
    ],
  )
})

test("every chapter keeps every item inside the space it is given", () => {
  for (const count of [1, 4, 24, 120]) {
    const many = Array.from({ length: count }, (_, index) => {
      const day = `2026-${String((index % 12) + 1).padStart(2, "0")}-15`
      return book(String(index), 100 + ((index * 137) % 800), day, day)
    })
    const { pieces, stats, chapters } = story(props({ items: many }))
    for (const area of [
      { x: 16, y: 150, width: 328, height: 420 },
      { x: 40, y: 200, width: 1200, height: 460 },
    ])
      for (const chapter of chapters) {
        const { places } = yearScene(chapter, pieces, stats, area)
        assert.equal(places.size, count, chapter.id)
        for (const { item, length, depth } of pieces) {
          const { x, y, scale, turn } = places.get(item.id)!
          const [across, along] = turn === -90 ? [depth, length] : [length, depth]
          const name = `${chapter.id} ${count} ${item.id}`
          const slack = 14
          assert.ok(x - (across * scale) / 2 >= area.x - slack, `${name} left`)
          assert.ok(x + (across * scale) / 2 <= area.x + area.width + slack, `${name} right`)
          assert.ok(y - (along * scale) / 2 >= area.y - slack, `${name} top`)
          assert.ok(y + (along * scale) / 2 <= area.y + area.height + slack, `${name} bottom`)
        }
      }
  }
})

test("spreading amounts over days loses nothing", () => {
  const sum = (days: { count: number }[]) => days.reduce((total, day) => total + day.count, 0)
  assert.equal(sum(yearDays({ items })), 1421)
  const runs = [book("Marathon", 26.2, "2026-04-20", "2026-04-22"), book("Easy", 3.5, "2026-04-22", "2026-04-22")]
  assert.ok(Math.abs(sum(yearDays({ items: runs })) - 29.7) < 1e-9)
  assert.equal(yearDays({ items: runs }).length, 3)
  const days = [{ date: "2026-01-01", count: 5 }]
  assert.equal(yearDays({ items, days }), days)
})

test("fractions, short years, empty years and rewritten chapters read well", () => {
  const runs = props({
    items: [book("Marathon", 26.2, "2026-04-20", "2026-04-20")],
    noun: ["run", "runs"],
    unit: ["mile", "miles"],
  })
  const one = story(runs)
  assert.equal(one.chapters.find((chapter) => chapter.id === "total")?.title, "26.2 miles.")
  assert.ok(!one.chapters.some((chapter) => chapter.id === "pace"))
  assert.equal(one.stats.count(1), "1 run")
  const none = story(props({ items: [] }))
  assert.deepEqual(
    none.chapters.map((chapter) => chapter.title),
    ["No books in 2026 yet."],
  )
  assert.equal(yearScene(none.chapters[0], [], none.stats, { x: 0, y: 0, width: 300, height: 300 }).places.size, 0)
  const cut = story(props({ chapters: (all) => all.filter((chapter) => chapter.layout !== "pile") }))
  assert.equal(cut.chapters.length, 5)
  assert.equal(yearDates(items[0]).replaceAll(/\s/g, " "), "Feb 1 – Mar 10")
  assert.equal(yearDates(items[1]), "Jul 18")
})
