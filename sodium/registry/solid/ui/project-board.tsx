import { createMemo, createSignal, For, Show } from "solid-js"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import {
  projectFilters,
  projectGroups,
  projectInitials,
  projectPriorityLabel,
  projectStatusLabel,
  projectTaskVisible,
  reflowTasks,
  type ProjectBoardProps,
  type ProjectFilter,
  type ProjectTask,
  type ProjectTaskStatus,
} from "@/lib/sodium-project-board"
import "./project-board.css"

export type { ProjectTask, ProjectTaskStatus, ProjectTaskPriority, ProjectBoardProps } from "@/lib/sodium-project-board"

function StatusIcon(props: { status: ProjectTaskStatus }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      aria-hidden="true"
      data-pb-status={props.status}
    >
      <circle cx="8" cy="8" r="5.75" />
      <Show when={props.status === "in-progress"}>
        <path d="M8 2.25a5.75 5.75 0 0 1 0 11.5Z" fill="currentColor" stroke="none" />
      </Show>
      <Show when={props.status === "complete"}>
        <path d="m5 8 2 2 4-4" stroke-linecap="round" stroke-linejoin="round" />
      </Show>
    </svg>
  )
}
function TaskDetail(props: { task: ProjectTask; onStatusChange: ProjectBoardProps["onStatusChange"] }) {
  return (
    <div data-pb-detail-content="">
      <span data-pb-task-id="">{props.task.id}</span>
      <h3 data-slot="project-task-title">{props.task.title}</h3>
      <Show when={props.task.description}>
        <p data-slot="project-task-description">{props.task.description}</p>
      </Show>
      <dl data-pb-properties="">
        <dt>Status</dt>
        <dd>
          <StatusIcon status={props.task.status} />
          {projectStatusLabel(props.task.status)}
        </dd>
        <dt>Owner</dt>
        <dd>
          <span data-pb-avatar="" aria-hidden="true">
            {projectInitials(props.task.assignee)}
          </span>
          {props.task.assignee}
        </dd>
        <dt>Priority</dt>
        <dd data-pb-priority={props.task.priority}>
          <svg
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linecap="round"
            aria-hidden="true"
          >
            <path d="M3 12V9m5 3V6m5 6V3" />
          </svg>
          {projectPriorityLabel(props.task.priority)}
        </dd>
        <dt>Due</dt>
        <dd>{props.task.due}</dd>
      </dl>
      <Button
        variant="outline"
        onClick={() => props.onStatusChange(props.task.id, props.task.status === "complete" ? "todo" : "complete")}
      >
        <Show
          when={props.task.status === "complete"}
          fallback={
            <svg
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              stroke-width="1.5"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path d="m3 8 3 3 7-7" />
            </svg>
          }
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
            <path d="M3 4v4h4M3 8a5 5 0 1 1 1.5 3.5" />
          </svg>
        </Show>
        {props.task.status === "complete" ? "Reopen task" : "Mark complete"}
      </Button>
    </div>
  )
}

export function ProjectBoard(props: ProjectBoardProps) {
  let root: HTMLElement | undefined
  let taskList: HTMLDivElement | undefined
  const [filter, setFilter] = createSignal<ProjectFilter>("all")
  const [selectedId, setSelectedId] = createSignal<string | null>(null)
  const [draft, setDraft] = createSignal("")
  const visible = createMemo(() =>
    projectGroups.flatMap((group) =>
      props.tasks.filter((task) => task.status === group.value && projectTaskVisible(task, filter())),
    ),
  )
  const selected = createMemo(() => visible().find((task) => task.id === selectedId()) ?? visible()[0])
  const complete = createMemo(() => props.tasks.filter((task) => task.status === "complete").length)
  const progress = createMemo(() => (props.tasks.length ? complete() / props.tasks.length : 0))
  const changeStatus = (id: string, status: ProjectTaskStatus) =>
    reflowTasks(taskList, () => props.onStatusChange(id, status))
  const changeFilter = (next: ProjectFilter) => reflowTasks(taskList, () => setFilter(next), "filter")
  const changeFromRow = (id: string, status: ProjectTaskStatus) => {
    const active = document.activeElement
    const hadFocus =
      active?.matches('[data-slot="checkbox"]') && active.closest("[data-pb-row]")?.getAttribute("data-task-id") === id
    changeStatus(id, status)
    if (!hadFocus) return
    requestAnimationFrame(() => {
      if (active?.isConnected || document.activeElement !== document.body || !root) return
      const row = Array.from(root.querySelectorAll<HTMLElement>("[data-pb-row]")).find(
        (row) => row.getAttribute("data-task-id") === id,
      )
      const target =
        row?.querySelector<HTMLElement>('[data-slot="checkbox"]') ??
        root.querySelector<HTMLElement>('[data-pb-filters] [aria-pressed="true"]')
      target?.focus()
    })
  }
  const add = () => {
    const title = draft().trim()
    if (title && props.onAdd) {
      reflowTasks(taskList, () => {
        props.onAdd!(title)
        setDraft("")
        setFilter("all")
      })
    }
  }
  return (
    <section
      ref={(el) => {
        root = el
      }}
      data-sodium-block=""
      data-slot="project-board"
      aria-label={props.title}
    >
      <header data-pb-header="">
        <div data-pb-title="">
          <span data-pb-symbol="" aria-hidden="true">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.5"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <rect x="3" y="3" width="18" height="18" rx="4" />
              <path d="M7 8h10M7 12h6M7 16h4" />
            </svg>
          </span>
          <div>
            <h3 data-slot="project-board-title">{props.title}</h3>
            <span>{props.milestone}</span>
          </div>
        </div>
        <div data-pb-progress="">
          <div>
            <span>Completion</span>
            <strong aria-live="polite">
              {complete()} / {props.tasks.length}
            </strong>
          </div>
          <div
            data-pb-track=""
            role="progressbar"
            aria-label="Task completion"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progress() * 100)}
          >
            <span style={{ transform: `scaleX(${progress()})` }} />
          </div>
        </div>
      </header>
      <div data-pb-layout="">
        <div data-pb-worklist="">
          <div data-pb-filters="" role="group" aria-label="Filter tasks">
            <For each={projectFilters}>
              {(item) => (
                <Button
                  size="sm"
                  variant={filter() === item.value ? "secondary" : "ghost"}
                  aria-pressed={filter() === item.value ? "true" : "false"}
                  onClick={() => changeFilter(item.value)}
                >
                  {item.label}
                </Button>
              )}
            </For>
          </div>
          <div
            ref={(el) => {
              taskList = el
            }}
            data-pb-task-list=""
          >
            <For each={projectGroups}>
              {(group) => {
                const tasks = createMemo(() => visible().filter((task) => task.status === group.value))
                return (
                  <Show when={tasks().length > 0}>
                    <div data-pb-group="" data-status={group.value}>
                      <div data-pb-group-heading="">
                        <StatusIcon status={group.value} />
                        <strong>{group.label}</strong>
                        <span>{tasks().length}</span>
                      </div>
                      <For each={tasks()} keyed={(item) => item.id}>
                        {(task) => (
                          <div
                            data-pb-row=""
                            data-task-id={task().id}
                            data-active={selected()?.id === task().id ? "" : undefined}
                            data-complete={task().status === "complete" ? "" : undefined}
                          >
                            <Checkbox
                              aria-label={`Complete ${task().title}`}
                              checked={task().status === "complete"}
                              onCheckedChange={(checked) =>
                                changeFromRow(task().id, checked === true ? "complete" : "todo")
                              }
                            />
                            <Button
                              variant="ghost"
                              aria-pressed={selected()?.id === task().id ? "true" : "false"}
                              aria-label={`View ${task().title}`}
                              onClick={() => setSelectedId(task().id)}
                            >
                              <span
                                data-pb-visual={task().id}
                                data-complete={task().status === "complete" ? "" : undefined}
                              >
                                <span data-pb-row-text="">
                                  <span data-pb-task-label="">{task().title}</span>
                                  <span data-pb-task-id="">{task().id}</span>
                                </span>
                                <span data-pb-row-due="">{task().due}</span>
                              </span>
                              <span data-pb-avatar="" title={task().assignee} aria-hidden="true">
                                {projectInitials(task().assignee)}
                              </span>
                            </Button>
                          </div>
                        )}
                      </For>
                    </div>
                  </Show>
                )
              }}
            </For>
            <Show when={visible().length === 0}>
              <p data-slot="project-board-empty">No tasks in this view.</p>
            </Show>
          </div>
          <Show when={props.onAdd}>
            <form
              data-pb-add=""
              onSubmit={(event) => {
                event.preventDefault()
                add()
              }}
            >
              <Input size="sm" placeholder="New task" aria-label="New task" value={draft()} onValueChange={setDraft} />
              <Button
                size="sm"
                variant="outline"
                disabled={!draft().trim()}
                type="submit"
                onClick={(event) => {
                  event.preventDefault()
                  add()
                }}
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
                Add task
              </Button>
            </form>
          </Show>
        </div>
        <aside data-pb-detail="" aria-label="Task details">
          <Show when={selected()} fallback={<p data-slot="project-board-empty">Select a task to see details.</p>}>
            {(task) => <TaskDetail task={task()} onStatusChange={changeStatus} />}
          </Show>
        </aside>
      </div>
    </section>
  )
}
