# Film guide

A film is one TypeScript file that exports `film({ ... })`. Import `film`, `shot`, `scene`, `layer` and `mount` from `./kit/index.ts`, and each piece from its own file.

## Shots

```ts
import { film, shot } from "./kit/index.ts"
import loudhailer from "./kit/motions/loudhailer.ts"
import playbill from "./kit/motions/playbill.ts"
import paperTear from "./kit/transitions/paper-tear.ts"

export default film({
  name: "Night Market",
  shots: {
    bill: shot(playbill, {
      title: "Night Market",
      subtitle: "Saturday 9 May",
      length: 5,
      pins: { "Drop the headline": 1.5 },
    }),
    shout: shot(loudhailer, {
      title: "TONIGHT",
      length: 4,
      enter: { use: paperTear, length: "24f" },
    }),
  },
  marks: { loud: "shout+1s" },
  sounds: [{ at: "loud", sound: "impact", gain: 0.2 }],
})
```

Shots play one after the other. The key is the shot's name and also a mark at its cut. Leave out `length` to use the piece's own duration. TypeScript checks the words, media names, moments and marks. `sodium frames show playbill` lists them.

| Option | What it does |
| --- | --- |
| `title`, `subtitle`, `paper`, `ink`, `accent` | The piece's words and colors. `"$title"` takes the film's own value |
| `length` | How long the shot lasts |
| `at` | Locks the cut to a mark. Leave `length` out of the shot before it |
| `enter` | A transition across the cut, centered on it. It never shortens the film |
| `from`, `to`, `frame` | Play part of the piece, or hold one moment |
| `pins` | Ties a moment in the piece to a time. A list of times holds it |
| `media` | Fills the piece's picture slots |
| `camera`, `cursor` | Moves over the shot |
| `object` | Puts another sculpture on a 3D stage |
| `gain` | Level of the piece's own sounds |

## Time

| Write | Means |
| --- | --- |
| `1.5` or `"1.5s"` | Seconds |
| `"24f"` | Frames, at the film's `fps` (30 unless set) |
| `"4b"` | Beats, at the film's `bpm` (120 unless set) |
| `"loud"` | A mark or a shot's cut |
| `"loud-6f"` | An offset from it |

Inside a shot, numbers count from its cut. On the film, in `marks`, `sounds`, `captions` and `layers`, they count from the start. A name means the same moment everywhere.

## Pictures and recordings

```ts
import { film, shot } from "./kit/index.ts"
import browserScroll from "./kit/motions/browser-scroll.ts"
import phoneScreen from "./kit/motions/phone-screen.ts"

export default film({
  name: "Tour",
  media: { Page: "page.png" },
  shots: {
    page: shot(browserScroll, { media: { "Full-page screenshot": "@Page" }, length: 5 }),
    phone: shot(phoneScreen, { media: { "Phone recording": { file: "tap.mp4", from: 2 } }, length: 3 }),
    photo: shot("team.jpg", { length: 2, camera: [{ at: 0, zoom: 1 }, { at: 2, zoom: 1.1 }] }),
  },
})
```

A media slot takes a file, a recording with `from`, `to` and `pins`, another piece, a `shot()` held on one `frame`, or `{ capture: "page" }` for a picture of an earlier shot. A recording starts when its shot appears and plays without sound. Names under the film's `media` can be used in several shots as `"@Page"` and replaced from the command line with `--media Page=other.png`.

File names start from the film's folder in the CLI and from the page's address in a browser. In an app with a bundler, write `new URL("./page.png", import.meta.url)`, which works in both.

## Your own scene

```ts
import { film, scene } from "./kit/index.ts"
import { ease, ground, pill, range, text } from "./kit/draw.ts"

export default film({
  name: "Growth",
  paper: "#f3f3f1",
  ink: "#161616",
  shots: {
    bar: scene(
      (c, t, { paper, ink }) => {
        ground(c, paper)
        pill(c, 120, 400, 1300 * ease(range(t, 0.5, 2)), 90, 10, ink)
        text(c, "Orders this week", 120, 350, 48, ink, { font: "sans", weight: 600 })
      },
      { length: 4 },
    ),
  },
})
```

A scene is a function of the canvas and the seconds since its cut. It draws on 1600 by 900 at any output size. The third argument has `length`, `progress`, `media` and the film's words and colors. It also has `span`, the width in view. That is 1600 in landscape and 506 in a `9:16` render with the `cover` fit, centered on 800, so a scene can lay itself out again for phones. The film may import your own TypeScript and JSON files. Draw from `t` alone, without timers or random numbers, so every render is the same.

## Layers, captions, music and shape

```ts
layers: { note: layer(shot(oneWord, { title: "New", length: 2 }), { at: "loud", x: 0.8, y: 0.2, width: 0.25 }) },
captions: [{ at: "bill", until: "shout-6f", text: "Forty stalls on the old pier." }],
music: { rules: [cutAccents], level: 0.6 },
formats: { "9:16": { fit: "poster", type: "condensed", title: "$title" } },
```

A layer keeps the same options as a shot and sits above the cuts. `poses` move it over time. Music rules listen to the cuts and pins. `formats` direct portrait and square, with `poster` for the whole frame and a title, `cover` for a crop and `matte` for a soft surround.

## Play it

```ts
const stop = mount(canvas, film, { ratio: "9:16", loop: false })
```

The first click plays with sound. The canvas works with the keyboard and stays still when the reader prefers reduced motion. Load `kit/fonts.css` once.

`film.time("loud")` gives a mark in seconds. `film.trace("loud")` lists what is on screen there. For more control, `kit/player.ts` has `playback`, `paint`, `present`, `contactSheet` and `subtitles`.

## JSON

`film.plan` is the same film as JSON, for tools and agents. `sodium frames brief film.ts` prints it and every command accepts a `film.json` with this [schema](./film.schema.json). `kit/plan.ts` has `direct`, which plays that JSON, and `draft`, `backbone`, `focus` and `fromCapture`, which write it. In JSON all times count from the start of the film. A film with its own scenes stays in TypeScript.

## Commands

`sodium frames` comes from `npm install -g sodium-mcp`. In a folder made with `init`, `node kit/scripts/frames.mjs` does the same with your edited source.

| Command | Use |
| --- | --- |
| `find`, `list`, `show`, `styles`, `films` | Choose pieces. Add `--json` for tools |
| `add <pieces> --to dir` | Copy pieces, `film()` and fonts into a project |
| `init <film or piece> --to dir` | Start a folder with a film |
| `preview <film>` | Watch the film while you edit. `--port` changes the address |
| `inspect <film> --at mark` | See what is on screen at a moment |
| `render <film> <file>` | Write the file named by its extension |
| `brief <pieces>` | Draft a film in JSON from pieces in order |
| `backbone <piece>` | Move the actions inside one piece, as JSON |
| `focus <move>` | Bring one part of a screen forward, as JSON |
| `shoot <url>`, `take <report>` | Film a real click |

```sh
sodium frames focus detail-lift --screen app.mp4 --viewport 1440x900 --target 86,310,660,168 --to ./detail
sodium frames backbone verb-director --fill Trace=curve-editor --mark revolve=36f --to ./wheel
sodium frames shoot http://localhost:5173 --click "#save" --name "First save" --to ./first-save
```

`focus` takes left, top, width and height, in pixels with `--viewport` or in fractions without it. `shoot` accepts one of `--click`, `--hover`, `--focus`, `--key` and `--idle`, and records for up to 4000 ms.

## Render

| File | Notes |
| --- | --- |
| `.mp4` | H.264 and stereo AAC. `--silent` leaves out sound. `--cache dir` resumes a stopped render |
| `.png` | The poster, a moment with `--at`, or six frames with `--board` |
| `.html` | One offline page with its artwork, fonts and sound |
| `.wav`, `.mid` | The score. `--stem drums` writes one part |
| `.vtt`, `.srt` | Captions |
| `.glb` | One 3D piece. `--animate` includes its movement |

Add `--ratio 9:16`, `4:5` or `1:1`, `--width`, `--fps` or `--no-captions`. `--title`, `--subtitle`, `--ink`, `--paper`, `--accent` and `--media` change the film for one render. `--props file.json` holds the same values.

HTML, WAV, MIDI and captions need Node alone. PNG, GLB and MP4 use `playwright-core` and Chromium, found at `CHROME_PATH`. MP4 also uses FFmpeg with libx264 and AAC, on the path or at `FFMPEG_PATH`.

## Music from your own timing

A BGM rule writes one part from a tempo, cuts and scale. Used alone it needs a plan with your material.

```sh
sodium frames init cut-accents --to ./percussion
sodium frames render cut-accents drums.wav --plan my-rhythm.json
```
