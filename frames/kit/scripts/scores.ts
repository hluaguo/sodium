import { mkdirSync, writeFileSync } from "node:fs"
import { crc32 } from "node:zlib"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { launches, launchPlan, type Launch } from "../library/launch.ts"
import { direct, sources } from "../shared/direct.ts"
import type { Motion } from "../shared/frame.ts"
import { entries } from "./frames.mjs"
import { root, text } from "./portable.mjs"
import { aac } from "./record.ts"

const folder = "kit/library/scores"
export const kinds = { words: [], pictures: [{ width: 1600, height: 900 }] } as const
export const scoreMark = (film: Motion) =>
  crc32(JSON.stringify([film.cues, film.duration]) + text("kit/shared/sound.ts"))

export async function launchFilms(launch: Pick<Launch, "name" | "line" | "ratio" | "screens">) {
  const catalog: Motion[] = await entries()
  const pieces = new Map(catalog.map((piece) => [piece.id, piece]))
  return launches.map((film) => {
    const plan = launchPlan(film, launch)
    return direct(plan, sources(plan).map((id) => pieces.get(id)!))
  })
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const marks: Record<string, number> = {}
  mkdirSync(join(root, folder), { recursive: true })
  for (const [kind, screens] of Object.entries(kinds))
    for (const film of await launchFilms({ name: "Pico", line: "Ship notes your team will read", ratio: "16:9", screens })) {
      const id = film.id + "-" + kind
      const audio = await aac(film, true)
      writeFileSync(join(root, folder, id + ".aac"), audio)
      marks[id] = scoreMark(film)
      console.log(id, audio.length)
    }
  writeFileSync(join(root, folder, "marks.json"), JSON.stringify(marks, null, 2) + "\n")
}
