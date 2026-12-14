import { moveAt } from "@/lib/sodium-reorder"

const steps = ["Outline", "Proofread", "Draft"]
export const ordered = moveAt(steps, 2, 1)
export const changed = ordered !== steps
