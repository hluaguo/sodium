/** Public, side-effect-free entry. Import only the motion modules you use. */
export { paint, cover, clamp, ease, range, smooth, mix, TAU } from "./shared/frame.ts"
export type {
  Motion, Timing, Field, FrameProps, Cue, Music, Stem, Sound, MusicBrief, ObjectPose, ObjectSlot,
} from "./shared/frame.ts"
export { direct, timebase, sourceFrame, sources } from "./shared/direct.ts"
export type {
  FilmPlan, FilmShot, FilmLayer, Product, DirectedFilm, Time, SourceFrame, Plate,
  SourcePlate, Placement, Camera, RecordedTake,
} from "./shared/direct.ts"
export { draft, type DraftOptions } from "./shared/draft.ts"
export { directions, directionPrompt, type Family, type Direction } from "./shared/styles.ts"
export { discover, summary, type Search } from "./shared/search.ts"
export { fromCapture, type TakeOptions } from "./shared/take.ts"
export { compose, clip, rescore, surface, type Cut, type Shot } from "./shared/sequence.ts"
export { cursorAt, pointerTrack, type CursorKey, type CursorTrack } from "./shared/cursor.ts"
export { contactSheet } from "./shared/board.ts"
export { playback, mount, type PlaybackOptions, type Player } from "./shared/playback.ts"
export { openMedia, seekMedia, releaseMedia, moving } from "./shared/footage.ts"
export { present, dimensions, ratios, fits, type Format, type Framing, type Ratio, type Fit } from "./shared/framing.ts"
export { resolveCaptions, subtitles, type Caption } from "./shared/captions.ts"
export { score, waveFile, isMusic, musicFor, type Stereo, type Mix } from "./shared/sound.ts"
export { brief, sceneBrief, arrange, framework, clock, degrees, type Brief, type Rule, type Arrangement } from "./shared/music.ts"
export { midi } from "./shared/midi.ts"
export { objectSlots, loadObjects, type ObjectFile } from "./shared/objects.ts"
export { focus, screenBounds, type FocusOptions, type Bounds, type Viewport } from "./shared/focus.ts"

export { cadence, frameCount, framePosition } from "./shared/cadence.ts"
export { backbone, backboneInfo, type BackboneOptions } from "./shared/backbone.ts"
export { layerNames, type Layer } from "./shared/layers.ts"
export { fonts, faces, loadFonts, type Font } from "./shared/fonts.ts"
