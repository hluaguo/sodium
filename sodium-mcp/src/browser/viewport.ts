import { z } from "zod"

export const ViewportWidth = z.number().int().min(320).max(1920)
export const ViewportHeight = z.number().int().min(240).max(1200)
export const Viewport = z.object({ width: ViewportWidth, height: ViewportHeight }).strict()
export type Viewport = z.output<typeof Viewport>
