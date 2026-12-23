# Sodium Frames CLI

Run `npm install -g sodium-mcp` for the `sodium` command, or write `npx sodium-mcp` in its place. `sodium frames` downloads the kit and each piece you use. You can also run `node kit/scripts/frames.mjs` directly from the kit root. The latter works inside a project created with `init` and sees just its installed pieces. Use Node 22.18 or newer.

## Direct a named moment

Run `sodium frames backbone --json` for the available pieces, media inputs, named marks and recording windows. A mark names a moment in the action. For example, the dot in Tide Curve reaches high water six seconds in. Move `high` to 5s and the rest of the day follows.

```sh
sodium frames inspect tide-curve --at high
sodium frames backbone tide-curve --mark high=5s > tide.json
sodium frames render tide.json high-water.png --at high
sodium frames render tide.json beats.png --board
sodium frames backbone verb-director --fill Trace=curve-editor --mark revolve=36f --to ./peek
sodium frames backbone before-after --media "Before=raw.jpg" --media "After=graded.jpg" --to ./grade
```

`--fill` plays another piece in a named input. `--media` supplies a local file and takes priority over the illustrated fallback. Repeat either option for more inputs. Use `--to` to create the project. Without it, the command writes the film JSON and you can pass the files to `render`. Use `--duration` in seconds to stretch the whole edit, then `--mark` to position specific actions in chronological order. A changed `--fps` keeps elapsed time and expresses new frame offsets at that rate.

| Piece | Jump to | What happens |
| --- | --- | --- |
| `question-field` | `answer` | The box opens by one line and answers in place |
| `curve-editor` | `bend` | The handle moves and the ball picks up the new curve |
| `button-to-player` | `open` | A round button opens into a player |
| `every-window` | `terminal` | The same line keeps typing in the third app |
| `out-of-office` | `slide` | The switch turns on and lays down the missing word |
| `through-button` | `enter` | The camera goes in through the button |
| `verb-director` | `revolve` | A drawn profile starts to turn into a solid |
| `canary-rollout` | `half` | Half the servers run the new version |
| `two-cursors` | `select` | The second cursor takes a word from the first |
| `detail-lift` | `read` | The chosen part is close enough to read |
| `focus-push` | `focus` | The lens finds its target |
| `before-after` | `back` | The divider returns over the first picture |
| `tide-curve` | `high` | The dot reaches high water and the hour stops |
| `year-sheet` | `find` | Every day fades except one |
| `telegram` | `stamp` | The date stamp lands |
| `swiss-numeral` | `stop` | The last digit locks |
| `photo-essay` | `second` | The next picture cuts in |

```ts
import { backbone, direct, mount } from "./kit/index.ts"
import wheel from "./kit/motions/verb-director.ts"
import curve from "./kit/motions/curve-editor.ts"

const plan = backbone(wheel, {
  marks: { revolve: "36f" },
  fill: { Trace: curve },
})
const film = direct(plan, [wheel, curve])
const cut = film.trace("revolve")
const stop = mount(document.querySelector("canvas")!, film)
```

Use `cadence([35, 33, 29]).at(frame)` for a seekable list of holds. It returns the active shot index, bounds, local frame and progress. For music, `breath-gap` leaves a dry rest before each supplied cut and `cut-ratchet` accelerates a chosen number of pulses between cuts. Supply your own timing and voices. A rest affects only its part.

## Direct a screen

```sh
sodium frames init release-day
sodium frames focus --json
sodium frames focus detail-lift --over year-sheet --target 0.19,0.6,0.14,0.1 --to ./year
sodium frames focus detail-lift --over year-sheet --target 0.19,0.6,0.14,0.1 --at "Read its height" --mark read=1.7s > shot.json
sodium frames inspect shot.json --at read
sodium frames focus focus-push --viewport 1440x900 --target 64,300,1280,155 --screen app.mp4 --to ./window
```

Use `--over` to play any installed visual inside the effect. Set `--at` to a named frame or a fraction to hold it still. Use `--screen` for a local recording or screenshot instead. Pass `--to` to create the project with local files. Without `--to` the command emits JSON and the input can be supplied later with `--media screen=app.mp4` at render time.

Bounds follow the source, in the order left, top, width, height. Use fractions by default or supply the original pixel dimensions with `--viewport`. A move fits its entire input before mapping the region into the shot. Repeat `--mark gesture=time` to retime pins, using names from the emitted brief. A zoom or a mask is a visible editing effect. Use a sanitized recording if data must be kept private.

```ts
import { direct, focus, mount } from "./kit/index.ts"
import lift from "./kit/motions/detail-lift.ts"
import year from "./kit/motions/year-sheet.ts"

const plan = focus(lift, {
  over: year, viewport: [1600, 900], target: [304, 540, 224, 90],
  timing: { read: "1.7s" }, fps: 60,
})
const stop = mount(document.querySelector("canvas")!, direct(plan, [lift, year]))
```

For individual gestures use `add` and import helpers from their own modules. For example, `dropIndicator` returns the insertion point for unequal rows. The primitives remain seekable during a reverse or a hold.

## Find the shot

```sh
sodium frames styles "Art Deco" --json
sodium frames find "one word turns into a button" --max 7 --limit 4 --json
sodium frames find --style "Organic & Natural" --limit 5
sodium frames find --layer Transitions --inputs 2 --limit 12
sodium frames find --object --json
sodium frames find --model --limit 30
sodium frames show sea-chart --json
sodium frames list film
sodium frames films --json
```

`find` ranks by intent, inputs and duration. Its moments are in seconds. `show` returns the source record whose samples, poster and cue positions are fractions of the duration. `styles` accepts a family or an individual direction. `films` lists campaign IDs and their input labels. `skill` prints the instructions for agents.

## Bring source into a project

```sh
sodium frames init casa-tufo --media "Roofs=alps.jpg" --to ./casa
sodium frames init kiln-turn --cast dive-timer --pose Surface --turn 4 --scale 1.2
sodium frames init isobar --object watch.glb --to ./diver
sodium frames add playbill through-letter phone-screen --to ./src
sodium frames add casa-tufo --to ./src
sodium frames skill --to ./.agents/skills
```

An initialized project opens directly in `index.html`. Edit `inputs.json`, the brief in `kit/films` and the selected source. Run `npm run preview` or `npm run movie` there. Copying source with `add` writes only the import graph, public runtime, artwork, fonts and notices. For a film it also generates a TypeScript module under `kit/films`. Load `kit/fonts.css` alongside it. `--json` reports exact paths for both commands.

```ts
import { mount } from "./kit/index.ts"
import player from "./kit/motions/button-to-player.ts"

const stop = mount(document.querySelector("canvas")!, player, {
  props: { title: "Watch the tour" },
  files: ["tour.mp4"],
})
// Call stop() on teardown.
```

## Time a cut

```sh
sodium frames brief playbill paper-tear loudhailer --duration 9 --fps 30 --bpm 120 > cut.json
sodium frames inspect cut.json --at 2-cut-4f
sodium frames render cut.json cut.html
sodium frames render cut.json cover.png --at 2-cut
sodium frames render cut.json board.png --board
sodium frames render cut.json vertical.mp4 --ratio 9:16 --no-captions --fps 60
sodium frames render cut.json vertical.vtt
```

One clock accepts seconds, frames, beats and named offsets. See `kit/films/README.md` in the full library. Replace content with `--title`, `--subtitle`, six-digit hex colors under `--ink`, `--paper` and `--accent`, or a JSON object passed with `--props`. A repeatable `--image` sets inputs in order. Use `--media "Name=file"` to bind by name. Null entries keep built-in art. Paths in a props file resolve from the working directory.

Use a PNG, JPEG, WebP, AVIF, MP4 or WebM as a visual input. The picture uses the recording’s time, independent of the cut. The recording is muted. Give a clip its own `takes` entry to direct individual gestures.

## Record a product interaction

```sh
sodium frames shoot http://localhost:5173 --click "#save" --duration 3500 --name "First save" --to ./first-save
sodium frames shoot http://localhost:5173 --hover ".price" --open none --close none --cursor dot --to ./hover
```

`shoot` needs the Sodium CLI, Chromium and FFmpeg. Pick one action from `--click`, `--hover`, `--focus`, `--key` and `--idle`. Width and height default to 1600 × 900. Capture duration is in milliseconds, up to 4000. The camera and cursor are editable. Use `--still-camera` or `--cursor none` to leave them out. The default cut stays on the recorded interface. Choose optional opening, transition and closing modules with `--open`, `--bridge` and `--close`.

With an existing recording, use its report directly.

```sh
sodium frames take click.json --viewport 1600x900 --follow --open button-to-player --bridge paper-tear --close phone-screen > demo.json
sodium frames init demo.json --media screen=recording.mp4 --to ./demo
```

## Export

| Target | Example or behavior |
| --- | --- |
| HTML | A single offline page with local artwork, fonts and sound |
| PNG | Poster by default, or use `--at` or `--board` |
| MP4 | H.264 and stereo AAC. Use `--silent` for picture only. `--cache ./frames-cache` keeps numbered PNG frames and reuses matching frames after an interrupted export |
| GLB | A posed model. `--animate` includes object movement and camera tracks |
| WAV | 48 kHz stereo. Set `--fx 0` for silence on the effects bus |
| MIDI | Editable instrument tracks, using a music rule or a film with music cues |
| VTT, SRT | Timed captions. When no copy is supplied, use the chapter markers |

Use `--ratio 16:9`, `1:1`, `4:5` or `9:16` with an optional `--fit poster`, `cover` or `matte`. Width defaults to 1920 in landscape and 1080 otherwise. A brief can direct a separate camera for each ratio.

HTML, MIDI, WAV and caption files only need Node. To render a still, 3D asset or movie from a standalone project, install `playwright-core` there and set `CHROME_PATH` to a Chromium executable. For video, put FFmpeg with libx264 and AAC on the path or set `FFMPEG_PATH`.

## Write music from your brief

The BGM layer provides individual rules. Define your own motif, root, scale, meter and cuts in seconds. A standalone music rule requires `--plan` for WAV and MIDI.

```sh
sodium frames init cut-accents --to ./percussion
sodium frames render cut-accents drums.mid --plan my-rhythm.json
sodium frames render cut-accents drums.wav --plan my-rhythm.json
sodium frames render kite-launch hits.wav --stem drums
```

Use `--bgm` repeatedly to combine compatible parts with a visual and `--level` to set their gain. Use `--stem` for drums, bass, harmony, melody or texture. The skill and metadata describe the parameters and voices for each rule.

## Resume a long render

```sh
sodium frames render release-day cut.mp4 --fps 60 --cache ./.frames-cache
```

Rerun the command to reuse rendered PNGs. The renderer keys them by the source, assets, frame count, frame rate and dimensions. Leave out `--cache` to stream straight to FFmpeg. An initialized project can set music and effects levels with `init <piece> --bgm cut-accents --level 0.45 --fx 0.82`.
