export type AccountProfile = { name: string; email: string; timeZone: string }
export type AccountSession = {
  id: string
  device: string
  kind: "desktop" | "phone"
  location: string
  lastActive: string
  current?: boolean
}
export type DeletionState = "idle" | "confirming" | "scheduled"

export const emptyProfile: AccountProfile = { name: "", email: "", timeZone: "" }

export const timeZones = [
  { value: "America/Los_Angeles", label: "Los Angeles" },
  { value: "America/New_York", label: "New York" },
  { value: "Europe/London", label: "London" },
  { value: "Europe/Berlin", label: "Berlin" },
  { value: "Asia/Tokyo", label: "Tokyo" },
]

export const deleteWord = "DELETE"
export const graceDays = 14

export const deviceIcons: Record<AccountSession["kind"], string[]> = {
  desktop: ["M3.5 4h9a1 1 0 0 1 1 1v6h-11V5a1 1 0 0 1 1-1Z", "M1.5 12.5h13"],
  phone: [
    "M5.5 2h5A1.5 1.5 0 0 1 12 3.5v9a1.5 1.5 0 0 1-1.5 1.5h-5A1.5 1.5 0 0 1 4 12.5v-9A1.5 1.5 0 0 1 5.5 2Z",
    "M7.25 11.5h1.5",
  ],
}

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function profileProblems(profile: AccountProfile): { name?: string; email?: string } {
  return {
    name: profile.name.trim() ? undefined : "Enter your name.",
    email: emailPattern.test(profile.email.trim()) ? undefined : "Enter a valid email address.",
  }
}

export const sameProfile = (a: AccountProfile, b: AccountProfile) =>
  a.name === b.name && a.email === b.email && a.timeZone === b.timeZone

export function initials(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean)
  return ((words[0]?.[0] ?? "") + (words.length > 1 ? words.at(-1)![0] : (words[0]?.[1] ?? ""))).toUpperCase()
}
