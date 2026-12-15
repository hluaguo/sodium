import assert from "node:assert/strict"
import { test } from "node:test"
import type { IndexItem, Recipe } from "../../src/registry/client.ts"
import { searchRecipes, searchRegistry } from "../../src/registry/discovery.ts"

const page = { limit: 40, offset: 0 }

function item(name: string, meta: IndexItem["meta"] = {}): IndexItem {
  return { name, type: "registry:ui", meta: { requires: [], layer: "component", ...meta } }
}

function names(query: string, ...items: IndexItem[]) {
  return searchRegistry(items, { ...page, query }).items.map((entry) => entry.name)
}

test("normalize inflections in names, keywords and prose while keeping short words intact", () => {
  for (const [query, word] of [
    ["notifications", "notification"],
    ["uploading", "upload"],
    ["uploaded", "upload"],
    ["copied", "copy"],
    ["charts", "chart"],
    ["activities", "activity"],
    ["switches", "switch"],
    ["dragging", "drag"],
    ["modals", "modal"],
  ]) {
    assert.deepEqual(names(query, { ...item("example"), description: word }), ["example"], query)
    assert.deepEqual(names(word, item("example", { keywords: [query] })), ["example"], query)
  }
  assert.deepEqual(names("ui", item("ui"), item("build")), ["ui"])
  assert.deepEqual(names("a", item("avatar"), item("button")), ["avatar"])
  assert.deepEqual(names("in", item("sign-in"), item("inline")), ["inline", "sign-in"])
  assert.deepEqual(names("ai", item("mail"), item("trail")), [])
})

test("expand UI synonyms in both directions and match multiword names as units", () => {
  for (const [alias, name] of [
    ["modal", "dialog"],
    ["popup", "popover"],
    ["snackbar", "toast"],
    ["banner", "notification"],
    ["alert", "toast"],
    ["spinner", "thinking-indicator"],
    ["loader", "progress"],
    ["loading", "stateful-button"],
    ["dropdown", "combobox"],
    ["dropdown", "select"],
    ["chat", "agent"],
    ["copilot", "message"],
    ["llm", "prompt"],
    ["kbd", "command"],
    ["hotkey", "shortcut"],
    ["darkmode", "color-scheme"],
    ["lightmode", "theme"],
    ["kanban", "board"],
    ["kanban", "pipeline"],
    ["datetime", "date"],
    ["datepicker", "calendar"],
    ["excel", "csv"],
    ["tsv", "spreadsheet"],
  ]) {
    assert.deepEqual(names(alias, item(name)), [name], alias)
    assert.deepEqual(names(name, item(alias)), [alias], name)
  }
  assert.deepEqual(names("spinner", item("button"), item("stateful-button")), ["stateful-button"])
  assert.deepEqual(names("ai chat", item("chart"), item("conversation")), ["conversation"])
  assert.deepEqual(names("modal", item("model"), item("dialog")), ["dialog"])
})

test("rank literal names and prefixes first and retain matching variants", () => {
  const button = item("button", { variants: [{ name: "with-icon", title: "With Icon" }] })
  const matches = searchRegistry([item("copy-button"), button], { ...page, query: "a button with an icon" })
  assert.equal(matches.total, 1)
  assert.equal(matches.matchMode, undefined)
  assert.deepEqual(matches.items[0].variants, ["button/with-icon"])
  assert.deepEqual(names("dialog", item("alert-dialog"), item("dialog-panel"), item("modal"), item("dialog")), [
    "dialog",
    "dialog-panel",
    "alert-dialog",
    "modal",
  ])
  assert.deepEqual(names("copyButton", item("copy-control"), item("copy-button")), ["copy-button"])
})

test("correct transposed letters and one or two edits in identity and keyword tokens only", () => {
  assert.equal(names("dilaog", item("alert-dialog"), item("dialog"))[0], "dialog")
  assert.deepEqual(names("tba", item("tab")), ["tab"])
  assert.equal(names("calender", { ...item("icalendar"), title: "iCalendar" }, item("calendar"))[0], "calendar")
  assert.deepEqual(names("calnddar", item("calendar")), ["calendar"])
  assert.deepEqual(names("reciept", item("bill", { keywords: ["invoice receipt"] })), ["bill"])
  assert.deepEqual(names("calender", { ...item("date"), description: "calendar" }), [])
  const none = searchRegistry([item("dialog")], { ...page, query: "dilg" })
  assert.equal(none.total, 0)
  assert.deepEqual(none.didYouMean, ["dialog"])
  assert.equal(none.matchMode, undefined)
})

test("partial fallback rewards coverage and field weight only after all-word matches run out", () => {
  const items = [
    item("animated-number"),
    item("clipboard"),
    item("copy-control", { keywords: ["clipboard", "copy button"] }),
    { ...item("copy-button"), description: "Copy text to the clipboard" },
    item("unrelated"),
  ]
  const query = "animated copy clipboard button"
  const partial = searchRegistry(items, { query, limit: 2, offset: 0 })
  assert.equal(partial.matchMode, "partial")
  assert.equal(partial.total, 4)
  assert.deepEqual(
    partial.items.map((entry) => entry.name),
    ["copy-button", "copy-control"],
  )
  assert.equal(partial.nextOffset, 2)
  const last = searchRegistry(items, { query, limit: 2, offset: 2 })
  assert.equal(last.matchMode, "partial")
  assert.equal(last.nextOffset, null)
  const strict = searchRegistry(items, { ...page, query: "a UI element for the clipboard and copy button" })
  assert.equal(strict.matchMode, undefined)
  assert.equal(strict.total, 2)
  assert.equal(strict.items[0].name, "copy-button")
})

test("dependency and layer constraints apply before fallback and pagination", () => {
  const items = [
    { ...item("theme"), type: "registry:style" },
    item("dialog"),
    item("checkout", { layer: "block", requires: ["theme", "dialog"] }),
    item("checkout-page", { layer: "template", requires: ["checkout"] }),
    item("checkout-wizard", { layer: "template" }),
  ]
  const query = "checkout wizard"
  const indirect = searchRegistry(items, { ...page, query, uses: "dialog", layer: "template" })
  assert.equal(indirect.matchMode, "partial")
  assert.deepEqual(
    indirect.items.map((entry) => entry.name),
    ["checkout-page"],
  )
  const direct = searchRegistry(items, { ...page, query, uses: "dialog", direct: true })
  assert.deepEqual(
    direct.items.map((entry) => entry.name),
    ["checkout"],
  )
  const parts = searchRegistry(items, { ...page, parts_of: "checkout" })
  assert.deepEqual(
    parts.items.map((entry) => entry.name),
    ["dialog"],
  )
  assert.deepEqual(
    searchRegistry(items, { ...page, limit: 2 }).items.map((entry) => entry.name),
    ["theme", "dialog"],
  )
})

function recipe(slug: string, parts: string[]): Recipe {
  return {
    slug,
    title: slug,
    parts,
    example: parts[0],
    group: "Data",
    summary: "",
    keywords: [],
    page: "",
    docs: "",
    tryIt: "",
    steps: [],
  }
}

test("recipes share inflection, alias, typo and fallback behavior and still filter by part", () => {
  const recipes = [
    recipe("export-table-csv", ["table", "csv"]),
    recipe("booking-calendar", ["calendar"]),
    recipe("preview-files", ["file-input"]),
    recipe("undo-archive", ["toast"]),
  ]
  for (const [query, slug] of [
    ["recipes for exporting a table to Excel", "export-table-csv"],
    ["calender", "booking-calendar"],
    ["snackbars", "undo-archive"],
    ["a recipe with file previews", "preview-files"],
  ]) {
    const result = searchRecipes(recipes, { ...page, query })
    assert.equal(result.recipes[0].slug, slug, query)
    assert.equal(result.matchMode, undefined)
  }
  const filtered = searchRecipes(recipes, { ...page, query: "toast calendar", uses: "toast" })
  assert.equal(filtered.matchMode, "partial")
  assert.deepEqual(
    filtered.recipes.map((entry) => entry.slug),
    ["undo-archive"],
  )
  const first = searchRecipes(recipes, { query: "recipes", limit: 1, offset: 0 })
  assert.equal(first.total, 4)
  assert.equal(first.nextOffset, 1)
})
