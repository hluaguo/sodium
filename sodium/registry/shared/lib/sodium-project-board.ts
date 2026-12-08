export type ProjectTaskStatus = "todo" | "in-progress" | "complete"
export type ProjectTaskPriority = "high" | "normal" | "low"
export type ProjectTask = {
  id: string
  title: string
  description?: string
  status: ProjectTaskStatus
  priority: ProjectTaskPriority
  assignee: string
  /** A human-readable due date, formatted by the application. */
  due: string
}
export type ProjectBoardProps = {
  title: string
  milestone: string
  tasks: readonly ProjectTask[]
  onStatusChange: (id: string, status: ProjectTaskStatus) => void
  /** If supplied, the board renders an add-task field. */
  onAdd?: (title: string) => void
}
export const projectFilters = [
  { value: "all", label: "All tasks" },
  { value: "open", label: "Open tasks" },
  { value: "complete", label: "Completed tasks" },
] as const
export type ProjectFilter = (typeof projectFilters)[number]["value"]
export const projectGroups: { value: ProjectTaskStatus; label: string }[] = [
  { value: "in-progress", label: "In progress" },
  { value: "todo", label: "Up next" },
  { value: "complete", label: "Completed" },
]
export const projectStatusLabel = (status: ProjectTaskStatus) =>
  projectGroups.find((group) => group.value === status)?.label ?? status
export const projectInitials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("")
export const projectPriorityLabel = (priority: ProjectTaskPriority) => priority[0].toUpperCase() + priority.slice(1)
export const projectTaskVisible = (task: ProjectTask, filter: ProjectFilter) =>
  filter === "all" || (filter === "open" ? task.status !== "complete" : task.status === "complete")
