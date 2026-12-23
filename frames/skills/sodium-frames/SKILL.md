---
name: sodium-frames
description: Direct editable product films with Sodium Frames. Find and combine shots, style references, 3D sculptures, real screen interactions, motion transitions, typography and generative music rules. Inspect a moment or render a board, video, GLB or captions.
---

# Direct a film with Sodium Frames

Name the action and its visible result before choosing artwork. Decide what the viewer will recognize in the first half second and what should remain legible in the last one. Use the product’s actual name, promise, copy and media. Keep simulated actions distinguishable from recorded interactions.

## Choose the command

Use `npx sodium-mcp frames`, or `sodium frames` after `npm install -g sodium-mcp`. The first run downloads the kit. From a Sodium checkout the equivalent is `node sodium-mcp/src/cli.ts frames`. Inside an initialized project use `node kit/scripts/frames.mjs` to work with the edited source. Use Node 22.18 or newer. Keep files local unless the user asks to publish.

```sh
sodium frames films --json
sodium frames find "photo becomes a letter" --inputs 1 --max 7 --limit 3 --json
sodium frames styles "Risograph" --json
sodium frames show sea-chart --json
```

Read a short list. `find` returns moments in seconds. `show` returns original normalized samples, available props, media labels and source paths. In the full kit, `find --model` returns Three.js sculptures and `find --object` returns scenes with replaceable products. Pieces come from different periods and keep their own scale. A Swiss sheet fills the frame, a chart or a letter stays small. Keep that scale when you change the words. Carry a color, shape, prop or gesture from one shot into the next. Give different campaigns distinct lettering, materials, lighting and pace.

## Work from a gesture

For product demos or a reference edit, use `sodium frames backbone --json` to inspect the installed action timings. Choose the mechanism the viewer should recognize. Match the source cadence, then supply original product artwork and copy. Prefer the named action over the nearest poster. Keep separate clocks for recording, picture and score. Check `takes` to see which recording starts at each mark.

```sh
sodium frames inspect button-to-player --at open
sodium frames backbone tide-curve --mark high=5s > chart.json
sodium frames backbone verb-director --mark revolve=36f --fill Trace=curve-editor --to ./wheel
sodium frames backbone before-after --to ./grade
sodium frames render chart.json point.png --at high
```

For a full example, run `sodium frames init casa-tufo`. Its House, Roofs and Room inputs appear full frame and again inside the last sentence. For a pause before a reveal, supply the cut times to `breath-gap`. It leaves 703 ms clear in its own part at 120 BPM. Use `cut-ratchet` to compress drum intervals between cuts. Supply the musical material yourself.

## Direct a software change

Start with `sodium frames focus --json` to see screen moves. Show the control in context, briefly isolate the change and leave time to read the outcome. Identify the bounds in the source screenshot as left, top, width and height. Supply `--viewport` for source pixels or omit it for fractions.

```sh
sodium frames focus detail-lift --over year-sheet --target 0.19,0.6,0.14,0.1 --mark read=1.7s > motion.json
sodium frames inspect motion.json --at read
sodium frames focus focus-push --screen app.mp4 --target 65,185,1100,185 --viewport 1440x900 --to ./demo
```

Use `--over` to keep a source piece moving. Add `--at poster` or a named source gesture for a still. For an actual product bind a screenshot or recording. `--screen` copies it into the new project. Without `--to`, leave out the file and pass `--media screen=app.mp4` at render time. Pass `--at` a named frame when the source should hold still.

## Choose your starting point

- To adapt a campaign, run `sodium frames init release-day`, then open the project brief in `kit/films`. See `casa-tufo` for shared pictures, `night-market` for a transition between moving shots, `kite-launch` for music and `isobar` for 3D composition.
- To use a piece in an app, run `sodium frames add playbill paper-tear --to ./src`. Load `./kit/fonts.css` and call `mount` from `./kit/index.ts`. Dispose of the mount on teardown. A film JSON path also works with `add`.
- To capture a local feature, run `sodium frames shoot http://localhost:5173 --click "#save" --name "First save" --to ./proof` with the actual URL and selector. The command uses the local Sodium CLI, Chromium and FFmpeg. A captured video is silent. Art direction, cursor movement, camera moves and sound are separate.
- With a report from `sodium capture`, use `sodium frames take report.json --viewport 1600x900 --follow --open button-to-player --bridge paper-tear --close phone-screen > demo.json`. Bind the recording with `sodium frames init demo.json --media screen=recording.mp4`.
- For a fresh cut use an ordered group of installed pieces. A transition between two pictures receives both moving frames.

```sh
sodium frames brief playbill paper-tear loudhailer --duration 9 --fps 30 > launch.json
sodium frames inspect launch.json --at 2-cut
sodium frames init launch.json --to ./first-cut
```

## Shape the edit

1. Set `fps`, `bpm`, `duration` and `marks`. Use seconds, frame counts like `45f`, beat counts like `3b` or offsets like `press+2b`. Give the initial shot `at: 0`. A later shot’s `at` is the center of its incoming transition. Keep half the transition length available on each side.
2. Pin a named sample in the source to the gesture. A pin such as `{ "frame": "Drop the headline", "on": "headline" }` also retimes its product sound. Hold or reverse by repeating or reversing the source positions. Give the viewer a moment to read the consequence.
3. Bind `$title`, `$subtitle`, `$ink`, `$paper` and `$accent` where the shared identity belongs. Use `media` names in `images`. Use `--media "Photo=picture.jpg"` for a named input. A supplied file can replace a plate of the same name.
4. Let a `plate` capture a framed shot at a specific instant, freeze a source sample or use `play` to keep a separate moving clock. Refer to it or an input as `@name`. In `layers`, use poses and optional masks to carry a subject across the edit. See the installed `kit/film.schema.json`.
5. Start with `sodium frames init kiln-turn --cast dive-timer --pose Surface --turn 4 --scale 1.2`. In a compatible shot, use `"object": { "use": "dive-timer", "frame": "Surface", "turn": 4, "scale": 1.2 }` to move an existing sculpture into the light. Set `to` to run through a second pose. Use `--object model.glb` for a local GLB with embedded textures. In a film with several holders, name each one with `--object piece-id=product.glb`.
6. Focus the camera on the changing control. `zoom: 1` shows the full frame. A focus is a normalized pair. Give portrait and square their own `formats` if a crop would hide a gesture. Write captions on the same named marks and leave room for them.
7. Keep the product understandable when muted. Use its physical sounds to time the cut. If the edit needs music, choose rules by stem, then write the product’s own timing, motif and instrumentation.

## Music is a framework

Build a rule from a brief with `duration` in seconds, `bpm`, `cuts`, `root` as a MIDI note, ascending semitone offsets in `scale`, and zero-based scale degrees for `motif` and `progression`. Use `seed` for repeatable variations. Use `meter`, `swing`, `pulses` and `density` where appropriate. Read the rule’s accepted voices before choosing an instrument. Leave unused parts out.

```sh
sodium frames find --role drums --json
sodium frames render cut-accents part.mid --plan my-rhythm.json
sodium frames render cut-accents part.wav --plan my-rhythm.json
```

A standalone rule needs the user’s plan for audio export. A film’s `music.rules` may use named cut marks. Export `--stem drums` or another active stem to continue a part in a DAW.

## Hand over the work

```sh
sodium frames inspect launch.json --at 2-cut-4f
sodium frames render launch.json board.png --board
sodium frames render launch.json cover.png --at 2-cut
sodium frames render launch.json preview.html
sodium frames render launch.json film.mp4 --fps 60 --no-captions
sodium frames render launch.json film.srt
```

Read the board as a sequence. Watch the contact frame, the result and the phone-size crop. A trace exposes both local times during the overlap, the active layer poses and recording clocks. Refine the editable brief before the final render.

HTML, text captions, WAV and MIDI run in Node. A still, GLB or movie uses Playwright Core and Chromium. MP4 also uses FFmpeg with H.264 and AAC. Use `--cache` with a folder to resume a long render. In an initialized project, `npm run preview` rebuilds `index.html` and `npm run movie` renders the current edit.

Give the user the requested outputs, working project path, brief, inputs and an exact CLI command for repeating the export. Identify illustrated and recorded interactions accurately.
