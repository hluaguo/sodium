# Sodium Frames

A library of editable pieces for product films, from a 1499 book page to a search box that answers in place. Each piece has its own typeface, palette and scale. Zoom into a real app recording, print a poster or fit a Three.js sculpture to a turntable. Direct the shot with TypeScript, JSON or the Sodium CLI.

[Browse Frames](https://sodium-ui.dev/frames/) · [Direct a film](./kit/films/README.md) · [Agent skill](./skills/sodium-frames/SKILL.md) · [Launch copy](./launch/posts.mjs)

## Start in the terminal

With Node 22.18 or later, run this from any folder. The command downloads the kit and the artwork it needs.

```sh
npx sodium-mcp frames init release-day
```

Open `release-day/index.html`. A command goes out on an amber terminal, a thousand servers change over and a station board announces the version. Edit `half` in `release-day/kit/films/release-day.json`, then run `npm run preview` from the new folder. The camera, edit and cue all follow the new mark.

Run `npm install -g sodium-mcp` to use the shorter `sodium` command below, or write `npx sodium-mcp` in its place. From this checkout, `node sodium-mcp/src/cli.ts frames` uses the local kit. The standalone kit runs `node kit/scripts/frames.mjs` in place of `sodium frames`. Set `SODIUM_FRAMES_DIR` when the kit lives outside the checkout.

```sh
sodium frames films
sodium frames find "software timeline" --limit 4 --json
sodium frames show curve-editor
sodium frames add curve-editor two-cursors detail-lift --to ./src
sodium frames skill --to ./.agents/skills
```

`add` brings selected modules, fonts, local artwork and dependencies to `src/kit`. Load `src/kit/fonts.css`. `init` creates a self-contained working folder with an editable brief, source, media, schema, captions, preview and regeneration commands. Both preserve existing edits.

## Named moments

Pieces name the action behind each edit. Open **Action marks** below a player, select a gesture and share the link. The same name works in a brief, a still and the CLI. The [timing guide](./kit/README.md#direct-a-product-cut) lists the pieces and their handoffs.

```sh
sodium frames backbone --json
sodium frames inspect tide-curve --at high
sodium frames backbone verb-director --fill Trace=curve-editor --mark revolve=36f --to ./wheel
sodium frames init casa-tufo --title "Casa Luna" --media House=steps.jpg
```

[Casa Tufo](./kit/films/casa-tufo.json) shows three photographs full frame, then again inside its last sentence. Change `House`, `Roofs` or `Room` once.

## Direct a software feature

The [software set](./dist/open.html#/?set=software) covers prompts, cursors, curves, players and rollouts. In the gallery, open [Detail Lift](./dist/open.html#/detail-lift), choose a screenshot or clip and drag around your control under **Screen region**. Copy the command to use the same region in a local project.

```sh
sodium frames focus --json
sodium frames focus detail-lift --over year-sheet --target 0.19,0.6,0.14,0.1 --mark read=1.7s --to ./year
sodium frames focus focus-push --screen app.mp4 --viewport 1440x900 --target 90,320,1200,140 --to ./read
```

`focus` takes the left, top, width and height of a target. Supply `--viewport` for pixels, or omit it for fractions. The full recording stays in frame before the move. Use `--at poster` with `--over` to freeze the source. Without `--to` the command prints the editable brief. The [CLI guide](./kit/README.md) shows the equivalent TypeScript.

## Six layers

| Layer | Use it for | Start here |
| --- | --- | --- |
| Primitives | A reusable operation such as a fold, a color separation or a type treatment | [Op Fold](./kit/primitives/op-fold.ts) |
| Sculptures | An object with a rig, light, finish and a physical action | [Kiln Turn](./kit/sculptures/kiln-turn.ts) |
| Motions | One change that an audience can see without narration | [Verb Director](./kit/motions/verb-director.ts) |
| Transitions | A continuous action that joins two pieces of moving artwork | [Through the Letter](./kit/transitions/through-letter.ts) |
| Sequences | A whole story whose parts and timings can be changed | [Film Title](./kit/sequences/film-title.ts) |
| BGM | A rule for writing a musical part from your own timing or motif | [Cut Accents](./kit/bgm/cut-accents.ts) |

The [style index](./kit/collections.ts) groups 100 directions into 20 families. A style has an example piece, a concrete edit to try and compatible artwork. Use `sodium frames styles "Art Nouveau"` to read a direction or `sodium frames find --style "Print & Editorial" --json` to shortlist pieces.

## Use the actual product

```sh
sodium frames shoot http://localhost:5173 --click "#save" --name "First save" --to ./proof
sodium frames render proof/kit/films/first-save.json proof.mp4 --media screen=proof/media/01.mp4
```

`shoot` records the selected interaction in Chromium and uses its event times, cursor and screen video to build an edit. The camera follows the target. Use `--still-camera` to lock it. The project includes the silent recording. The default cut stays on the recorded app. Add an opening, transition and ending with `--open button-to-player --bridge paper-tear --close phone-screen`. Use `take` when you already have a Sodium capture report.

## Work in three dimensions

```sh
sodium frames find --model --limit 30
sodium frames find --object
sodium frames init isobar
sodium frames init kiln-turn --cast dive-timer --pose Surface --turn 4 --scale 1.2
sodium frames init kiln-turn --object watch.glb --turn 4 --scale 1.2 --to ./my-watch
sodium frames render dive-timer mechanism.glb --animate
```

`--model` finds editable Three.js sculptures. `--object` finds stages that accept your own GLB. In [Isobar](./kit/films/isobar.json), a shot’s `object` puts a watch on another piece’s turntable. A supplied self-contained GLB takes precedence. See the [model notes](./kit/vendor/README.md) for the interchange details.

## For a coding agent

```sh
sodium frames brief playbill paper-tear loudhailer --duration 9 > launch.json
sodium frames inspect launch.json --at 2-cut
sodium frames render launch.json board.png --board
sodium frames init launch.json --to ./first-cut
```

Read the [TypeScript entry](./kit/index.ts), [schema](./kit/film.schema.json), [CLI guide](./kit/README.md) and [implementation notes](./ARCHITECTURE.md). The CLI and gallery use the same frames, pins, plates, props and sound cues.

## Build locally

```sh
pnpm --dir frames dev
pnpm --dir frames build
pnpm --dir frames launch
```

The main Sodium site serves the gallery at `/frames/`. The standalone dev gallery runs on port 4174. Its build writes the web gallery, [offline page](./dist/open.html), `registry.json` and standalone kit under `dist/cli`. The launch command renders the [campaigns](./launch/posts.mjs) into `dist/launch`. Use `pnpm --dir frames posters` to refresh the poster and film stills after art changes. These commands create local files. The main site build publishes the kit under `/frames/cli/` for the Sodium CLI.

The checkout uses the workspace’s Playwright Core and fonts. PNGs, GLBs and MP4s use Chromium. MP4s and the gallery’s audio cache also need FFmpeg. Code is MIT licensed. Three.js and the bundled fonts retain their respective notices.
