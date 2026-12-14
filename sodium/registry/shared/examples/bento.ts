import { packBento, tracksForWidth } from "@/lib/sodium-bento"

const tracks = tracksForWidth(960)
export const cells = packBento([{ shape: "wide" }, { shape: "tall" }, {}], tracks)
