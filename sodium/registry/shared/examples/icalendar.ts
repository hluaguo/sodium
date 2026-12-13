import { toICalendar } from "@/lib/sodium-icalendar"

export const calendar = toICalendar([
  {
    uid: "opening-2027@example.org",
    title: "Opening session",
    location: "Room A",
    start: new Date("2027-05-12T09:00:00Z"),
    end: new Date("2027-05-12T09:30:00Z"),
  },
])
