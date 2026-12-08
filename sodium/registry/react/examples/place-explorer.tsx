"use client"
import { PlaceExplorer, type PlaceItem } from "@/components/ui/place-explorer"

const places: PlaceItem[] = [
  {
    id: "archive",
    name: "Maritime archive",
    category: "Culture",
    neighborhood: "Old town",
    x: 54,
    y: 28,
    description: "A quiet reading room and a collection of coastal charts housed in a former customs hall.",
    distance: "320 m",
    hours: "10:00–17:00",
    rating: "4.8",
    tags: ["architecture", "books"],
  },
  {
    id: "market",
    name: "Market hall",
    category: "Dining",
    neighborhood: "West bank",
    x: 23,
    y: 39,
    description: "A restored market with independent food stalls and a central communal table.",
    distance: "550 m",
    hours: "08:00–18:00",
    rating: "4.7",
  },
  {
    id: "garden",
    name: "Glasshouse garden",
    category: "Outdoors",
    neighborhood: "East quarter",
    x: 83,
    y: 54,
    description: "Sheltered walks and coastal plants in a series of nineteenth-century glasshouses.",
    distance: "1.2 km",
    hours: "09:00–18:30",
    rating: "4.9",
  },
  {
    id: "press",
    name: "Print atelier",
    category: "Culture",
    neighborhood: "East quarter",
    x: 73,
    y: 16,
    description: "A working print studio displaying restored presses and small-run editions.",
    distance: "850 m",
    hours: "09:30–16:30",
    rating: "4.6",
  },
  {
    id: "courtyard",
    name: "Courtyard café",
    category: "Dining",
    neighborhood: "Old town",
    x: 61,
    y: 68,
    description: "Seasonal coffee and pastries in a small stone courtyard.",
    distance: "710 m",
    hours: "07:30–16:00",
    rating: "4.7",
  },
  {
    id: "promenade",
    name: "Harbor promenade",
    category: "Outdoors",
    neighborhood: "West bank",
    x: 17,
    y: 76,
    description: "A broad waterfront path with benches and open views of Maren Bay.",
    distance: "420 m",
    hours: "Open all day",
    rating: "4.8",
  },
]

export function Example() {
  return (
    <PlaceExplorer
      title="Explore Maren"
      region="Maren Harbor · District map"
      places={places}
      defaultActiveId="archive"
      defaultSavedIds={["archive", "promenade"]}
    />
  )
}
