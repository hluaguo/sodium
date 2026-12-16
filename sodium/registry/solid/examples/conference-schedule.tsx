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
    id: "dials",
    title: "A dial you can feel",
    speaker: "Mina Okafor",
    room: "Lab C",
    track: "Workshop",
    start: Date.parse("2027-05-21T12:30:00Z"),
    end: Date.parse("2027-05-21T14:00:00Z"),
    description:
      "Wire up a rotary encoder and tune a virtual dial until its detents line up with the clicks under your fingers.",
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
    id: "handoff",
    title: "When does a prototype become a product?",
    speaker: "Elin Park, Sol Vega and Jo Patel",
    room: "Studio A",
    track: "Panel",
    start: Date.parse("2027-05-21T16:30:00Z"),
    end: Date.parse("2027-05-21T17:30:00Z"),
    description:
      "Three teams bring the first working version of a tool they shipped. See which shortcuts survived and which ones came back to haunt them.",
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
    id: "diff",
    title: "Reading a thousand-line diff",
    speaker: "Iris Bell",
    room: "Studio A",
    track: "Talk",
    start: Date.parse("2027-05-22T12:45:00Z"),
    end: Date.parse("2027-05-22T13:30:00Z"),
    description:
      "Watch a code reviewer trace one change across twelve files. Learn how grouping and a persistent cursor help them keep their place.",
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
  {
    id: "captions",
    title: "Inside a live captioning desk",
    speaker: "Tess Morgan",
    room: "Lab C",
    track: "Demo",
    start: Date.parse("2027-05-22T16:30:00Z"),
    end: Date.parse("2027-05-22T17:15:00Z"),
    description:
      "Sit beside a captioner as they correct a name, switch speakers and send a line to the stage screens without interrupting the reader.",
  },
  {
    id: "shared",
    title: "Designing for two pairs of hands",
    speaker: "Linh Tran",
    room: "Main hall",
    track: "Keynote",
    start: Date.parse("2027-05-23T08:30:00Z"),
    end: Date.parse("2027-05-23T09:15:00Z"),
    description:
      "Two musicians edit the same score from opposite sides of the stage. Follow their cursors to see how shared tools make intent visible.",
  },
  {
    id: "canvas",
    title: "Build an infinite canvas",
    speaker: "Sam Diallo",
    room: "Lab C",
    track: "Workshop",
    start: Date.parse("2027-05-23T09:45:00Z"),
    end: Date.parse("2027-05-23T11:15:00Z"),
    description:
      "Keep a pencil stroke under the pointer while the page pans and zooms. Bring a laptop to build a drawing surface from scratch.",
  },
  {
    id: "undo",
    title: "What should undo remember?",
    speaker: "Nadia Costa",
    room: "Studio B",
    track: "Talk",
    start: Date.parse("2027-05-23T10:00:00Z"),
    end: Date.parse("2027-05-23T10:45:00Z"),
    description:
      "Compare the undo histories of a photo editor, a spreadsheet and a shared document after three people change the same thing.",
  },
  {
    id: "fonts",
    title: "A variable font on the departure board",
    speaker: "Aya Reed and Emil Ross",
    room: "Studio A",
    track: "Demo",
    start: Date.parse("2027-05-23T12:00:00Z"),
    end: Date.parse("2027-05-23T12:45:00Z"),
    description:
      "Fit the longest station names on a working departure board by adjusting the width axis while keeping the times aligned.",
  },
  {
    id: "fieldnotes",
    title: "Field notes from the workshop floor",
    speaker: "Kai Novak, Mina Okafor and Sam Diallo",
    room: "Main hall",
    track: "Panel",
    start: Date.parse("2027-05-23T13:30:00Z"),
    end: Date.parse("2027-05-23T14:30:00Z"),
    description:
      "The workshop hosts bring back three audience prototypes. Try them on stage and help choose the next change before the doors close.",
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
