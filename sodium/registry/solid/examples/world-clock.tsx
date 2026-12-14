import { WorldClock, type WorldClockCity } from "@/components/ui/world-clock"

const cities: WorldClockCity[] = [
  { label: "Honolulu", value: "Pacific/Honolulu", latitude: 21.31, longitude: -157.86 },
  {
    label: "San Francisco",
    value: "America/Los_Angeles",
    latitude: 37.77,
    longitude: -122.42,
    keywords: ["California"],
  },
  { label: "Denver", value: "America/Denver", latitude: 39.74, longitude: -104.99 },
  { label: "Mexico City", value: "America/Mexico_City", latitude: 19.43, longitude: -99.13 },
  { label: "Chicago", value: "America/Chicago", latitude: 41.88, longitude: -87.63 },
  { label: "New York", value: "America/New_York", latitude: 40.71, longitude: -74.01, keywords: ["NYC"] },
  {
    label: "São Paulo",
    value: "America/Sao_Paulo",
    latitude: -23.55,
    longitude: -46.63,
    keywords: ["Brazil", "Sao Paulo"],
  },
  {
    label: "Reykjavík",
    value: "Atlantic/Reykjavik",
    latitude: 64.15,
    longitude: -21.94,
    keywords: ["Iceland", "Reykjavik"],
  },
  { label: "London", value: "Europe/London", latitude: 51.51, longitude: -0.13, keywords: ["UK"] },
  { label: "Paris", value: "Europe/Paris", latitude: 48.86, longitude: 2.35, keywords: ["France"] },
  { label: "Cape Town", value: "Africa/Johannesburg", latitude: -33.92, longitude: 18.42, keywords: ["South Africa"] },
  { label: "Cairo", value: "Africa/Cairo", latitude: 30.04, longitude: 31.24, keywords: ["Egypt"] },
  { label: "Nairobi", value: "Africa/Nairobi", latitude: -1.29, longitude: 36.82, keywords: ["Kenya"] },
  { label: "Dubai", value: "Asia/Dubai", latitude: 25.2, longitude: 55.27, keywords: ["UAE"] },
  { label: "Mumbai", value: "Asia/Kolkata", latitude: 19.08, longitude: 72.88, keywords: ["India"] },
  { label: "Kathmandu", value: "Asia/Kathmandu", latitude: 27.72, longitude: 85.32, keywords: ["Nepal"] },
  { label: "Bangkok", value: "Asia/Bangkok", latitude: 13.76, longitude: 100.5, keywords: ["Thailand"] },
  { label: "Singapore", value: "Asia/Singapore", latitude: 1.35, longitude: 103.82 },
  { label: "Hong Kong", value: "Asia/Hong_Kong", latitude: 22.32, longitude: 114.17, keywords: ["HK"] },
  { label: "Seoul", value: "Asia/Seoul", latitude: 37.57, longitude: 126.98, keywords: ["Korea"] },
  { label: "Tokyo", value: "Asia/Tokyo", latitude: 35.68, longitude: 139.69, keywords: ["Japan"] },
  { label: "Sydney", value: "Australia/Sydney", latitude: -33.87, longitude: 151.21 },
  { label: "Auckland", value: "Pacific/Auckland", latitude: -36.85, longitude: 174.76, keywords: ["New Zealand"] },
]

export function Example() {
  return <WorldClock cities={cities} defaultValue="Asia/Hong_Kong" />
}
