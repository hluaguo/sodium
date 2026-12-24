import type { FramePage } from "./seo-meta.ts"
import { entries } from "../../frames/kit/scripts/frames.mjs"

export const framePages: FramePage[] = (await entries()).map(({ id, name, description, layer }) => ({
  id,
  name,
  description,
  layer,
}))
