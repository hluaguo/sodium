import { AvailabilityGrid, type AvailabilityEntry, type AvailabilityPerson } from "@/components/ui/availability-grid"

const people: AvailabilityPerson[] = [
  { id: "amara", name: "Amara Osei", role: "Product designer", group: "Design" },
  { id: "felix", name: "Felix Lindqvist", role: "Design engineer", group: "Design", capacity: 6 },
  { id: "kenji", name: "Kenji Mori", role: "Backend engineer", group: "Engineering" },
  { id: "sofia", name: "Sofia Marín", role: "Frontend engineer", group: "Engineering" },
  { id: "dev", name: "Dev Kapoor", role: "Platform engineer", group: "Engineering" },
  { id: "ruth", name: "Ruth Abebe", role: "Researcher", group: "Research" },
]

const dates = [
  "2026-12-07",
  "2026-12-08",
  "2026-12-09",
  "2026-12-10",
  "2026-12-11",
  "2026-12-14",
  "2026-12-15",
  "2026-12-16",
  "2026-12-17",
  "2026-12-18",
]

/** Booked hours per working day; "off" for leave. */
const plan: Record<string, (number | "off")[]> = {
  amara: [6, 8, 8, 4, 2, 4, 4, 6, 8, 2],
  felix: [6, 6, 4, 2, 0, "off", "off", "off", 4, 6],
  kenji: [8, 9, 10, 8, 6, 8, 8, 6, 4, 4],
  sofia: [4, 2, 0, 0, 4, 6, 8, 8, 6, 2],
  dev: ["off", 8, 6, 6, 4, 2, 0, 0, 2, 4],
  ruth: [2, 4, 6, 8, 8, 2, 0, 0, 4, 8],
}

const details: Record<string, Pick<AvailabilityEntry, "note" | "work">> = {
  "amara|2026-12-08": { work: ["Checkout redesign: payment step", "Design critique"] },
  "felix|2026-12-14": { note: "Conference travel" },
  "felix|2026-12-15": { note: "Conference travel" },
  "felix|2026-12-16": { note: "Conference travel" },
  "kenji|2026-12-08": { note: "Covering the on-call rotation", work: ["Queue migration", "Incident follow-ups"] },
  "kenji|2026-12-09": { note: "Release day", work: ["Queue migration", "Release support"] },
  "sofia|2026-12-09": { note: "Free for pairing or reviews" },
  "dev|2026-12-07": { note: "Public holiday" },
  "ruth|2026-12-10": { work: ["Customer interviews (4)", "Synthesis"] },
}

const entries: AvailabilityEntry[] = Object.entries(plan).flatMap(([person, hours]) =>
  hours.map((value, i) => ({
    person,
    date: dates[i],
    ...(value === "off" ? { off: true } : { booked: value }),
    ...details[`${person}|${dates[i]}`],
  })),
)

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

export function Example() {
  return (
    <div style={{ width: "min(100%, 60rem)", "min-width": 0 }}>
      <AvailabilityGrid
        label="Team availability"
        people={people}
        entries={entries}
        defaultStart="2026-12-07"
        today="2026-12-07"
        defaultSelected={{ person: "sofia", date: "2026-12-09" }}
        actionLabel="Request time"
        onAction={() => wait(600)}
      />
    </div>
  )
}
