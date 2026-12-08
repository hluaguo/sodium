"use client"
import { TripItinerary, type TripDay } from "@/components/ui/trip-itinerary"

const days: TripDay[] = [
  {
    id: "arrival",
    label: "Day 1",
    date: "Oct 14",
    theme: "Harbor district",
    activities: [
      {
        id: "harbor-walk",
        title: "Harbor walk",
        time: "09:00",
        durationMinutes: 60,
        category: "sight",
        area: "West bank",
        note: "Take the lower boardwalk along the water; the eastern pier has an uninterrupted view of the harbor.",
        status: "confirmed",
      },
      {
        id: "archive",
        title: "Maritime archive",
        time: "10:30",
        durationMinutes: 90,
        category: "culture",
        area: "Old town",
        transit: "12 min walk",
        note: "The small reading room opens at ten. Leave time for the collection of hand-drawn nautical charts.",
      },
      {
        id: "market-lunch",
        title: "Market lunch",
        time: "12:30",
        durationMinutes: 75,
        category: "dining",
        area: "Market lane",
        transit: "8 min walk",
        note: "A covered market with several lunch stalls and outdoor tables.",
      },
      {
        id: "sunset",
        title: "Cliff terrace",
        time: "17:00",
        durationMinutes: 60,
        category: "sight",
        area: "North bluff",
        transit: "18 min tram",
        note: "The terrace faces west. Bring a light jacket for the sea breeze.",
      },
    ],
  },
  {
    id: "studio",
    label: "Day 2",
    date: "Oct 15",
    theme: "Design quarter",
    activities: [
      {
        id: "print",
        title: "Print atelier",
        time: "09:30",
        durationMinutes: 90,
        category: "culture",
        area: "East quarter",
        note: "See the restored presses and browse the small edition archive.",
        status: "confirmed",
      },
      {
        id: "garden",
        title: "Glasshouse garden",
        time: "11:30",
        durationMinutes: 60,
        category: "sight",
        area: "East quarter",
        transit: "9 min walk",
        note: "Quiet paths and a collection of coastal plants.",
      },
      {
        id: "coffee",
        title: "Courtyard café",
        time: "13:00",
        durationMinutes: 45,
        category: "dining",
        area: "Old town",
        transit: "10 min walk",
      },
    ],
  },
  {
    id: "departure",
    label: "Day 3",
    date: "Oct 16",
    theme: "Coastal route",
    activities: [
      {
        id: "lighthouse",
        title: "Lighthouse trail",
        time: "08:30",
        durationMinutes: 90,
        category: "sight",
        area: "North bluff",
        note: "Choose the short loop if the weather is windy.",
      },
      {
        id: "train",
        title: "Return train",
        time: "13:15",
        durationMinutes: 150,
        category: "transit",
        area: "Central station",
        transit: "15 min bus",
        status: "confirmed",
      },
    ],
  },
]

export function Example() {
  return (
    <TripItinerary
      title="Three days on the coast"
      location="Maren & Solis Bay"
      dateRange="Oct 14–16"
      defaultDays={days}
    />
  )
}
