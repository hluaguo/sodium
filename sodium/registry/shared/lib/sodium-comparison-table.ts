export type ComparisonColumn = { id: string; label: string }
export type ComparisonRow = {
  id: string
  label: string
  unit?: string
  values: Readonly<Record<string, string>>
}
export type ComparisonSelection = { row: string; column: string }
export type ComparisonTableProps = {
  title?: string
  columns: readonly ComparisonColumn[]
  rows: readonly ComparisonRow[]
  value?: ComparisonSelection | null
  defaultValue?: ComparisonSelection
  onValueChange?: (selection: ComparisonSelection | null) => void
}

export const comparisonSame = (a: ComparisonSelection | null | undefined, b: ComparisonSelection) =>
  a?.row === b.row && a.column === b.column

export function comparisonValid(props: ComparisonTableProps, selection?: ComparisonSelection | null) {
  return selection &&
    props.rows.some((row) => row.id === selection.row) &&
    props.columns.some((column) => column.id === selection.column)
    ? selection
    : undefined
}

export function comparisonFirst(props: ComparisonTableProps) {
  const row = props.rows[0]
  const column = props.columns[0]
  return row && column ? { row: row.id, column: column.id } : undefined
}

/** Roving focus without changing the native table's semantic row and column structure. */
export function comparisonMove(event: KeyboardEvent, current: HTMLElement) {
  const table = current.closest("table")
  if (!table || event.altKey || event.metaKey || event.ctrlKey) return
  const row = Number(current.dataset.rowIndex)
  const column = Number(current.dataset.columnIndex)
  const cells = [...table.querySelectorAll<HTMLButtonElement>("[data-sd-comparison-cell]")]
  const rowCells = cells.filter((cell) => Number(cell.dataset.rowIndex) === row)
  let target: HTMLButtonElement | undefined
  if (event.key === "Home") target = rowCells[0]
  else if (event.key === "End") target = rowCells.at(-1)
  else {
    let dy = 0
    let dx = 0
    if (event.key === "ArrowUp") dy = -1
    else if (event.key === "ArrowDown") dy = 1
    else if (event.key === "ArrowLeft") dx = -1
    else if (event.key === "ArrowRight") dx = 1
    else return
    target = cells.find(
      (cell) => Number(cell.dataset.rowIndex) === row + dy && Number(cell.dataset.columnIndex) === column + dx,
    )
  }
  event.preventDefault()
  target?.focus()
}

/** Pre-rendered strips glide between row and column positions; no table geometry changes. */
export function measureComparisonFocus(stage: HTMLElement, target: HTMLElement) {
  const table = target.closest("table")
  const row = target.closest("tr")
  const cell = target.closest("td")
  if (!table || !row || !cell) return
  const base = stage.getBoundingClientRect()
  const t = table.getBoundingClientRect()
  const header = table.querySelector("thead tr")?.getBoundingClientRect()
  const r = row.getBoundingClientRect()
  const c = cell.getBoundingClientRect()
  // Viewport rectangles include any enclosing scale (e.g. a mounting catalog
  // demo). Convert those measurements back to this stage's CSS coordinates.
  const sx = base.width / stage.offsetWidth || 1
  const sy = base.height / stage.offsetHeight || 1
  const transform = (x: number, y: number, w: number, h: number) =>
    `translate3d(${(x - base.left) / sx}px, ${(y - base.top) / sy}px, 0) scale(${w / sx}, ${h / sy})`
  return {
    row: transform(getComputedStyle(table).direction === "rtl" ? t.right - 2 * sx : t.left, r.top, 2 * sx, r.height),
    column: transform(c.left, (header?.bottom ?? c.top) - 2 * sy, c.width, 2 * sy),
  }
}
