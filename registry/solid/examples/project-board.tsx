import { createSignal } from "solid-js"
import { ProjectBoard, type ProjectTask, type ProjectTaskStatus } from "@/components/ui/project-board"

const initial: ProjectTask[] = [
  {
    id: "ST-24",
    title: "Review launch assets",
    description: "Verify crop, contrast, and typography across all launch placements before sign-off.",
    status: "in-progress",
    priority: "high",
    assignee: "Mina Park",
    due: "Dec 8",
  },
  {
    id: "ST-26",
    title: "Finalize signup flow",
    description: "Confirm validation and copy on the final onboarding screens.",
    status: "in-progress",
    priority: "normal",
    assignee: "Theo Bell",
    due: "Dec 9",
  },
  {
    id: "ST-28",
    title: "Write release notes",
    description: "Summarize the new workspace features and improvements.",
    status: "todo",
    priority: "normal",
    assignee: "Jules Reed",
    due: "Dec 10",
  },
  {
    id: "ST-30",
    title: "Prepare team handoff",
    description: "Share links and implementation notes with the support team.",
    status: "todo",
    priority: "low",
    assignee: "Mina Park",
    due: "Dec 11",
  },
  {
    id: "ST-20",
    title: "Define launch scope",
    description: "Agree on deliverables and ownership with the core team.",
    status: "complete",
    priority: "normal",
    assignee: "Jules Reed",
    due: "Dec 4",
  },
]

export function Example() {
  const [tasks, setTasks] = createSignal(initial)
  const changeStatus = (id: string, status: ProjectTaskStatus) =>
    setTasks((all) => all.map((task) => (task.id === id ? { ...task, status } : task)))
  const addTask = (title: string) =>
    setTasks((all) => [
      ...all,
      {
        id: "ST-" + (31 + all.length - initial.length),
        title,
        status: "todo",
        priority: "normal",
        assignee: "Unassigned",
        due: "—",
      },
    ])
  return (
    <ProjectBoard
      title="Studio launch"
      milestone="December release"
      tasks={tasks()}
      onStatusChange={changeStatus}
      onAdd={addTask}
    />
  )
}
