---
name: sodium-frames
description: Make product films in TypeScript with Sodium Frames. Combine ready-made shots, 3D sculptures, real screen recordings, transitions, your own scenes, sound and music in one film.ts, then preview it or render MP4, PNG, HTML, GLB or captions.
---

# Make a film with Sodium Frames

A film is one `film.ts`. Use `npx sodium-mcp frames`, or `sodium frames` after `npm install -g sodium-mcp`, with Node 22.18 or newer. From a Sodium checkout use `node sodium-mcp/src/cli.ts frames`. In a folder made with `init`, use `node kit/scripts/frames.mjs`. Keep files local unless the user asks to publish.

## Work in this order

1. Name the one change the viewer should see, what they recognize in the first half second and what stays readable at the end.
2. Find pieces and read their words, media names and moments.
3. Copy them into the project and write `film.ts`.
4. Look at a board, fix the film, then render.

```sh
sodium frames find "photo becomes a letter" --inputs 1 --max 7 --limit 3 --json
sodium frames show browser-scroll --json
sodium frames add one-word browser-scroll paper-tear --to .
sodium frames render film.ts board.png --board
sodium frames inspect film.ts --at drop
sodium frames render film.ts film.mp4
```

`sodium frames init release-day` starts from a finished film instead. `films` lists the others.

## Write film.ts

```ts
import { film, scene, shot } from "./kit/index.ts"
import { ease, ground, pill, range, text } from "./kit/draw.ts"
import browserScroll from "./kit/motions/browser-scroll.ts"
import oneWord from "./kit/motions/one-word.ts"
import paperTear from "./kit/transitions/paper-tear.ts"

export default film({
  name: "Launch",
  paper: "#f3f3f1",
  ink: "#161616",
  shots: {
    words: shot(oneWord, { title: "Plan / the week / together.", length: 3 }),
    screen: shot(browserScroll, {
      title: "board.example",
      media: { "Full-page screenshot": "page.png" },
      length: 5,
      enter: { use: paperTear, length: 0.9 },
      pins: { "Start to scroll": "drop" },
    }),
    result: scene(
      (c, t, { paper, ink }) => {
        ground(c, paper)
        pill(c, 120, 400, 1300 * ease(range(t, 0.2, 1.4)), 90, 10, ink)
        text(c, "Done by Friday", 120, 350, 64, ink, { font: "sans", weight: 600 })
      },
      { length: 3 },
    ),
  },
  marks: { drop: "screen+1.5s" },
  sounds: [{ at: "drop", sound: "tick", gain: 0.3 }],
})
```

- Shots follow each other. The key names the shot and marks its cut. `length` is optional for a piece. `enter` centers a transition on the cut.
- Times are seconds (`1.5`), frames (`"24f"`), beats (`"4b"`) or marks (`"drop-6f"`). Inside a shot numbers count from its cut. On the film they count from the start.
- `pins` ties a named moment of a piece to a time and moves its sound too. A list of times holds the moment. `from`, `to` and `frame` choose a part.
- `media` takes a file beside the film, a recording such as `{ file: "tap.mp4", from: 2 }`, another piece, a `shot()` held on one `frame`, `{ capture: "screen" }` or `"@Page"` for an input in the film's own `media`.
- A scene draws on 1600 by 900 from `t` alone. Avoid timers, random numbers and dates.
- `layers`, `captions`, `music` and `formats` belong to the film. Read `kit/shared/film.ts` for every option.
- `object: { use: diveTimer, frame: "Surface" }` places another sculpture on a 3D stage. `find --object` lists stages.
- Wrong words, media names, moments and marks are type errors. Run `npm run check` in an `init` folder, or `tsc`.

In an app, import `./kit/fonts.css` and call `mount(canvas, film)` from `./kit/index.ts`. Call the function it returns on teardown.

## Film the real product

```sh
sodium frames shoot http://localhost:5173 --click "#save" --name "First save" --to ./proof
sodium frames focus detail-lift --screen app.mp4 --viewport 1440x900 --target 86,310,660,168 --to ./detail
sodium frames take report.json --viewport 1600x900 --follow > demo.json
sodium frames init demo.json --media screen=recording.mp4
```

These write `film.json`, the same film as JSON. Every command accepts it. Its shots carry ids, its times all count from the start and `kit/film.schema.json` describes it. `brief playbill paper-tear loudhailer --duration 9` drafts one from pieces in order, `backbone` moves the actions inside one piece and `brief film.ts` prints yours.

## Judge the picture

- Use the product's real name, words and screens. Say which interactions are recorded and which are drawn.
- Pieces come from different periods and keep their own scale. A Swiss sheet fills the frame and a chart stays small.
- Carry a color, shape or gesture from one shot into the next.
- Show a control in context, bring the change forward, then leave time to read the result.
- The film must make sense without sound. Render `--ratio 9:16` when it will be seen on phones and check that nothing important is cropped.

## Music

A rule writes one part from the film's cuts. Add `music: { rules: [cutAccents], level: 0.6 }`, or give `motif`, `progression`, `root` and `scale` for your own material. `find --role drums` lists rules and `show` lists their inputs. `breath-gap` leaves a rest before each cut. `render film.ts part.mid` and `--stem drums` export parts.

## Hand over

Give the user the files they asked for, the folder with `film.ts` and its media, and the command that renders it again. HTML, captions, WAV and MIDI need Node alone. PNG, GLB and MP4 need `playwright-core` and Chromium. MP4 also needs FFmpeg with H.264 and AAC. `--cache dir` resumes a long render.
