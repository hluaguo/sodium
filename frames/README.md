# Sodium Frames

Make product films in TypeScript. A film is one file. It plays in a page, updates while you edit and renders to MP4, PNG, HTML or captions.

[Browse the pieces](https://sodium-ui.dev/frames/) · [Film guide](./kit/README.md) · [Example films](./kit/films/README.md) · [Agent skill](./skills/sodium-frames/SKILL.md)

## Make a film

Use Node 22.18 or newer. In an empty folder, add the pieces you want.

```sh
npm install -g sodium-mcp
sodium frames add one-word browser-scroll paper-tear --to .
```

Save this as `film.ts`.

```ts
import { film, shot } from "./kit/index.ts"
import browserScroll from "./kit/motions/browser-scroll.ts"
import oneWord from "./kit/motions/one-word.ts"
import paperTear from "./kit/transitions/paper-tear.ts"

export default film({
  name: "Launch",
  shots: {
    words: shot(oneWord, { title: "Plan / the week / together.", length: 3 }),
    screen: shot(browserScroll, {
      title: "board.example",
      paper: "#f7c948",
      length: 5,
      enter: { use: paperTear, length: 0.9 },
    }),
    close: shot(oneWord, { title: "Board", length: 2, to: 0.2 }),
  },
  sounds: [{ at: "close", sound: "bell", gain: 0.2 }],
})
```

```sh
sodium frames preview film.ts
sodium frames render film.ts film.mp4
```

The preview prints a local address and follows your edits. To show your own page, put a full-page screenshot beside the film and add `media: { "Full-page screenshot": "page.png" }` to the `screen` shot. MP4 and PNG use Chromium and `npm install playwright-core`. MP4 also uses FFmpeg with libx264 and AAC.

To play the same film in an app, load the fonts and mount it on a canvas.

```ts
import "./kit/fonts.css"
import { mount } from "./kit/index.ts"
import film from "./film.ts"

const stop = mount(document.querySelector("canvas")!, film)
```

Call `stop()` when the canvas leaves the page. The [film guide](./kit/README.md) covers time, media, your own scenes, layers, sound and portrait.

## Start from an example

```sh
sodium frames films
sodium frames init release-day
cd release-day
npm run preview
```

`init` makes a folder with `film.ts`, the source it uses, its artwork, `tsconfig.json` and scripts. Run `npm install` once for `npm run movie` and `npm run check`. It also starts from one piece, your own `film.ts` or a film in JSON.

## Find a piece

```sh
sodium frames find "software timeline" --limit 4
sodium frames show curve-editor
sodium frames styles "Art Nouveau"
```

| Layer | Use it for | Start here |
| --- | --- | --- |
| Primitives | A reusable operation such as a fold, a color separation or a type treatment | [Op Fold](./kit/primitives/op-fold.ts) |
| Sculptures | An object with a rig, light, finish and a physical action | [Kiln Turn](./kit/sculptures/kiln-turn.ts) |
| Motions | One change that an audience can see without narration | [Verb Director](./kit/motions/verb-director.ts) |
| Transitions | A continuous action that joins two pieces of moving artwork | [Through the Letter](./kit/transitions/through-letter.ts) |
| Sequences | A whole story whose parts and timings can be changed | [Film Title](./kit/sequences/film-title.ts) |
| BGM | A rule for writing a musical part from your own timing or motif | [Cut Accents](./kit/bgm/cut-accents.ts) |

## Film the real product

```sh
sodium frames shoot http://localhost:5173 --click "#save" --name "First save" --to ./proof
sodium frames focus detail-lift --screen app.mp4 --viewport 1440x900 --target 86,310,660,168 --to ./detail
sodium frames init kiln-turn --object watch.glb --turn 4 --to ./my-watch
```

`shoot` records one real click with its timing. `focus` moves the camera to a part of a screenshot or recording. `--object` puts your GLB on a stage. The [command guide](./kit/README.md#commands) has the rest.

## Build locally

```sh
pnpm --dir frames dev
pnpm --dir frames build
```

The Sodium site serves the gallery at `/frames/`. The standalone gallery runs on port 4174. From this checkout, `node sodium-mcp/src/cli.ts frames` uses the local kit. Use `pnpm --dir frames posters` to refresh stills after art changes, and `pnpm --dir frames scores` to re-encode the sound of the launch films in [launch.ts](./kit/library/launch.ts). See the [implementation notes](./ARCHITECTURE.md).

Code is MIT licensed. Three.js and the bundled fonts keep their own notices.
