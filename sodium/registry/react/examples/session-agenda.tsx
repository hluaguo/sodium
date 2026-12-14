import { SessionAgenda, type AgendaSession } from "@/components/ui/session-agenda"

const sessions: AgendaSession[] = [
  {
    id: "type",
    title: "Setting type in motion",
    speaker: "Aya Reed",
    room: "Main hall",
    start: Date.parse("2027-05-21T09:00:00Z"),
    end: Date.parse("2027-05-21T09:45:00Z"),
    description: "Build a variable type scale and tune the transitions between reading and display sizes.",
  },
  {
    id: "sound",
    title: "A sound for every action",
    speaker: "Remy Liu",
    room: "Studio B",
    start: Date.parse("2027-05-21T10:00:00Z"),
    end: Date.parse("2027-05-21T11:00:00Z"),
    description: "Record a set of short interface sounds with objects found around the studio.",
  },
  {
    id: "objects",
    title: "Working with physical models",
    speaker: "Kai Novak",
    room: "Studio A",
    start: Date.parse("2027-05-21T10:30:00Z"),
    end: Date.parse("2027-05-21T11:30:00Z"),
    description: "Use paper, wire and a phone camera to try an interaction before building it in code.",
  },
  {
    id: "systems",
    title: "Writing for design systems",
    speaker: "Noa Ellis",
    room: "Main hall",
    start: Date.parse("2027-05-21T12:00:00Z"),
    end: Date.parse("2027-05-21T12:45:00Z"),
    description: "Bring a confusing error message and rewrite it as a pattern your team can use.",
  },
]

export function Example() {
  return (
    <SessionAgenda
      sessions={sessions}
      defaultSaved={["sound"]}
      timeZone="Europe/London"
      locale="en-US"
      hour12={false}
    />
  )
}
