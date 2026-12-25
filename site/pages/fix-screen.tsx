import { createMemo, createSignal, flush, For, onSettled } from "solid-js"
import { faultStyles, type FaultId } from "../lib/fix-faults"
import { isTyping } from "../lib/keys"
import { prefersReducedMotion } from "../lib/motion"

type Status = "Overdue" | "Due" | "Paid"
type Invoice = { client: string; date: string; amount: number; status: Status }

const filters = ["All invoices", "Overdue", "Due", "Paid"] as const
const fixtures: Invoice[] = [
  { client: "Harbor Street Bakery", date: "Nov 28", amount: 1840, status: "Overdue" },
  { client: "Nightjar Records", date: "Jan 4", amount: 620, status: "Due" },
  { client: "Oakline Joinery", date: "Dec 9", amount: 2375, status: "Paid" },
  { client: "Tidewater Clinic", date: "Dec 2", amount: 960, status: "Overdue" },
  { client: "Marlow & Finch", date: "Jan 12", amount: 3100, status: "Due" },
  { client: "Studio Pavilion", date: "Dec 15", amount: 450, status: "Paid" },
]
const dollars = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 })
const day = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" })
const inThirtyDays = () => day.format(Date.now() + 30 * 24 * 60 * 60 * 1000)

export type FixScreen = { play: (id: FaultId) => void; hovered: () => boolean }

export function InvoiceScreen(props: {
  fixed: boolean
  reduced: boolean
  onUse: (id: FaultId) => void
  onFlip: () => void
  ref: (screen: FixScreen) => void
}) {
  let root!: HTMLElement
  let cursor!: HTMLSpanElement
  let filterButton!: HTMLButtonElement
  let menu!: HTMLDivElement
  let createButton!: HTMLButtonElement
  let densityButton!: HTMLButtonElement
  let form!: HTMLFormElement
  let travel: Animation | undefined
  const [invoices, setInvoices] = createSignal(fixtures)
  const [filter, setFilter] = createSignal<(typeof filters)[number]>("All invoices")
  const [menuOpen, setMenuOpen] = createSignal(false)
  const [dialogOpen, setDialogOpen] = createSignal(false)
  const [compact, setCompact] = createSignal(false)
  const [playing, setPlaying] = createSignal(false)
  const shown = createMemo(() =>
    filter() === "All invoices" ? invoices() : invoices().filter(({ status }) => status === filter()),
  )
  const unpaid = () => shown().reduce((sum, { amount, status }) => sum + (status === "Paid" ? 0 : amount), 0)

  const options = () => [...menu.querySelectorAll("button")]
  const openMenu = () => {
    props.onUse("open")
    setMenuOpen(true)
    flush()
    options()[filters.indexOf(filter())]!.focus({ preventScroll: true })
  }
  const closeMenu = (refocus: boolean) => {
    if (!menuOpen()) return
    props.onUse("close")
    if (refocus) filterButton.focus({ preventScroll: true })
    setMenuOpen(false)
  }
  const openDialog = () => {
    props.onUse("dialog")
    setDialogOpen(true)
    flush()
    form.focus({ preventScroll: true })
  }
  const closeDialog = () => {
    setDialogOpen(false)
    flush()
    createButton.focus({ preventScroll: true })
  }
  const create = (event: SubmitEvent) => {
    event.preventDefault()
    const data = new FormData(form)
    const invoice: Invoice = {
      client: data.get("client") as string,
      amount: Number(data.get("amount")),
      date: inThirtyDays(),
      status: "Due",
    }
    setInvoices((list) => [invoice, ...list])
    setFilter("All invoices")
    form.reset()
    closeDialog()
  }

  const onMenuKeyDown = (event: KeyboardEvent) => {
    const all = options()
    const at = all.indexOf(event.target as HTMLButtonElement)
    const next = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: all.length - 1 }[event.key]
    if (next === undefined) return
    event.preventDefault()
    all.at(next % all.length)!.focus()
  }
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Escape" && (menuOpen() || dialogOpen())) {
      event.preventDefault()
      if (dialogOpen()) closeDialog()
      else closeMenu(true)
    } else if (event.key === "f" && !isTyping(event.target) && !event.metaKey && !event.ctrlKey && !event.altKey) {
      event.preventDefault()
      props.onFlip()
    }
  }

  const stop = () => {
    if (!playing()) return
    travel?.cancel()
    setPlaying(false)
  }
  const glide = (x: number, y: number, duration: number) => {
    const from = cursor.style.translate
    const to = `${x}px ${y}px`
    travel?.cancel()
    cursor.style.translate = to
    travel = cursor.animate([{ translate: from }, { translate: to }], {
      duration: prefersReducedMotion() ? 0 : duration,
      easing: "cubic-bezier(0.32, 0.72, 0, 1)",
    })
    return travel.finished.then(
      () => true,
      () => false,
    )
  }
  const hoverUnderCursor = () => {
    const { left, top } = cursor.getBoundingClientRect()
    createButton.toggleAttribute("data-hover", playing() && createButton.contains(document.elementFromPoint(left, top)))
    if (playing()) requestAnimationFrame(hoverUnderCursor)
  }
  const reset = (menuNow: boolean) => {
    root.dataset.still = ""
    setMenuOpen(menuNow)
    setDialogOpen(false)
    setCompact(false)
    setFilter("All invoices")
    flush()
    root.getBoundingClientRect()
    delete root.dataset.still
  }
  const play = async (id: FaultId) => {
    reset(id === "close")
    const target = { open: filterButton, close: options()[1]!, rows: densityButton }[id as string] ?? createButton
    const frame = root.getBoundingClientRect()
    const box = target.getBoundingClientRect()
    const x = box.left - frame.left + box.width * 0.6
    const y = box.top - frame.top + (id === "hover" ? box.height - 4 : box.height * 0.6)
    if (!playing()) {
      setPlaying(true)
      flush()
      requestAnimationFrame(hoverUnderCursor)
    }
    if (!(await glide(x, y, 450))) return
    if (id === "hover" && !(await glide(x - box.width * 0.3, y, 1600))) return
    if (id === "open") setMenuOpen(true)
    if (id === "dialog" || id === "reduced") setDialogOpen(true)
    if (id === "rows") setCompact(true)
    if (id === "close") {
      setFilter("Overdue")
      setMenuOpen(false)
    }
    setPlaying(false)
  }

  onSettled(() => {
    cursor.style.translate = `${root.clientWidth / 2}px ${root.clientHeight * 0.75}px`
    props.ref({ play: (id) => void play(id), hovered: () => root.matches(":hover") })
    return stop
  })

  return (
    <section
      class="invoices"
      aria-label="Invoices, a demo app"
      data-sodium-block
      data-version={props.fixed ? "after" : "before"}
      data-reduced={props.reduced ? "" : undefined}
      data-compact={compact() ? "" : undefined}
      ref={root}
      onKeyDown={onKeyDown}
      onPointerDown={stop}
      onPointerMove={stop}
    >
      <style>{faultStyles}</style>
      <div class="invoices-body" inert={dialogOpen()}>
        <header class="invoices-head">
          <h2>Invoices</h2>
          <button
            type="button"
            class="new-invoice"
            ref={createButton}
            onPointerEnter={(event) => {
              if (event.pointerType === "mouse") props.onUse("hover")
            }}
            onClick={openDialog}
          >
            <svg
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              stroke-width="1.5"
              stroke-linecap="round"
              aria-hidden="true"
            >
              <path d="M8 3v10M3 8h10" />
            </svg>
            New invoice
          </button>
        </header>
        <div class="invoices-tools">
          <div
            class="invoices-filter"
            onFocusOut={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget as Node | null)) closeMenu(false)
            }}
          >
            <button
              type="button"
              ref={filterButton}
              aria-haspopup="menu"
              aria-expanded={menuOpen() ? "true" : "false"}
              aria-controls="invoice-filter"
              aria-label={"Filter: " + filter()}
              onClick={() => (menuOpen() ? closeMenu(true) : openMenu())}
            >
              {filter()}
              <svg
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                stroke-width="1.5"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path d="m4.5 6.5 3.5 3.5 3.5-3.5" />
              </svg>
            </button>
            <div
              class="menu"
              id="invoice-filter"
              role="menu"
              tabindex={-1}
              aria-label="Filter invoices"
              data-open={menuOpen() ? "" : undefined}
              inert={!menuOpen()}
              ref={menu}
              onKeyDown={onMenuKeyDown}
            >
              <For each={filters}>
                {(name) => (
                  <button
                    type="button"
                    role="menuitemradio"
                    tabindex={-1}
                    aria-checked={filter() === name ? "true" : "false"}
                    onClick={() => {
                      setFilter(name)
                      closeMenu(true)
                    }}
                  >
                    {name}
                  </button>
                )}
              </For>
            </div>
          </div>
          <button
            type="button"
            ref={densityButton}
            aria-pressed={compact() ? "true" : "false"}
            onClick={() => {
              props.onUse("rows")
              setCompact(!compact())
            }}
          >
            Compact
          </button>
        </div>
        <ul class="invoices-list" aria-label="Invoices">
          <For each={shown()}>
            {(invoice) => (
              <li class="invoice">
                <span class="invoice-client">{invoice.client}</span>
                <span class="invoice-date">{invoice.date}</span>
                <span class="invoice-status" data-status={invoice.status}>
                  {invoice.status}
                </span>
                <span class="invoice-amount">{dollars.format(invoice.amount)}</span>
              </li>
            )}
          </For>
        </ul>
        <p class="invoices-total">
          Unpaid <strong>{dollars.format(unpaid())}</strong>
        </p>
      </div>
      <div class="scrim" data-open={dialogOpen() ? "" : undefined} aria-hidden="true" onClick={closeDialog} />
      <form
        class="dialog"
        role="dialog"
        aria-labelledby="new-invoice-title"
        tabindex={-1}
        data-open={dialogOpen() ? "" : undefined}
        inert={!dialogOpen()}
        ref={form}
        onSubmit={create}
      >
        <h2 id="new-invoice-title">New invoice</h2>
        <label>
          Client
          <input name="client" autocomplete="off" required />
        </label>
        <label>
          Amount in dollars
          <input name="amount" type="number" min="1" inputmode="numeric" autocomplete="off" required />
        </label>
        <div class="dialog-actions">
          <button type="button" onClick={closeDialog}>
            Cancel
          </button>
          <button type="submit">Create</button>
        </div>
      </form>
      <span class="fix-cursor" data-playing={playing() ? "" : undefined} aria-hidden="true" ref={cursor}>
        <svg viewBox="0 0 20 20">
          <path d="M3.5 2.25 16.5 9.1l-6.05 1.35L7.4 16.5Z" />
        </svg>
      </span>
    </section>
  )
}
