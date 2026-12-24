import curve from "../../frames/kit/motions/curve-editor"
import source from "../../frames/kit/motions/verb-director"
import { backbone } from "../../frames/kit/shared/backbone"
import { direct, timebase } from "../../frames/kit/shared/direct"
export { playback } from "../../frames/kit/shared/playback"

export type Take = { marks: Record<string, string>; input?: "curve-editor" }

export function directTake({ marks, input }: Take) {
  const plan = backbone(source, { marks, fill: input && { Trace: curve } })
  const film = direct(plan, [source, curve])
  const at = timebase(plan).marks
  return { film, cuts: [0, at.revolve!, at.glaze!, film.duration] }
}
