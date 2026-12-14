import { ConferenceSchedule, type AgendaSession } from "@/components/ui/conference-schedule"

const zones = ["Europe/London", "America/New_York", "America/Los_Angeles", "Asia/Hong_Kong", "Asia/Tokyo", "UTC"]
const sessions: AgendaSession[] = [
  {
    id: "opening",
    title: "The feel of a fast interface",
    speaker: "Jo Patel",
    room: "Main hall",
    track: "Keynote",
    start: Date.parse("2027-05-21T09:00:00Z"),
    end: Date.parse("2027-05-21T09:45:00Z"),
    description: "Try three versions of a slow checkout flow. See how early feedback changes the way a delay feels.",
  },
  {
    id: "type",
    title: "A type system for small screens",
    speaker: "Aya Reed",
    room: "Studio A",
    track: "Workshop",
    start: Date.parse("2027-05-21T10:00:00Z"),
    end: Date.parse("2027-05-21T11:30:00Z"),
    description:
      "Fit a transit map, timetable and disruption notice on a phone. Bring a small screen and a large font.",
  },
  {
    id: "focus",
    title: "Where should focus go?",
    speaker: "Kai Novak",
    room: "Studio B",
    track: "Talk",
    start: Date.parse("2027-05-21T10:30:00Z"),
    end: Date.parse("2027-05-21T11:15:00Z"),
    description: "Follow a keyboard user through a changing list and learn where to put focus after a row disappears.",
  },
  {
    id: "paper",
    title: "From paper models to working code",
    speaker: "Remy Liu",
    room: "Main hall",
    track: "Demo",
    start: Date.parse("2027-05-21T15:00:00Z"),
    end: Date.parse("2027-05-21T16:00:00Z"),
    description: "Recreate the resistance of a paper fold with a spring, a pointer and a few lines of CSS.",
  },
  {
    id: "maps",
    title: "Drawing maps with sound",
    speaker: "Noa Ellis",
    room: "Main hall",
    track: "Keynote",
    start: Date.parse("2027-05-22T09:00:00Z"),
    end: Date.parse("2027-05-22T09:45:00Z"),
    description: "Explore a city by ear with a map that translates distance and direction into rhythm and pitch.",
  },
  {
    id: "motion",
    title: "Editing a motion sequence",
    speaker: "Ari Chen",
    room: "Studio B",
    track: "Workshop",
    start: Date.parse("2027-05-22T10:00:00Z"),
    end: Date.parse("2027-05-22T12:00:00Z"),
    description: "Trim a navigation transition frame by frame and design a reduced motion version alongside it.",
  },
  {
    id: "closing",
    title: "Open critique",
    speaker: "Jo Patel and guests",
    room: "Main hall",
    track: "Panel",
    start: Date.parse("2027-05-22T15:00:00Z"),
    end: Date.parse("2027-05-22T16:00:00Z"),
    description: "Bring an unfinished interaction. The panel will try it live and share one change each.",
  },
]

export function Example(props: { headingLevel?: 1 | 2 | 3 } = {}) {
  return (
    <ConferenceSchedule
      headingLevel={props.headingLevel}
      id="interface-days-2027.example"
      title="Interface Days"
      venue="Print Hall, London"
      zones={zones}
      sessions={sessions}
      defaultSaved={["type", "maps"]}
      locale="en-US"
      hour12={false}
    />
  )
}
