"use client"
import { AgentWorkspace, type WorkspaceReply } from "@/components/ui/agent-workspace"

const files = [
  {
    value: "open-day",
    label: "Open day",
    children: [
      { value: "schedule.md", label: "schedule.md" },
      { value: "invitation.md", label: "invitation.md" },
      { value: "volunteers.md", label: "volunteers.md" },
    ],
  },
  { value: "venue.md", label: "venue.md" },
]

const fileText: Record<string, string> = {
  "schedule.md": [
    "Open day, Saturday 14 March",
    "",
    "10:00  Doors open, coffee in the hall",
    "10:30  Pottery demonstration, room 2",
    "11:30  Printmaking workshop, room 4",
    "13:00  Lunch",
    "14:00  Studio tour, meet at the front desk",
    "15:00  Raffle and close",
  ].join("\n"),
  "invitation.md": [
    "You’re invited",
    "",
    "Our studios are open to everyone on Saturday 14 March, from 10:00 to 15:00.",
    "",
    "Watch the pottery demonstration at 10:30, or take the studio tour at 14:00.",
    "Entry is free. Children are welcome with an adult.",
  ].join("\n"),
  "volunteers.md": [
    "Who does what",
    "",
    "Rosa: front desk, 9:30 to 12:00",
    "Amir: helps in room 2 for pottery, 10:15 to 11:30",
    "Jun: room 4, all morning",
    "Everyone: clearing up from 15:00",
  ].join("\n"),
  "venue.md": "Room 2 has a sink and seats 20.\nRoom 4 seats 12.\nThe hall opens at 9:00.",
}

const updates: [string, string, string][] = [
  ["schedule.md", "10:30  Pottery demonstration, room 2", "10:30  Studio tour, meet at the front desk"],
  ["schedule.md", "14:00  Studio tour, meet at the front desk", "14:00  Pottery demonstration, room 2"],
  [
    "invitation.md",
    "Watch the pottery demonstration at 10:30, or take the studio tour at 14:00.",
    "Take the studio tour at 10:30, or watch the pottery demonstration at 14:00.",
  ],
  ["volunteers.md", "for pottery, 10:15 to 11:30", "for pottery, 13:45 to 15:00"],
]

async function assist(message: string, file: string, current: Record<string, string>): Promise<WorkspaceReply> {
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) await new Promise((resolve) => setTimeout(resolve, 1200))
  if (/pottery/i.test(message)) {
    const changes: Record<string, string> = {}
    for (const [name, before, after] of updates) changes[name] = (changes[name] ?? current[name]).replace(before, after)
    if (Object.keys(changes).every((name) => changes[name] === current[name]))
      return "Pottery is already at 14:00 in all three files."
    return {
      reply:
        "Pottery is now at 14:00 and the studio tour takes its place at 10:30. The invitation and Amir’s shift mentioned the old time, so I corrected those too.",
      changes,
    }
  }
  const lines = current[file].split("\n").filter(Boolean)
  return `${file} starts with “${lines[0]}” and has ${lines.length} lines. This demo can also move the pottery demonstration for you.`
}

export function Example() {
  return (
    <AgentWorkspace
      title="Studio open day"
      files={files}
      fileText={fileText}
      defaultFile="schedule.md"
      defaultExpanded={["open-day"]}
      initialDraft="The pottery wheel arrives at noon. Move the demonstration to 14:00."
      initialMessages={[
        {
          id: 1,
          request: "Does anything clash in room 2?",
          file: "schedule.md",
          reply: "No. Room 2 is only used for the pottery demonstration, so you can move it freely.",
        },
      ]}
      onSend={assist}
    />
  )
}
