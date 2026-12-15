import { createSignal } from "solid-js"
import { FleetBoard, type FleetTask, type FleetTaskColumn } from "@/components/ui/fleet-board"

function queuedTask(id: string, title: string, summary: string): FleetTask {
  return {
    id,
    title,
    column: "queued",
    provider: "Codex",
    model: "gpt-6.3-astra",
    branch: "wt/" + id,
    worktree: "studio/.worktrees/" + id,
    environment: "worktree",
    summary,
    elapsed: 0,
    tokens: 0,
    additions: 0,
    deletions: 0,
    checksPassed: 0,
    checksTotal: 0,
  }
}

const initialTasks: FleetTask[] = [
  queuedTask("drafts", "Restore draft prompts", "Keep drafts across restarts."),
  {
    ...queuedTask("shortcuts", "Document shortcuts", "List the editor key bindings."),
    provider: "Pi",
    model: "DeepSeek V4.1",
    branch: "docs/shortcuts",
    worktree: "studio/docs",
    environment: "local",
  },
  {
    id: "studio",
    title: "Build the agent studio",
    column: "running",
    provider: "Codex",
    model: "gpt-6.3-astra",
    branch: "wt/agent-studio",
    worktree: "studio/.worktrees/agent-studio",
    environment: "worktree",
    summary: "Testing worktree switching.",
    additions: 284,
    deletions: 36,
    tokens: 32400,
    elapsed: 492,
    checksPassed: 9,
    checksTotal: 12,
  },
  {
    id: "build",
    title: "Cache remote builds",
    column: "running",
    provider: "Pi",
    model: "DeepSeek V4.1",
    branch: "remote/vps-build",
    worktree: "/srv/studio/build",
    environment: "remote",
    summary: "Timing cold and warm builds.",
    additions: 58,
    deletions: 22,
    tokens: 8200,
    elapsed: 161,
    checksPassed: 3,
    checksTotal: 6,
  },
  {
    id: "history",
    title: "Index Git history",
    column: "review",
    provider: "Claude",
    model: "Opus 5.5",
    branch: "wt/git-history",
    worktree: "studio/.worktrees/git-history",
    environment: "worktree",
    summary: "The index now tracks renames.",
    pendingApproval: "Apply the index migration?",
    additions: 142,
    deletions: 38,
    tokens: 28000,
    elapsed: 334,
    checksPassed: 12,
    checksTotal: 12,
  },
  {
    id: "themes",
    title: "Preview theme changes",
    column: "done",
    provider: "Gemini",
    model: "4 Neon",
    branch: "wt/theme-studio",
    worktree: "studio/.worktrees/theme-studio",
    environment: "worktree",
    summary: "Both themes pass contrast checks.",
    additions: 96,
    deletions: 14,
    tokens: 14200,
    elapsed: 228,
    checksPassed: 12,
    checksTotal: 12,
  },
  {
    id: "focus",
    title: "Fix keyboard focus",
    column: "done",
    provider: "Claude",
    model: "Opus 5.5",
    branch: "fix/focus",
    worktree: "studio",
    environment: "local",
    summary: "Focus returns to the trigger.",
    additions: 34,
    deletions: 6,
    tokens: 6100,
    elapsed: 97,
    checksPassed: 8,
    checksTotal: 8,
  },
]

export function Example() {
  const [tasks, setTasks] = createSignal(initialTasks)
  const [active, setActive] = createSignal<string | null>(null)

  function move(id: string, column: FleetTaskColumn) {
    setTasks((current) =>
      current.map((task) =>
        task.id === id
          ? {
              ...task,
              column,
              pendingApproval: column === "done" ? undefined : task.pendingApproval,
            }
          : task,
      ),
    )
  }

  return (
    <FleetBoard
      tasks={tasks()}
      activeTaskId={active()}
      onOpenTask={(id) => setActive((current) => (current === id ? null : id))}
      onMoveTask={move}
      onApproveTask={(id) => move(id, "done")}
      onCreateTask={(title) =>
        setTasks((current) => [
          queuedTask(`task-${current.length + 1}`, title, "Review the task requirements."),
          ...current,
        ])
      }
    />
  )
}
