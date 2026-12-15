import { Dynamic } from "@solidjs/web"
import { createMemo, createSignal, For } from "solid-js"
import {
  adjacentFleetColumns,
  filterFleetTasks,
  fleetActions,
  fleetColumnOrder,
  fleetColumns,
  fleetLabels,
  fleetSummary,
  formatFleetElapsed,
  formatTokens,
  groupFleetTasks,
  moveFleetTask,
  updateFleet,
  type FleetBoardProps,
  type FleetEnvironmentFilter,
  type FleetTask,
  type FleetTaskColumn,
} from "@/lib/sodium-fleet-board"
import { Button } from "./button"
import { Input, InputClear, InputGroup } from "./input"
import { SegmentedControl, SegmentedControlItem } from "./segmented-control"
import { StatusGlyph } from "./status-glyph"
import "./fleet-board.css"

export type { FleetBoardProps, FleetEnvironmentFilter, FleetTask, FleetTaskColumn }

function TaskCard(props: {
  task: FleetTask
  label: string
  active: boolean
  embedded?: boolean
  movable: boolean
  approvable: boolean
  move: (column: FleetTaskColumn) => void
  open: () => void
  drag: (task: FleetTask | null) => void
}) {
  const task = () => props.task
  const action = () => fleetActions[task().column]
  const approval = () => (task().column === "review" ? task().pendingApproval : undefined)
  const expanded = () => !props.embedded && props.active
  return (
    <li
      data-slot="fleet-board-card"
      data-id={task().id}
      data-active={props.active ? "" : undefined}
      draggable={props.movable ? "true" : undefined}
      onDragStart={(event) => {
        if (!event.dataTransfer || !props.movable) return
        event.dataTransfer.effectAllowed = "move"
        event.dataTransfer.setData("application/x-sodium-task", task().id)
        props.drag(task())
      }}
      onDragEnd={() => props.drag(null)}
    >
      <strong title={task().title}>{task().title}</strong>
      <div data-slot="fleet-board-agent">
        <span>
          {task().provider} · {task().model}
        </span>
        <span title="Elapsed">{formatFleetElapsed(task().elapsed)}</span>
      </div>
      <div data-slot="fleet-board-branch" title={task().environment + " · " + task().worktree}>
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <circle cx="4" cy="12" r="2" />
          <circle cx="12" cy="4" r="2" />
          <path d="M4 2v8m8-4c0 4-6 1-7 5" />
        </svg>
        <code>{task().branch}</code>
      </div>
      <p data-slot="fleet-board-note" title={approval() || task().summary}>
        {approval() || task().summary}
      </p>
      {expanded() && (
        <div data-slot="fleet-board-thread">
          {approval() && <p>{task().summary}</p>}
          <code>{task().worktree}</code>
        </div>
      )}
      <dl data-slot="fleet-board-metrics">
        <div>
          <dt>Changes</dt>
          <dd data-slot="fleet-board-diff" data-changed={task().additions || task().deletions ? "" : undefined}>
            <span>+{task().additions}</span>
            <span>−{task().deletions}</span>
          </dd>
        </div>
        <div title="Checks passed">
          <dt>Checks passed</dt>
          <dd>
            {task().checksPassed}/{task().checksTotal}
          </dd>
        </div>
        <div title={task().tokens + " tokens"}>
          <dt>Tokens</dt>
          <dd>{formatTokens(task().tokens)}</dd>
        </div>
      </dl>
      <div data-slot="fleet-board-actions">
        {(props.movable || (task().column === "review" && props.approvable)) && (
          <Button
            size="sm"
            variant="secondary"
            data-fleet-action=""
            aria-label={action().label + " " + props.label}
            data-agent-confirm={approval()}
            onClick={() => props.move(action().target)}
          >
            {action().label}
          </Button>
        )}
        <Button
          size="sm"
          variant="ghost"
          data-fleet-open=""
          aria-label={"Open thread for " + props.label}
          aria-expanded={props.embedded ? undefined : expanded() ? "true" : "false"}
          onClick={() => props.open()}
        >
          Open
        </Button>
        {props.movable && (
          <div data-slot="fleet-board-moves">
            <For each={adjacentFleetColumns(task().column)}>
              {(target) => (
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label={`Move "${props.label}" to ${fleetColumns[target].label}`}
                  title={"Move to " + fleetColumns[target].label}
                  data-agent-confirm={target === "done" ? approval() : undefined}
                  onClick={() => props.move(target)}
                >
                  <svg viewBox="0 0 16 16" aria-hidden="true">
                    <path d={action().target === target ? "M2 8h12m-5-5 5 5-5 5" : "M14 8H2m5-5L2 8l5 5"} />
                  </svg>
                </Button>
              )}
            </For>
          </div>
        )}
      </div>
    </li>
  )
}

export function FleetBoard(props: FleetBoardProps) {
  let root!: HTMLElement
  const [localActive, setActive] = createSignal<string | null>(null)
  const [query, setQuery] = createSignal("")
  const [environment, setEnvironment] = createSignal<FleetEnvironmentFilter>("all")
  const [draft, setDraft] = createSignal<string | null>(null)
  const [dragged, setDragged] = createSignal<FleetTask | null>(null)
  const [over, setOver] = createSignal<FleetTaskColumn | null>(null)
  const active = () => (props.activeTaskId === undefined ? localActive() : props.activeTaskId)
  const totals = createMemo(() => fleetSummary(props.tasks))
  const labels = createMemo(() => fleetLabels(props.tasks))
  const visible = createMemo(() => filterFleetTasks(props.tasks, { query: query(), environment: environment() }))
  const groups = createMemo(() => groupFleetTasks(visible()))

  function reset() {
    setQuery("")
    setEnvironment("all")
  }

  function closeComposer(create = false) {
    const title = draft()?.trim()
    if (create && !title) return
    updateFleet(
      root,
      () => {
        if (create && title) {
          reset()
          props.onCreateTask?.(title)
        }
        setDraft(null)
      },
      "[data-fleet-new]",
    )
  }

  function open(id: string) {
    updateFleet(root, () => {
      if (props.activeTaskId === undefined) setActive(active() === id ? null : id)
      props.onOpenTask?.(id)
    })
  }

  function drag(task: FleetTask | null) {
    setDragged(task)
    setOver(null)
  }

  return (
    <section
      ref={root}
      data-slot="fleet-board"
      data-sodium-block=""
      data-compact={props.compact ? "" : undefined}
      data-embedded={props.embedded ? "" : undefined}
      aria-label="Agent tasks"
    >
      <header data-slot="fleet-board-header">
        {!props.embedded && (
          <Dynamic component={`h${props.headingLevel ?? 2}` as const} data-slot="fleet-board-title">
            Agent tasks
          </Dynamic>
        )}
        {draft() === null ? (
          <>
            <dl data-slot="fleet-board-summary" aria-label="All tasks" aria-live="polite">
              <For each={fleetColumnOrder}>
                {(column) => (
                  <div>
                    <dt>{fleetColumns[column].label}</dt>
                    <dd>{totals()[column]}</dd>
                  </div>
                )}
              </For>
              <div>
                <dt>Tokens</dt>
                <dd title={String(totals().totalTokens)}>{formatTokens(totals().totalTokens)}</dd>
              </div>
            </dl>
            {props.onCreateTask && (
              <Button data-fleet-new="" onClick={() => updateFleet(root, () => setDraft(""), "[data-fleet-title]")}>
                <svg viewBox="0 0 16 16" aria-hidden="true">
                  <path d="M2 8h12M8 2v12" />
                </svg>
                New task
              </Button>
            )}
          </>
        ) : (
          <form
            data-slot="fleet-board-composer"
            onSubmit={(event) => {
              event.preventDefault()
              closeComposer(true)
            }}
            onKeyDown={(event) => {
              if (event.key === "Escape") closeComposer()
            }}
          >
            <Input
              data-fleet-title=""
              aria-label="Task title"
              placeholder="Task title"
              value={draft() ?? ""}
              onValueChange={setDraft}
            />
            <Button type="button" variant="ghost" onClick={() => closeComposer()}>
              Cancel
            </Button>
            <Button type="submit" disabled={!draft()?.trim()}>
              Create task
            </Button>
          </form>
        )}
      </header>
      <div data-slot="fleet-board-filters">
        <InputGroup>
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <circle cx="6.75" cy="6.75" r="4.75" />
            <path d="m10.25 10.25 3.5 3.5" />
          </svg>
          <Input
            aria-label="Search tasks"
            placeholder="Search tasks"
            type="search"
            value={query()}
            onValueChange={(next) => updateFleet(root, () => setQuery(next))}
          />
          <InputClear aria-label="Clear task search" />
        </InputGroup>
        {!visible().length && (
          <div data-slot="fleet-board-empty">
            <span role="status">{props.tasks.length ? "No matching tasks." : "No tasks yet."}</span>
            {(query() || environment() !== "all") && (
              <Button size="sm" variant="secondary" onClick={() => updateFleet(root, reset, 'input[type="search"]')}>
                Reset filters
              </Button>
            )}
          </div>
        )}
        <SegmentedControl<FleetEnvironmentFilter>
          aria-label="Environment"
          size="sm"
          value={environment()}
          onValueChange={(next) => next && updateFleet(root, () => setEnvironment(next))}
        >
          <SegmentedControlItem value="all">All</SegmentedControlItem>
          <SegmentedControlItem value="worktree">Worktree</SegmentedControlItem>
          <SegmentedControlItem value="local">Local</SegmentedControlItem>
          <SegmentedControlItem value="remote">Remote</SegmentedControlItem>
        </SegmentedControl>
      </div>
      <div data-slot="fleet-board-lanes">
        <For each={fleetColumnOrder}>
          {(column) => (
            <div
              data-slot="fleet-board-lane"
              data-column={column}
              data-drop={over() === column ? "" : undefined}
              onDragOver={(event) => {
                if (!dragged() || dragged()?.column === column) return
                event.preventDefault()
                if (event.dataTransfer) event.dataTransfer.dropEffect = "move"
                setOver(column)
              }}
              onDragLeave={(event) => {
                if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget))
                  setOver(null)
              }}
              onDrop={(event) => {
                const task = dragged()
                if (!task) return
                event.preventDefault()
                drag(null)
                moveFleetTask(root, props, task, column)
              }}
            >
              <div data-slot="fleet-board-heading">
                <StatusGlyph status={fleetColumns[column].glyph} />
                {fleetColumns[column].label}
                <span>{groups()[column].length}</span>
              </div>
              <ul aria-label={fleetColumns[column].label}>
                <For each={groups()[column]} keyed={(item) => item.id}>
                  {(task) => (
                    <TaskCard
                      task={task()}
                      label={labels().get(task().id)!}
                      active={active() === task().id}
                      embedded={props.embedded}
                      movable={!!props.onMoveTask}
                      approvable={!!props.onApproveTask}
                      move={(target) => moveFleetTask(root, props, task(), target)}
                      open={() => open(task().id)}
                      drag={drag}
                    />
                  )}
                </For>
              </ul>
            </div>
          )}
        </For>
      </div>
    </section>
  )
}
