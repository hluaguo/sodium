"use client"

import { EventLanding } from "@/components/ui/event-landing"
import type { AgendaSession } from "@/components/ui/session-agenda"
import { downloadText } from "@/lib/sodium-download-text"
import { toICalendar } from "@/lib/sodium-icalendar"
import { drawRidgeline } from "@/lib/sodium-ridgeline"

const venue = "The Mill Cinema"
const address = "12 Mill Lane, Fort William, Scotland"
const sessions: AgendaSession[] = [
  {
    id: "ice",
    title: "Where the ice was",
    speaker: "Iona Blair",
    start: Date.parse("2027-10-08T17:00Z"),
    end: Date.parse("2027-10-08T18:15Z"),
    description: "A pair of climbers retrace a route their grandparents photographed on a glacier in 1952.",
  },
  {
    id: "night",
    title: "Night ferry",
    speaker: "Sam Calder",
    start: Date.parse("2027-10-08T19:00Z"),
    end: Date.parse("2027-10-08T20:30Z"),
    description:
      "The last boat of the season makes its way through the Hebrides, picking up the people who work there.",
  },
  {
    id: "music",
    title: "The sound of snow",
    speaker: "Robin Lin",
    start: Date.parse("2027-10-09T16:30Z"),
    end: Date.parse("2027-10-09T17:30Z"),
    description: "A field recordist plays back a winter in the Cairngorms with a live score for two cellos.",
  },
  {
    id: "shelter",
    title: "A roof for the night",
    speaker: "Kit Murray",
    start: Date.parse("2027-10-09T18:30Z"),
    end: Date.parse("2027-10-09T20:00Z"),
    description:
      "Meet the volunteers keeping Scotland’s mountain shelters open. A conversation with the director follows.",
  },
]

export function Example(props: { headingLevel?: 1 | 2 | 3 } = {}) {
  return (
    <EventLanding
      headingLevel={props.headingLevel}
      brand="Highland Film Society"
      logo={
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="m0 20 9-16 4 7-5 9zm10 0 7-12 7 12z" />
        </svg>
      }
      title="Ridgeline"
      subtitle="Mountain film festival"
      dates="8–9 October 2027"
      city="Fort William, Scotland"
      artwork={<canvas width={2400} height={930} ref={drawRidgeline} />}
      introduction="Two nights in the Highlands."
      description="Four films about life in the mountains and on the islands. Admission is free. Bookmark a screening to make your own calendar."
      program={{ title: "Screenings", sessions, timeZone: "Europe/London", locale: "en-GB", hour12: false }}
      venue={venue}
      address={address}
      directions="The cinema is a five-minute walk from the station. Doors open half an hour before each screening. Step-free access is on Mill Lane."
      onCalendar={(screenings) => {
        const calendar = toICalendar(
          screenings.map(({ id, title, start, end, description }) => ({
            uid: `${id}@ridgeline-2027.example`,
            title,
            start,
            end,
            description,
            location: `${venue}, ${address}`,
          })),
        )
        downloadText("ridgeline.ics", calendar, "text/calendar;charset=utf-8")
      }}
    />
  )
}
