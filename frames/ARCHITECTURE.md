# How Sodium Frames works

A frame is a function of time, props and source media. A brief chooses those inputs. The gallery, a project preview and a movie render all use the same drawing code.

## Source and discovery

[Registry](./kit/registry.ts) collects the modules. Each piece declares its ID and one of six layers, and the registry refuses a file whose folder disagrees with them. The [layer map](./kit/shared/layers.ts) is the only list of folders. The [style index](./kit/collections.ts) names a visual direction, points to real artwork and describes an edit. [Discovery](./kit/shared/search.ts) ranks the installed source by intent, layer, input count, duration, geometry and music role.

[Motion](./kit/shared/frame.ts) defines normalized progress, duration, six samples, defaults, source drawings and sound events. Region-based pieces expose a normalized target and share the screen operation API. A sculpture may provide a Three.js product with a physical mechanism. A sequence can expose a full [FilmPlan](./kit/shared/direct.ts). BGM modules write isolated musical parts from a brief.

## Named moments

The [backbone API](./kit/shared/backbone.ts) names the action boundaries of a piece. It turns those moments into source pins and named film marks. Changing a mark remaps the review frames and the source animation together. A media input can use a clip or a live plate played within that input’s time window. The gallery, `inspect`, `init`, `render` and agent briefs read the `timing` declared on the piece. `fields` lists the props that change the picture, and `splice` holds the props a piece uses when it opens or closes a captured take.

## Direct a control

[Focus](./kit/shared/focus.ts) turns a source-space rectangle and a screen move into an ordinary film brief. Bind a recording, let a second motion play through the move or hold it at a named frame. Screen moves fit the original image before mapping the bounds. An undistorted first frame lets the gallery select a region even while the main view is zoomed.

## One clock for the film

[Film](./kit/shared/film.ts) is the way people write one. `film()` places shots after each other, turns media into named inputs, plates and takes, and compiles to a [FilmPlan](./kit/shared/direct.ts). The JSON commands write the same plan, so both forms share everything below. Each piece is wrapped in `piece()`, which keeps its words, media names, samples and action marks as types.

1. `draft` converts an ordered selection into editable shots. Transitions receive handles from both neighbors. The film clock resolves marks, beat offsets, frame offsets and seconds.
2. `direct` resolves each source by ID and compiles its pins, camera and cue times. The camera follows the shot in both directions. The still on a card can reuse the exact frame of a moving product.
3. A plate can hold one source pose, capture a framed shot at a film instant or keep its own clock across multiple shots. `@name` uses a named visual directly. A supplied input of the same name replaces the built-in illustration. Layers have their own timing, placement, masking and blending.
4. A recording has two clocks. [Take import](./kit/shared/take.ts) binds the input and changes to marks. [Footage](./kit/shared/footage.ts) seeks the source in seconds and keeps the held frames needed by captures. The cursor is redrawn independently.
5. `trace` returns the local shot positions, camera, cursor, layers, captions, active transition and media times at an instant. `present` applies a delivery camera, framing and optional typography. [Captions](./kit/shared/captions.ts) use the final delivery coordinates and export separately.

## Products in three dimensions

[Product](./kit/shared/product.ts) creates a physically lit scene and a perspective camera in one shared WebGL 2 renderer. Static posters keep the gallery inexpensive to browse. The [holder](./kit/shared/insert.ts) fits imported geometry into an articulated group. A shot can also borrow another sculpture’s object at a named pose and render it in the host lighting. The original parent is restored immediately after drawing.

[GLB baking](./kit/shared/bake.ts) samples object and camera transforms and handles changing surface geometry with morph targets. Lighting, sound, illustrated overlays and material animation belong to the film render. See the [Third-party notes](./kit/vendor/README.md) for the local Three.js module and license.

## Sound and interchange

The [sound engine](./kit/shared/sound.ts) synthesizes timed effects and musical cues at 48 kHz. [Music frameworks](./kit/shared/music.ts) derive onsets from the supplied musical brief. Cues carry role, pitch, timing, spatial movement and room send. A film can export individual stems, stereo WAV or [MIDI](./kit/shared/midi.ts). A rule has no packaged soundtrack.

The [browser adapters](./kit/adapters/) mux local media in a supported browser. The [CLI renderer](./kit/scripts/render.mjs) reads a film in TypeScript or JSON. It follows the film's imports, uses the kit beside the film and writes a self-contained page, paints each sample in Chromium and sends frames to FFmpeg. The [preview](./kit/scripts/preview.mjs) rebuilds that page when a file changes. A matching `--cache` folder allows a stopped movie render to reuse finished frames.

## Distribution

The [CLI](./kit/scripts/frames.mjs) runs on your machine. The main site build [publishes](./kit/scripts/release.mjs) the source as one file, with artwork and typefaces as separate files named by hash. `sodium frames` downloads the source once per version, checks its hash and keeps it in the user cache. The [`stock`](./kit/scripts/portable.mjs) step fetches artwork the first time a piece needs it. In this checkout, or with `SODIUM_FRAMES_DIR` set, Sodium uses the local kit and downloads nothing. The browser reads the same registry. A click on Use CLI produces a project-specific command. [Project generation](./kit/scripts/project.mjs) follows relative imports and copies just the needed source, assets, fonts and notices. Captured media is copied alongside the brief. The [agent skill](./skills/sodium-frames/SKILL.md) uses that same source and timing model.

The web and offline galleries have separate builds. The web gallery splits optional modules and artwork. The offline gallery embeds its source, fonts and preview assets. Adjacent `audio` files serve the fast local movie exporter. The build also writes a standalone CLI source tree for local distribution. Campaign MP4s and publishing sheets are generated separately.
