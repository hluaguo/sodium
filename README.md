# Sodium MCP

Sodium MCP gives a coding agent a local Browser Use Chromium session for inspecting a running UI. Each capture includes a timestamped filmstrip, full-size frames on demand, and the ui-sdk state on both sides of the interaction.

## Connect

Install uv and Chrome or Chromium. Start the app you want to inspect. For the Sodium docs, run `pnpm install` and `pnpm dev` in the checkout.

Register this stdio server with your MCP client. Replace the path with the absolute path to your Sodium checkout. uv installs the script's Python dependencies on first use. Set `CHROME_PATH` in the server environment if your browser is installed in a custom location.

```json
{
  "mcpServers": {
    "sodium-mcp": {
      "command": "uv",
      "args": ["run", "--script", "/absolute/path/to/sodium/scripts/sodium-mcp/server.py"]
    }
  }
}
```

The server launches a headless browser with a temporary profile on the first open and releases it when the client disconnects. It uses a fine mouse pointer with hover support at every viewport width, including on hosts without a pointing device. The local session requires no model API key. Each successful `sodium_open` starts a fresh context. Subsequent calls share the page, pointer position and focus until the next open.

## Inspect a button

1. Call `sodium_open` with `{"url":"http://localhost:5173/components/button"}`. Find **Save changes** in the returned snapshot. Each component lists the actions it supports.
2. Call `sodium_capture` with the arguments below, replacing `c1` with the button's live ref. Compare the pointer event with the first visible hover feedback. The trace reports whether the hit target moved.
3. Repeat with `"kind": "click"` and inspect the button's pending state. Use `sodium_frame` with `{"index":2}` to inspect the third image at the original viewport resolution.
4. Edit the component and repeat the same inputs in a fresh context. To check its reduced-motion behavior, open the same URL with `"reduced_motion":true`. Set `width` and `height` to repeat at a different viewport size.

```json
{
  "action": {"kind": "hover", "target": {"by": "ref", "value": "c1"}},
  "duration_ms": 700,
  "frames": 9,
  "playback_rate": 0.5
}
```

| Input | What the agent can inspect |
| --- | --- |
| `hover`, `click`, `focus` | A physical target identified by role and accessible name, live ref, or CSS selector. Set `hold_ms` on a click to inspect its pressed state. |
| `move` | Move the pointer to viewport coordinates `x`, `y` to inspect hover exit. |
| `path` | Move continuously through 2–16 waypoints. Set `duration_ms` for the total traversal time (50–4000 ms). |
| `drag` | Drag from the target's center by `dx`, `dy` CSS pixels. |
| `scroll` | Send a wheel delta with `dy` and optional `dx`. Supply a target to scroll a nested surface. |
| `key` | Send a key or chord such as `Tab`, `Escape` or `Shift+Tab` to the current focus. |
| `type` | Type text into the focused control. Optional `delay_ms` sets the delay per character. |
| `act` | Capture one or more ui-sdk steps, e.g. `{"kind":"act","steps":[{"ref":"Save changes","action":"press"}]}`. Bridge errors and partial results accompany the frames. |
| `sequence` | Record multiple physical and bridge inputs in one continuous capture. Each step can specify a delay. |

For overlapping motion or multi-step workflows, pass a sequence:

```json
{
  "action": {
    "kind": "sequence",
    "steps": [
      {"action": {"kind":"click","target":{"by":"role","role":"button","name":"Rename project","scope":".stage-demo"}}},
      {"delay_ms":300,"action":{"kind":"key","key":"Control+a"}},
      {"action":{"kind":"type","text":"Atlas","delay_ms":35}},
      {"delay_ms":100,"action":{"kind":"key","key":"Escape"}}
    ]
  },
  "watch": "[data-slot='dialog-content']",
  "duration_ms": 500
}
```

Each step resolves its target when reached, so it can interact with controls opened or mounted by an earlier step. The recorder stays active across steps and records their start/end timestamps and nearest frame indices in `actionResult.steps`. `delay_ms` at the step level waits before dispatch. A sequence has up to 12 inputs and a 12-second input budget. Failure stops subsequent inputs and returns the partial result and capture. For sequences, `duration_ms` specifies the minimum recording time after the last step. Use a separate `region` target for component cropping, or omit it to include the entire viewport and portaled overlays.

For cursor-following motion, use a timed path. Without a target, points are viewport CSS pixels. With a target, coordinates are fractions of its initial visible bounds (`0,0` at the top-left, `1,1` at the bottom-right). All resulting coordinates must be inside the viewport. Traversal starts at the first point and interpolates between successive points at approximately 60 inputs per second, subject to browser latency.

```json
{
  "action": {
    "kind": "path",
    "target": {"by":"css","value":".stage-demo [data-tilt-stage]"},
    "points": [{"x":0.15,"y":0.15},{"x":0.85,"y":0.15},{"x":0.85,"y":0.85},{"x":0.15,"y":0.85}],
    "duration_ms": 800
  },
  "region": "target",
  "show_cursor": true,
  "frames": 12,
  "duration_ms": 350
}
```

The capture-level duration is the minimum observation time after the path finishes. Combine a path with a `move` step in a sequence to record the return to rest. `pointerTrace` reports browser-observed position, buttons, hit target, region membership and nearest recorded frame index, including movement outside the region. `show_cursor` adds a marker to filmstrip thumbnails. Full-resolution images and visual comparison use the original captured pixels.

On a page without the ui-sdk bridge, `sodium_open` returns `components: null` and an `ariaSnapshot` string. This accessibility tree lists entries such as `- button "Settings"`, including names supplied by labels and ARIA attributes. Call `sodium_snapshot` after an interaction to see newly opened menus, renamed buttons, or other changes.

To find a control directly, call `sodium_query` with `{"role":"button","name":"sett"}`. Supply either filter or both. The role matches exactly. The name matches a case-insensitive substring unless you set `exact: true`, which requires the full, case-sensitive accessible name. Explicit `role` and `name` searches work on both plain and ui-sdk pages.

```json
{
  "matches": [
    {"role":"button","name":"Settings","count":1,"target":{"by":"role","role":"button","name":"Settings"}}
  ],
  "nextOffset": null
}
```

Pass a unique match's `target` directly to `sodium_capture`. Controls sharing a role and name appear in one row with their count and a null target. To search inside a single demo, add a `scope` CSS selector naming one container. For example, `{"role":"checkbox","name":"Complete Finalize signup flow","scope":".stage-demo"}` selects the Project Board playground. The returned target carries its scope into the capture. An empty `matches` array means the search found nothing. For more than 50 matching pairs, pass `nextOffset` as `offset` with the same filters. On plain pages, `kind` and `text` also work as aliases for `role` and `name`. The `within` and `closed` options apply to bridge queries.

Use the role and name from the tree in any capture action that accepts a `target`. For example, the following capture clicks the button named “Settings”. The role and exact, case-sensitive accessible name must identify one element within the chosen scope.

```json
{
  "action": {"kind": "click", "target": {"by": "role", "role": "button", "name": "Settings"}}
}
```

On a ui-sdk page, use `sodium_snapshot` to refresh refs and `sodium_query` to find components or choices by label, kind or list ref. For your own React or Solid app, expose your development bridge as `window.sodiumAgent` and ui-sdk's `elementOf` from `@ui-sdk/core/observe` as `window.sodiumElementOf` to enable ref-based pointer input. The Sodium docs provide both.

## Read a capture

To inspect one component at a larger scale, set `region: "target"` to crop around the interaction target. For actions without a target, or when the moving surface is larger than the control, supply a separate role, CSS or bridge-ref target as `region`.

```json
{
  "action": {"kind":"hover","target":{"by":"role","role":"button","name":"Settings"}},
  "region": "target",
  "padding": 24,
  "frames": 9,
  "playback_rate": 0.5
}
```

The crop stays at the same viewport coordinates throughout the capture, so movement remains visible. Initial bounds are intersected with enclosing overflow clips. `padding` adds 0–240 CSS pixels around those bounds (default 24). The region must exist and be visible before the action. Choose a larger surrounding region or omit it when an open popup may extend beyond the crop. The report includes `captureRegion` with its viewport coordinates and dimensions, and `sodium_frame` returns the cropped frame at its original resolution. Events, bridge change notifications and animation telemetry are scoped to that element and its descendants, with enclosing scroll events retained. Before/after bridge snapshots retain page context. Use the same region with a pointer move to inspect hover exit.

The recorder subscribes to Chromium's compositor screencast before the interaction. Every delivered image has a browser timestamp on the same time axis as the DOM events and geometry samples. `frames` controls the maximum number of thumbnails in the filmstrip. `recordedFrameTimesMs` lists the retained frames and `filmstripFrameIndices` maps each thumbnail to its recording index. Use `sodium_frame` with `{"index":12,"source":"recording"}` to examine any retained frame at original resolution.

The capture traces CSS transition run, start, end and cancellation events, CSS animation start, iteration, end and cancellation, and Web Animations API progress and play state. CSS lifecycle events include the elapsed animation time and the nearest recorded frame index. Each observed animation also records its own `terminalEvents` (finish, cancel or remove) with nearest frame indices, including when an exiting component is detached from the document. `actionStartedMs` marks input dispatch, and each animation includes sampled progress during transit and its observed terminal state. `preexisting` distinguishes motion already running before the action.

`duration_ms` sets the minimum recording window. By default `wait_for_end` keeps recording newly started finite animations until they finish or the four-second observation limit is reached. Use `wait_for_end: false` for a fixed window. Longer input actions may extend recording. `unfinishedAnimations` identifies finite animations still running or pending when capture ends. Slow browser animations with `playback_rate` for more detail. JavaScript timers, pointer input and wheel scrolling run in real time. Infinite or preexisting motion does not extend the window.

Chromium emits frames when the page paints, and delivery may skip paints under load. The recording retains up to 600 frames or 64 MiB of incoming JPEG data. `discardedFrames` counts received frames discarded by the recorder, including frames without timestamps. Review actual timestamps and lifecycle events to locate motion boundaries.

Telemetry retains up to 600 animation objects, 2400 ordinary/lifecycle events, and 1200 pointer events. `discardedAnimations`, `discardedEvents` and `discardedPointerEvents` report overflow. Settling checks live animations even when the telemetry limit is reached.

`visualMotion` compares consecutive recorded images, including JavaScript-driven motion, scrolling and canvas changes. It reports the first and last detectable visual change and each changed frame's index, timestamp and changed pixel count. Pixels count when any RGB channel changes by more than 12 levels, with at least four changed pixels per frame. These are observed visual differences in the recording, subject to compression, unrelated content updates and frame delivery.

The trace records focus, viewport and nested scroll events, ui-sdk change notifications, animation properties, easing and timing. It samples the physical target's rectangle and computed motion styles on animation frames. Supply a `watch` CSS selector to track another part, such as a dialog that mounts after its trigger is clicked. The full viewport filmstrip includes portaled content.

### Track multiple elements and accessibility state

Use `watches` to name up to eight CSS selectors. Each named track samples its matching element on the same browser animation frames. Missing elements and ambiguous selectors are recorded with `matchCount`, so a track can follow mounting, exiting and replacement. Element IDs link visual samples to DOM events and animation records within the capture.

```json
{
  "action": {"kind":"click","target":{"by":"role","role":"button","name":"Rename project","scope":".stage-demo"}},
  "watches": {
    "panel": "[data-slot='dialog-content']",
    "backdrop": "[data-slot='dialog-backdrop']",
    "trigger": ".stage-demo [data-slot='dialog-trigger']"
  },
  "accessibility": true,
  "save_as": "dialog-before"
}
```

Both the original `samples` and the named `elementTracks` report viewport rectangles, layout dimensions, transforms, opacity, display, visibility, filter, backdrop filter, clip path, border radius, overflow, colors and shadow. Named element samples carry nearest recorded frame indices. Element identity includes explicit ARIA naming references and whether those referenced IDs exist. The element IDs are local to one capture.

Set `accessibility: true` to collect `accessibilityTimeline` from Chromium's computed accessibility tree, including actual accessible names, roles, focus, selection, expanded, checked, pressed, disabled and other exposed states. The first entry contains the initial controls; later entries contain additions, updates and removals. Each sample has start and completion times on the capture's time axis, with a nearest frame index. Sampling runs approximately every 100 ms and retains up to 400 controls per sample, prioritizing focus and active state. `domStateChanges` records observed ARIA and native attribute mutations in the region, alongside existing focus events. A mutation's time is its observation time. This provides additional detail between accessibility tree samples.

### Compare design iterations

Set `save_as` on both captures, using the same URL, viewport, input sequence and watches. Saved captures survive `sodium_open`, so you can reload after a source edit or repeat with a different reduced-motion preference.

```json
{"baseline":"dialog-before","candidate":"dialog-after","frames":6}
```

Call `sodium_compare` with those names. The tool returns measurements and deltas, configuration differences, per-watch geometry/property summaries, observed dialog names and focus changes when accessibility sampling is enabled, and paired images aligned by elapsed time from input dispatch. Each pair identifies the actual recording frame indices and timestamps, including when the requested time is outside a recording's range. Supply `at_ms: [0, 80, 160, 240, 400]` to compare specific elapsed times. Visual pixel changes may include other activity in the captured area. Interpretation depends on the intended interaction.

Retrieve an original image from either capture using `sodium_frame` with `{"capture":"dialog-before","source":"recording","index":10}`. The server retains the four most recent named captures in memory. A fifth name evicts the oldest and reports `evictedCapture`. Reusing a name replaces it. Captures are released when the MCP server exits.

Review findings point to measured hit-target movement on hover, animated layout properties and spatial animations under reduced motion. Page-wide animation observations can include other moving components. Use the target and timestamp to identify the relevant frames.


## Audit the Sodium catalog locally

From the Sodium checkout, build the docs and run the catalog recorder:

```bash
pnpm build
node tests/mcp/catalog.ts
# Or limit the sweep to named registry items:
node tests/mcp/catalog.ts dynamic-island tree scroll-scene
```

The recorder discovers the canonical playground's actions and captures each demo through the MCP in both normal and reduced-motion contexts. It saves a JSON trace and JPEG filmstrip for each case under `tests/results/mcp-catalog/`, plus a summary. This is a representative interaction sweep, not a visual acceptance verdict: inspect the relevant frames, distinguish intentional disclosure height transitions from unwanted reflow, and follow up with physical pointer/keyboard sequences and named watches where needed.

With a docs site running, replay the focused no-ghosting, row-overlap, and reduced-motion regressions:

```bash
uv run --script tests/mcp/refinements.py http://127.0.0.1:5173 1280
uv run --script tests/mcp/refinements.py http://127.0.0.1:5173 390
```
