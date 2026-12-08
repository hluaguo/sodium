export type DynamicIslandMode = "idle" | "activity" | "timer" | "expanded"

export const islandModes: DynamicIslandMode[] = ["idle", "activity", "timer", "expanded"]

export function formatIslandTime(seconds: number) {
  const total = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0))
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`
}
