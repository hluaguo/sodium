# Sodium MCP

**Record UI interactions frame by frame from your coding agent.** A button jumps when you hover. A dialog clips on mobile. Give Sodium MCP the page and the interaction, and your agent can bring back a timestamped filmstrip, inspect the frame where the layout changes, and replay the same input after a fix.

**One click, nine frames.** In [Slat Reveal](https://sodium-ui.dev/components/slat-reveal), the **Swap image** button turns eight horizontal slats to reveal a wave. Read the frames from left to right. At 322 ms, the top slats show the wave while the orbital drawing is still visible below.

[![Nine timestamped frames from before the click to 1039 ms afterward, showing the wave appearing one slat at a time.](https://raw.githubusercontent.com/hluaguo/sodium/2159323e9b3e9093c4d03a0de1de5bcc574ebd9f/docs/images/slat-reveal-frames.webp)](https://sodium-ui.dev/components/slat-reveal)

[Compare the default and reduced-motion frames](https://raw.githubusercontent.com/hluaguo/sodium/2159323e9b3e9093c4d03a0de1de5bcc574ebd9f/docs/images/slat-reveal-comparison.png).

It runs in local Chromium and works across web frameworks. On pages with the UI SDK agent bridge, your agent can also find controls by accessible name, read their state changes, and look up the matching Sodium component.

## Run from the terminal

Use Node.js 22.18 or later. Each browser and registry command prints one compact JSON report and exits without loading MCP tool definitions into your agent’s context. After `npm install -g sodium-mcp`, you can use `sodium` in place of `npx sodium-mcp`. Run `npx sodium-mcp --help` for all options.

```sh
npx sodium-mcp components "copy to clipboard" --framework react --limit 5
npx sodium-mcp components --name copy-button --source example --framework react
npx sodium-mcp components "spreadsheet" --recipe

url=http://localhost:5173
npx sodium-mcp inspect "$url" --viewports 360,768,1280 --a11y --fail-on-findings
npx sodium-mcp capture "$url" --click '#save' --region target --out save.jpg
npx sodium-mcp capture "$url/blocks/product-configurator" --click '[data-tessel-door="1"]' \
  --region '[data-tessel-shelf]' --width 1440 --height 1080 --duration 1100 --video door.mp4 --out door.jpg
npx sodium-mcp compare --url "$url" --click '#save' --reduced-motion-candidate --diff --out motion.jpg
```

- `components` (alias `find`) reads the registry without Chromium. Set `SODIUM_REGISTRY_URL` to a local mirror to work offline. Pass `--recipe SLUG` to read a recipe.
- `inspect` skips screenshots unless you pass `--out page.jpg`. Add `--a11y` for accessibility checks. With `--fail-on-findings`, a positive layout or accessibility total at any width returns exit code 2 and keeps the JSON report. Command errors exit 1.
- `capture` records a click, hover, focus, keypress or idle motion. Replace `#save` with a unique CSS selector. Use `--out` to save the filmstrip JPEG.
- `capture --video FILE.mp4` requires `ffmpeg` with `libx264` on your `PATH`. It exports the retained Chromium recording as silent H.264 at 60 fps, repeating frames between screencast timestamps and holding the final state through the end of capture. The JSON report lists the zero-based source index for each encoded tick in `videoFrameIndices`. Each tick uses the latest observation at or before it, starting with the first frame. `omittedVideoFrames` lists each observation that received no ticks as `{frameIndex, ms}`, or `[]` if all appeared. These observations reached the recorder and are separate from `discardedFrames`. `--region` crops both outputs. If the requested crop fails, the command exits 1 with `cropBlocked: true` and writes neither file. `--frames` and `--show-cursor` affect the filmstrip only. When using `--video`, choose new, separate paths for the MP4 and optional `--out` JPEG.
- `compare` repeats the input in fresh browser contexts and reports `visualDiff`, `measurements` and `framePairs`. Use two positional URLs for different builds, or the single-URL form above for reduced motion. Add `--diff` to highlight changes on the JPEG sheet saved by `--out`.

Browser commands need local Chrome or Chromium. Running `sodium-mcp` without a command or with `serve` starts the stdio server.

### Add source to a project

```sh
npx sodium-mcp add copy-button curve-editor
npx sodium-mcp add dialog --plan
npx sodium-mcp add sign-in --framework react --tokens tailwind --to ./app
npx sodium-mcp add frame:split-flap
```

`add` takes names from the [library](https://sodium-ui.dev/library), for components, blocks, templates, primitives and frames alike. It copies each item and its dependencies into `./src`, or the folder set by `--to`. It reads the framework and token system from your project when it can. Files you have edited stay as they are unless you pass `--overwrite`. Copied files import each other by relative path, so a new app needs no `@/` alias. In a Solid app built with Vite, it adds one `optimizeDeps` line to `vite.config.ts` that keeps a single copy of UI SDK in development. It then prints the npm packages to install and where to import the theme, and leaves both to you. Use the full ID, such as `component:split-flap`, when two items share a name. `--json` returns the same report for an agent.

Primitives that need no npm packages, such as `cubic-bezier`, `clipboard` and `flick`, install into any TypeScript project without `--framework`. Pass `--plan` (or `--dry-run`) to list every change without writing. If a file you already have lacks a name the new files import, `add` writes nothing, names the missing exports and exits with code 1. Use `--to` with a separate folder to keep both copies. It also reports packages that `package.json` holds at an older or newer version than the files need. The JSON report has `conflicts`, `versions`, the registry `revision`, and `files` with a `status` and SHA-256 `sha256` for each file. `framework` is null when a primitive needs none and none was detected. `--plan` does not cover frames.

### Direct a product film

The `frames` subcommand can find a shot, copy its TypeScript into an app, or turn a recorded click into an editable film. The first run downloads the Frames source (about 0.5 MB compressed) from sodium-ui.dev into your cache folder and checks its hash. Artwork and typefaces follow when a piece needs them. The CLI looks for a newer kit every ten minutes at most and works offline with the saved one. Set `SODIUM_FRAMES_DIR` to use your own kit directory.

```sh
sodium frames find "paper" --limit 3 --json
sodium frames add playbill paper-tear --to ./src
sodium frames init release-day
sodium frames focus detail-lift --over year-sheet --target 0.19,0.6,0.14,0.1 --to ./year
sodium capture "$url" --click '#save' --width 1600 --height 900 --video screen.mp4 > click.json
sodium frames take click.json --viewport 1600x900 --open button-to-player --close phone-screen > film.json
sodium frames init film.json --media screen=screen.mp4 --to ./first-cut
```

Open `first-cut/index.html` locally. The film brief and the capture travel together in that folder. Use `sodium frames --help` for the available commands.

## Connect

Use Node.js 22.18 or later. Browser tools also need Chrome or Chromium. Run the command for your client or copy the JSON into its stdio configuration.

**Claude Code**

```sh
claude mcp add sodium-mcp -- npx -y sodium-mcp@0.4.0
```

**Codex**

```sh
codex mcp add sodium-mcp -- npx -y sodium-mcp@0.4.0
```

**Stdio JSON**

```json
{
  "mcpServers": {
    "sodium-mcp": {
      "command": "npx",
      "args": ["-y", "sodium-mcp@0.4.0"]
    }
  }
}
```

By default, `--tools=all` exposes all 11 tools. To reduce the context sent to your agent, append `--tools=browser` for the 10 browser tools or `--tools=registry` for `sodium_components` alone. Registry mode skips loading the browser tools, Playwright and the canvas library. In JSON, add the flag as the last entry in `args`. The flag overrides `SODIUM_MCP_TOOLS`. Live registry checks need `all` so you can open a page first.

**Try a first recording.** Give your agent this prompt:

> Open https://sodium-ui.dev/components/slat-reveal and record a click on “Swap image”. Show me nine timestamped frames, from before the click through the final image. Include the middle of the transition so I can see how the slats turn.

To try it on your own app, use your local development URL. To find an installable component, ask your agent to search the [Sodium registry](https://sodium-ui.dev/components).

### Agent skills

To find and fix janky transitions in your own project, use `npx skills add hluaguo/sodium --skill review-motion`. Install the terminal workflow with `npx skills add hluaguo/sodium --skill sodium-cli`. To turn real interactions into a product video, use `npx skills add hluaguo/sodium --skill sodium-motion`. For a connected MCP client, use `npx skills add hluaguo/sodium --skill sodium-mcp` and configure the server above. The [skills guide](https://sodium-ui.dev/docs/skills) includes example prompts.

### Run from source

To work on the server, clone [Sodium](https://github.com/hluaguo/sodium) and use Node.js 26 and pnpm 12.9.0:

```sh
git clone https://github.com/hluaguo/sodium.git
cd sodium/sodium-mcp
pnpm install
pnpm build
```

Set your MCP client’s command to `node` and pass the absolute path to `dist/cli.js` as its argument. You can also run `src/cli.ts` directly with Node.js 26. For Claude Code, `claude --plugin-dir /absolute/path/to/sodium/sodium-mcp` registers the built server and loads the bundled skills.

| Environment variable  | Effect                                                                                                                   |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `CHROME_PATH`         | The browser executable. Without it the server looks for Chrome, Chromium or Edge in their usual locations and on `PATH`. |
| `SODIUM_MCP_TOOLS`    | Select `all` (default), `browser` or `registry` at startup.                                                              |
| `SODIUM_REGISTRY_URL` | The site serving Sodium's registry and Frames kit, default `https://sodium-ui.dev`. Point it at a local docs server.     |

The server launches a headless browser with a temporary profile on the first open and releases it when the client disconnects. It uses a fine mouse pointer with hover support at every viewport width, including on hosts without a pointing device. The local session requires no model API key. Each successful `sodium_open` starts a fresh context and waits for the page to render: until the network is idle (at most three seconds), then until the DOM has been quiet for 100 ms (at most one second), so lazily mounted content is in the snapshot. Each open parks the pointer outside the viewport, including reloads with `fresh: false`. Subsequent calls share the page, pointer position and focus until the next open. Pass `fresh: false` to keep the current context instead, see [Simulate failures and read page state](#simulate-failures-and-read-page-state).

Every result is one JSON text block, plus a JPEG for tools that return an image. A failure sets the MCP error flag and returns `{"error": ...}` with whatever partial report exists. When the page logged errors or warnings or threw since the previous call, the next result carries a `console` field with their counts and up to five recent messages, each reported once. Tools declare MCP annotations: `sodium_snapshot`, `sodium_query`, `sodium_frame`, `sodium_compare` and `sodium_components` are read-only, and `sodium_evaluate` is marked destructive because it runs arbitrary page code.

A `target` names one element by role and accessible name, CSS selector, live bridge ref, or a plain string: `{"by":"role","role":"button","name":"Save","scope":".stage-demo"}`, `{"by":"css","value":"#save"}`, `{"by":"ref","value":"c4"}` or `"#save"`. A string is a ref when the bridge resolves it to an element, and a CSS selector otherwise.

## Find Sodium components

Headless primitives appear as `kind: "utility"`. Look one up by name, for example `{"name":"distribution"}`, to get a copyable TypeScript example in `usage`, its own `page`, Markdown `docs` and registry URL. Older registries can omit `usage` and return null links. These helpers have no standalone preview.

Use `sodium_components` without opening a browser for a search, a `name` lookup or a `recipe`. A live `check` uses the open page. Set `framework` to `solid` (default) or `react`.

### Search by task or dependency

Combine filters or leave them out to browse the registry in order. Component and recipe searches recognize word forms, common UI synonyms and typos. Try `modals` for Dialog or `snackbar` for Toast. When no result covers every meaningful word, `matchMode: "partial"` marks the closest matches. An empty search result can include `didYouMean` suggestions.

- `query` matches words in names, titles, descriptions, layers, categories, groups, features, aliases and variants. Exact names rank first. Matching variant IDs appear in `variants`. Try `login` for Sign In or `button with icon` for a specific example.
- `layer` selects `primitive`, `component`, `block` or `template`. Primitives supply unstyled interaction, layout and data mechanics. Components provide styled UI elements. Blocks coordinate several components in a section. Templates connect sections across a complete workflow. Themes have a null layer.
- `uses` finds items that require another registry item directly or through their dependencies. Add `direct: true` to see only direct consumers.
- `parts_of` lists direct parts of an installed item. Both directions ignore imports used only by examples. Parts also exclude theme files.

For example, find the blocks inside Motion Studio, then see which blocks directly use Easing Editor.

```json
{ "parts_of": "motion-studio", "layer": "block" }
```

```json
{ "uses": "easing-editor", "direct": true, "layer": "block" }
```

To include indirect dependencies, leave out `direct`.

```json
{ "layer": "template", "uses": "histogram", "limit": 5 }
```

The result gives `total`, `items` and `nextOffset`. Pass `nextOffset` as `offset` for the next page. `limit` accepts 1–40 and defaults to 40. The last page returns `nextOffset: null`.

### Find a working recipe

Pass `recipe: true` to list walkthroughs. Narrow the list with `query` or set `uses` to a specific part, including a primitive used directly by the example. A recipe can combine several layers, so leave out `layer`. Use the same `limit` and `offset` controls to page through `recipes`.

```json
{ "recipe": true, "query": "spreadsheet", "uses": "csv" }
```

Pass a returned slug for steps, a task to try, links to the guide, Markdown and live preview, and a dependency-first `installOrder`. Set `tokens` to `css` (default) or `tailwind` for the matching theme. Send the returned `readSource` object to `sodium_components` to read the exact example in your framework.

```json
{ "recipe": "export-table-csv", "framework": "react", "format": "source" }
```

A `name` lookup includes related recipes. The first page of a plain `query` can also suggest up to three recipes, separate from the item count. Older registries without recipes still support ordinary lookups.

### Inspect one item

```json
{ "name": "dialog", "framework": "react" }
```

An item reports its kind (component, block, template, theme or utility), `layer`, catalog `group` when available, registry `url`, Markdown `docs`, live `page`, agent `actions` and `reads`, block `steps`, npm dependencies, registry dependencies and files. For wrappers such as Button or Dialog, `uiSdk` lists the underlying unstyled controls with their import `module` and documentation URL `docs` for the chosen framework. They come from the npm package and do not add registry items to the install order. When the registry publishes them, UI items include a standalone `preview` URL. Pass it to `sodium_open` for the complete example without documentation controls. Set `example=item/variant` for a variant and use `region: "#example"` for the entire demo. A preview follows the browser color scheme unless the URL sets `theme=light` or `theme=dark`. Misspelled names can return `didYouMean`. React projects configured for shadcn with plain CSS can run `npx shadcn@latest add https://sodium-ui.dev/r/react/dialog.json`.

### Read a file or example

Use `name` and `source` together. Pass an installed path from `files`, a unique filename like `dialog.css`, `example`, or `variant/` followed by a key from `demos.variants`.

```json
{ "framework": "react", "name": "button", "source": "variant/with-icon" }
```

```json
{ "name": "data-explorer", "source": "data-explorer.tsx", "start_line": 81, "lines": 40 }
```

The result contains unmodified `code`, the canonical `source`, full source `sha256`, one-based `startLine` and `endLine`, and `totalLines`. Pass `nextLine` as `start_line` until it is null. Each call reads up to `lines` complete lines (1–240, default 80) and 12,000 characters. Concatenate the excerpts directly, keeping the same framework, item, source and hash. An invalid source returns the available choices.

Source lookup only reads registry data. It checks file hashes when present. Complete examples, primitive usage and variants come from the framework snapshot, verified against the archive hash and revision. Example results include additional `exampleDependencies` and a standalone `preview` when available. For an older registry without a snapshot, use its installed files or Markdown.

### Check a live page

`{"check": true}` compares the open page's live bridge with the registry: for each registered component kind on the page it reports how many instances were found and the registry's actions, and lists any enabled instance that is missing an action the registry promises, as `bridge-actions-missing`. Kinds the registry doesn't know are listed in `notInRegistry`. Run it on your own app after copying in Sodium components to confirm the bridge is wired up.

Current registries publish canonical resource links. Themes have null Markdown and page links. Primitives link to their Markdown and page. The `snapshot` field gives the framework archive URL, SHA-256 and revision. `hashes` maps installed targets to SHA-256 digests. `demos.example` and `demos.variants` list additional dependency names for complete examples and variants.

The `contract` field separates actions on an instance, actions on child controls in a composition, state-dependent actions, and demo controls and steps. The default check verifies individual entries and accounts for group roles. To check a composition, select one root on a page that exposes both `sodiumAgent` and `sodiumElementOf`.

```json
{ "check": true, "composition": "floating-dock", "scope": ".stage-demo" }
```

The result includes the required `targets`, scoped component count and findings. A missing child kind yields `bridge-target-missing`. A required action absent from every matching child yields `bridge-actions-missing`. Use the documented default configuration. Optional states and demo-only controls are excluded, and the check runs no actions. To exercise a demo, use its `contract.demo.steps` with `sodium_act`.

## Inspect layout

Call `sodium_open` with a URL, then `sodium_inspect` with no arguments. It returns one full-resolution JPEG, viewport dimensions, scroll position and audit findings. For a cropped image and an audit of one subtree, pass a CSS, role or live-ref target as `region`. Padding defaults to 24 CSS pixels. Use `scroll_y` for an absolute offset or `scroll_to` to center a target before inspection. A region alone scrolls into view as needed. Use `audit: false` for just the image and metadata.

For JSON alone, try `{"image":false,"accessibility":true,"viewports":[360,1280]}`. With `image: false`, all requested checks still run, but the server skips screenshots and leaves `latest` unchanged. Omit `save_as`. There is no `captureId` or `frameIndex` to retrieve.

```json
{ "region": { "by": "css", "value": ".stage-demo" }, "padding": 8, "save_as": "demo-dark" }
```

| Finding               | Observed condition                                                                                                                                                                                                                                                                   |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `horizontal-overflow` | The document extends more than one pixel beyond the viewport. The report includes selectors of elements extending past the right edge.                                                                                                                                               |
| `clipped-overflow`    | A container clips a control horizontally. The audit skips controls that can fit completely after scrolling an auto or scroll region, including nested and right-to-left rails.                                                                                                       |
| `mid-word-break`      | A word in a visible control or label occupies multiple rendered lines.                                                                                                                                                                                                               |
| `control-overlap`     | Two independent controls share visible hit-target area.                                                                                                                                                                                                                              |
| `grid-empty-holes`    | A rendered multi-column grid has unoccupied cells. The report separates gaps before the last occupied cell (`interiorCells`) from gaps at the end (`trailingCells`) in grid auto-flow order. Up to three examples give one-based row and column numbers from the grid’s start edges. |
| `scaled-down-content` | An interactive element or its container has a measured CSS scale below 0.7.                                                                                                                                                                                                          |

Controls made inert by an open modal are left out of the overlap check, since the pointer cannot reach them. So is a control drawn wholly inside a text field's padding, such as a clear or reveal button, which forms one composite control with the field. `auditSummary.byIssue` counts matches. The report includes up to three examples per finding type. Inspect the named controls in the screenshot when overlapping controls or a partial last row are intentional. Document overflow is checked on whole-viewport inspections.

To open a collapsed preview, pass `{"scroll_to":"#variant-expand","expand":true}` to `sodium_inspect`. A scoped role target can open its disclosure before looking up a control inside it. Expansion opens enclosing native details and activates a collapsed ARIA button when the target or scope is that button or contains it as its only direct disclosure button.

Pass `style_property` with a `region` or `scroll_to` target to inspect a CSS property, for example `{"region":"#variant-expand [data-slot=navbar-brand]","style_property":"color"}`. When both targets are supplied, the style check uses `region`. The response echoes the inspected target in `style.target` and its argument name in `style.targetFrom`. Nested selectors include their parent rules, using `:is()` to preserve selector lists. For an expansion longer than 4,096 characters the report supplies the authored selector and its nesting chain. The `style` report includes the computed value and the winning directly matched declaration’s selector, value, importance, origin, layer and available source location. A null layer denotes unlayered CSS. Inherited or initial values can have no direct declaration. During motion, the computed value can differ from the underlying declaration.

### Check accessibility

Set `accessibility: true` on `sodium_inspect` to check the rendered page or the selected `region`, including the region element itself. This works independently of the layout `audit`. With `viewports`, each successful size has its own `accessibility` report.

```json
{ "region": "main", "viewports": [360, 1280], "accessibility": true, "audit": false }
```

The report includes `audited: true`, `total`, counts in `byIssue` and up to five `findings` per issue. Each example has a CSS selector. `omitted` counts additional matches. Use the findings for review. These checks cover common issues and cannot establish WCAG conformance.

- `low-contrast` reports direct text, effective foreground and background colors, font size, contrast ratio and the required WCAG 2.1 AA ratio. The minimum is 4.5 for normal text and 3 for text at least 24 CSS pixels or at least 18.66 pixels with weight 700 or higher. The check composites translucent colors over ancestor backgrounds, using white or Chromium’s dark canvas according to the root color scheme. It skips background images, gradients, nonstandard blending and unresolved colors.
- `missing-accessible-name` identifies a control by tag and role when the DOM provides no name through ARIA, labels, title, text, an image alternative, an SVG title or a button value. Check Chromium’s computed name with `sodium_query`.
- `small-target` lists width, height and label when either dimension is below the WCAG 2.2 AA minimum of 24 CSS pixels. Inline links are skipped. Check spacing and other exceptions before changing the layout.
- `missing-image-alt` identifies images without an `alt` attribute. Empty alternatives, presentation roles and images hidden from assistive technology are allowed.
- `broken-aria-ref` lists the `aria-labelledby` or `aria-describedby` attribute and IDs missing from the document. References can point outside the selected region.
- `heading-skip` reports the heading text and levels when a visible heading jumps more than one level deeper than the preceding heading in scope.

Disabled controls are excluded from contrast, name and size checks. To track how focus and accessible state change during an interaction, use [accessibility sampling on a recording](#track-multiple-elements-and-accessibility-state).

### Compare served HTML and page weight

Open a URL directly, then call `sodium_inspect`. Each option is independent. Both take a single page-wide reading before scrolling, expanding or changing the viewport. Neither triggers a reload.

```json
{ "document": true, "performance": true, "audit": false }
```

`document` reports the main response URL, status and X-Robots-Tag header, the document language and two metadata summaries. Compare `served` HTML with the `rendered` DOM. The `changed` keys identify differences in the title, description, canonical link, robots directives, Open Graph fields, Twitter card, Markdown alternates, JSON-LD types and parse errors, H1s and link count. Check `missing` and `duplicate` for title, description, canonical and H1. The report samples up to three H1 labels and five Markdown links. Values are shortened for inspection.

When the address changes after navigation, `clientRoute` flags a different URL and the comparison omits `changed`. Open that URL directly to see what it serves. For documents over 2 MiB, non-HTML responses or an unavailable original body, `unavailable` explains why only the rendered summary is present. This is a local inspection. It cannot tell you whether a search engine indexed the page.

`performance` reads the browser’s navigation, paint and resource timing entries. It reports milliseconds since navigation, the DOM element count, HTTP(S) totals and a breakdown by resource type. `transferBytes` includes transfer overhead reported by Chromium, `encodedBytes` measures the encoded body and `decodedBytes` measures the body after decompression. `largest` lists up to five entries by decoded size and omits URL queries and fragments. Resource categories use the URL extension and initiator.

Use a fresh `sodium_open` at the same viewport for each comparison. A sample includes completed requests still in the timing buffer, including earlier routes in the same document. Cached transfers can report zero bytes. Cross-origin timing restrictions or empty responses can leave all three sizes at zero, counted in `unknownSize`. These are local observations and can vary between runs.

### Compare responsive layouts

Use `viewports` on `sodium_inspect` to check several sizes in place. For example, select a metric once, then compare how the active chart and table reflow.

```json
{
  "region": "[data-slot=benchmark-report]",
  "viewports": [320, 768, { "width": 1440, "height": 900 }],
  "full_region": true,
  "padding": 8,
  "save_as": "report"
}
```

Pass one to six sizes. Widths in pixels keep the original height. Explicit sizes accept the same bounds as `sodium_open` (320–1920 wide and 240–1200 high). Each resize waits for two animation frames and up to 500 ms for finite motion. `motionPending` flags a timeout. The tool resolves the target again at each size, so prefer a role or selector if the app remounts controls. It restores the original viewport and scroll positions, including existing nested scroll containers around scoped inspections. The page stays live. App responses to resizing, requested disclosure expansion and other state changes can persist.

The JPEG labels the sizes and frame indices. The `viewports` array gives the per-size reports, including any requested snapshots and CSS explanations. With audits enabled, `totalFindings` sums the findings across sizes. An unavailable target gets an `error` at that size and increments `unavailable`. Other images remain usable. If no size succeeds, the tool returns an error and keeps the previous capture.

Retrieve one full-resolution result with `sodium_frame` using its `frameIndex` as `index`, for example `{"capture_id":"report","index":0}`. Use `source: "recording"` for the comparison sheet. The entire sheet counts as one still for `sodium_compare`.

With or without `viewports`, set `full_region` to include parts of the target beyond the viewport. This requires `region` and allows up to 4 megapixels and 8192 pixels on either side per image. The capture respects ancestor clipping within the same browser layer. Open popovers, modal dialogs and fullscreen elements escape outer clipping. Controls in different layers can cover each other without triggering a `control-overlap` finding. Fixed overlays can cover content. The audit uses the live viewport, and `captureRegion` coordinates remain relative to it.

### Control snapshot detail

- `sodium_open` accepts `theme` (`"light"` or `"dark"`), `scroll_y`, viewport dimensions and `reduced_motion`. Its opening `capabilities.browser` gives short call examples for role/name lookup, physical input, motion, focus and CSS inspection. `capabilities.uiSdk` is null on a plain page. When a bridge is present it lists its available methods and whether `refTargets` can resolve mounted elements. The default `snapshot: "auto"` includes full bridge state for up to 15 components and 6,000 serialized characters. Larger snapshots return counts by kind and up to eight refs with labels and supported actions, prioritizing actionable controls. If a ref offers `setValue` and the bridge has `act`, use `sodium_act` to open a panel, then `sodium_capture` with a pointer path to check hover and focus. The URL-only `snapshot: "none"` skips discovery. On plain pages it limits the accessibility snapshot to 2,400 characters and sets `ariaTruncated` when needed.
- Set `snapshot: "summary"`, `"full"` or `"none"` to choose the level explicitly. Inspection accepts the same three modes and defaults to `"none"`. Call `sodium_snapshot` to request complete state or `sodium_query` to find matching controls.
- `sodium_capture` defaults to `snapshot: "diff"`. It returns the final `componentCount` and a `stateDiff` keyed by live ref, with added entries, removed refs and changed fields. A removed field appears in `removedFields`. Two unchanged bridge snapshots give `stateDiff: null`. If either snapshot is unavailable, `sodium_capture` and `sodium_act` report `stateDiff: "unavailable"`. A plain page has `componentCount: null`. Use `accessibility: true` on a capture to see changes in the accessibility tree.
- Set `snapshot: "none"` to skip bridge snapshots or `"full"` to return `before` and `after`.
- The default `compact: true` summarizes motion alongside findings, action results and frame metadata:
  - Each element is described once in `elements`, keyed by element ID. Events, samples, animations and DOM state changes refer to it by that ID. A broken `aria-labelledby` or `aria-describedby` reference is listed in `brokenRefs`.
  - A transition event is left out when an animation record covers the same element and property, since that record carries its timing and terminal events. Events remain for transitions no record covers, such as one that started and ended between two samples, and for pseudo-elements.
  - Remaining lifecycle events that fire together on one element, such as the four `border-*-color` longhands of one transition, become one row with `properties` (or `animationNames`) instead of `property`. A `transitionrun` at the same instant as its `transitionstart` is left out, as are an empty `pseudoElement` and a zero `elapsedTimeMs`.
  - Animations started together on one element with the same timing become one record with `names`. `properties` is left out when it only restates a transition's names. `easing` is the timing function; non-linear keyframe easing appears in `keyframeEasing`. `preexisting` appears only when true and `finite` only when false. Sibling elements with matching motion, timeline start and terminal outcome share a row. `element` names the first piece and `additionalElements` lists the others. Repeated long timing functions appear once in `easings`. Look up `easingRef` and matching entries in `keyframeEasing` there. Read `durationMs`, `status` and terminal events here. Individual progress samples are available with `compact: false`.
  - The main and named watches keep their first and last samples. `sampleSummary` and each named track include the sample count, rectangle minima and maxima (x, y, width, height), opacity range and `changeWindowsMs`, the first and last observed change time for each changed field. These ranges include intermediate frames, even when the element returns to its initial state.
  - `pointerTrace` previews up to eight points including both endpoints. `pointerTraceCount` gives the original retained count when shortened.
  - The bridge result drops empty lists and keeps `values` only for the components its steps named. Sequence steps leave out a zero `delayMs` and a null `result`. Numbers are rounded to three decimals, and empty arrays and zero `discarded*` counters are omitted.
  - `recordedFrames` counts the retained frames instead of listing every timestamp in `recordedFrameTimesMs`; `sodium_frame` returns any frame's time. `visualMotion` keeps `firstChangeMs`, `lastChangeMs` and any `peak`. It replaces the per-frame `changes` list with the count `changedFrames`. `frameClock` and a `playbackRate` of 1 are left out.
- Set `compact: false` for the raw trace, for example in trace-processing scripts. Saved captures keep the raw trace, so `sodium_compare` is unaffected.

## Inspect a button

1. Call `sodium_open` with `{"url":"http://localhost:5173/components/button"}`. Find **Save changes** in the returned snapshot. Each component lists the actions it supports.
2. Call `sodium_capture` with the arguments below, replacing `c1` with the button's live ref. Compare the pointer event with the first visible hover feedback. The trace reports whether the hit target moved.
3. Repeat with `"kind": "click"` and inspect the button's pending state. Use `sodium_frame` with `{"index":2}` to inspect the third image at the original viewport resolution.
4. Edit the component and repeat the same inputs in a fresh context. To check its reduced-motion behavior, open the same URL with `"reduced_motion":true`. Set `width` and `height` to repeat at a different viewport size.

```json
{
  "action": { "kind": "hover", "target": { "by": "ref", "value": "c1" } },
  "duration_ms": 700,
  "frames": 9,
  "playback_rate": 0.5
}
```

| Input                     | What the agent can inspect                                                                                                                                                                                                                                                                                                                                                                                                              |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `hover`, `click`, `focus` | A physical target identified by role and accessible name, live ref, or CSS selector. Set `hold_ms` on a click to inspect its pressed state.                                                                                                                                                                                                                                                                                             |
| `idle`                    | Observe autonomous animation and layout shifts without dispatching input.                                                                                                                                                                                                                                                                                                                                                               |
| `move`                    | Move the pointer to viewport coordinates `x`, `y` to inspect hover exit.                                                                                                                                                                                                                                                                                                                                                                |
| `path`                    | Move continuously through 2–16 waypoints. Set `duration_ms` for the total traversal time (50–4000 ms).                                                                                                                                                                                                                                                                                                                                  |
| `drag`                    | Drag from the target's center by `dx`, `dy` CSS pixels.                                                                                                                                                                                                                                                                                                                                                                                 |
| `scroll`                  | Send a wheel delta with `dy` and optional `dx`. Supply a target to wheel over it. Add `container: "nearest"` to scroll the target or its nearest scrolling ancestor directly. The result includes the container label, a unique CSS `selector` within its DOM root and before/after offsets. The document element uses `:root`. For nested scrollers, selectors prefer names and semantic landmarks, then classes and positional steps. |
| `key`                     | Send a key or chord such as `Tab`, `Escape` or `Shift+Tab` to the current focus.                                                                                                                                                                                                                                                                                                                                                        |
| `type`                    | Type text into the focused control. Optional `delay_ms` sets the delay per character.                                                                                                                                                                                                                                                                                                                                                   |
| `act`                     | Capture one or more ui-sdk steps, e.g. `{"kind":"act","steps":[{"ref":"Save changes","action":"press"}]}`. Bridge errors and partial results accompany the frames. To change state without recording, use `sodium_act`.                                                                                                                                                                                                                 |
| `sequence`                | Record multiple physical and bridge inputs in one continuous capture. Each step can specify a delay.                                                                                                                                                                                                                                                                                                                                    |

For overlapping motion or multi-step workflows, pass a sequence:

```json
{
  "action": {
    "kind": "sequence",
    "steps": [
      {
        "action": {
          "kind": "click",
          "target": { "by": "role", "role": "button", "name": "Rename project", "scope": ".stage-demo" }
        }
      },
      { "delay_ms": 300, "action": { "kind": "key", "key": "Control+a" } },
      { "action": { "kind": "type", "text": "Atlas", "delay_ms": 35 } },
      { "delay_ms": 100, "action": { "kind": "key", "key": "Escape" } }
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
    "target": { "by": "css", "value": ".stage-demo [data-tilt-stage]" },
    "points": [
      { "x": 0.15, "y": 0.15 },
      { "x": 0.85, "y": 0.15 },
      { "x": 0.85, "y": 0.85 },
      { "x": 0.15, "y": 0.85 }
    ],
    "duration_ms": 800
  },
  "region": "target",
  "show_cursor": true,
  "frames": 12,
  "duration_ms": 350
}
```

A path dispatches mouse moves. When the focused element changes between the first and last move, `actionResult.focusChange` identifies the previous and new elements (under the step result in a sequence). A passive focus listener records the synchronous page call stack. When available, `caller` gives the closest script location and `stack` includes up to four frames from the loaded scripts. Compact stacks shorten dependency URLs to package paths, for example `restoreFocus (@ui-sdk/core/foundation/kernel/modality.js:119:8)`. Deployed scripts use the filename, retaining directory or host segments when filenames collide in the stack. Line and column numbers are preserved. Use `compact: false` for the original URLs. `cause: "unattributed"` means no matching script frame was observed. The capture-level duration is the minimum observation time after the path finishes. Combine a path with a `move` step in a sequence to record the return to rest. `pointerTrace` reports browser-observed position, buttons, hit target, region membership and nearest recorded frame index, including movement outside the region. `show_cursor` adds a marker to filmstrip thumbnails. Full-resolution images and visual comparison use the original captured pixels.

On a page without the ui-sdk bridge, `sodium_open` returns `components: null` and an `ariaSnapshot` string. This accessibility tree lists entries such as `- button "Settings"`, including names supplied by labels and ARIA attributes. Call `sodium_snapshot` after an interaction to see newly opened menus, renamed buttons, or other changes.

To find a control directly, call `sodium_query` with `{"role":"button","name":"sett"}`. Supply either filter or both. The role matches exactly. The name matches a case-insensitive substring unless you set `exact: true`, which requires the full, case-sensitive accessible name. Explicit `role` and `name` searches work on both plain and ui-sdk pages.

```json
{
  "matches": [
    {
      "role": "button",
      "name": "Settings",
      "count": 1,
      "target": { "by": "role", "role": "button", "name": "Settings" }
    }
  ],
  "nextOffset": null
}
```

Pass a unique match's `target` directly to `sodium_capture`. Controls sharing a role and name appear in one row with their count and a null target. To search inside a single demo, add a `scope` CSS selector naming one container. For example, `{"role":"checkbox","name":"Complete Finalize signup flow","scope":".stage-demo"}` selects the Project Board playground. The returned target carries its scope into the capture. An empty `matches` array means the search found nothing. For more than 50 matching pairs, pass `nextOffset` as `offset` with the same filters. On plain pages, `kind` and `text` also work as aliases for `role` and `name`. The `within` and `closed` options apply to bridge queries.

Use the role and name from the tree in any capture action that accepts a `target`. For example, the following capture clicks the button named “Settings”. The role and exact, case-sensitive accessible name must identify one element within the chosen scope.

```json
{
  "action": { "kind": "click", "target": { "by": "role", "role": "button", "name": "Settings" } }
}
```

### Follow the address

`sodium_capture` and `sodium_act` report `url` whenever the address changed during the call, in every snapshot mode. That includes `history.replaceState` and `pushState`, so filters and tabs kept in the query string show up without a navigation.

### Set up state without recording

To reach the state you want to inspect, such as an open dialog or another tab, call `sodium_act` with the same steps an `act` capture takes. It returns the bridge result and a `stateDiff` without an image, and by default waits up to two seconds for the motion it started to settle, so a following `sodium_inspect` shows the end state. `unsettled: true` means motion was still running. Set `settle_motion: false` to return at once, or `snapshot: "none"` or `"full"` as for a capture.

```json
{ "steps": [{ "ref": "Rename project", "action": "setOpen", "args": [true] }] }
```

Pointer input to a control that an open modal has made inert fails within half a second with the modal's name, such as `Target is inert behind the open modal "Rename project". Close it first, e.g. key Escape.`, instead of waiting for the four-second action timeout. Other browser errors keep Playwright's summary and the distinct reasons from its retry log.

On a ui-sdk page, use `sodium_snapshot` to refresh refs and `sodium_query` to find components or choices by label, kind or list ref. For your own React or Solid app, expose your development bridge as `window.sodiumAgent` and ui-sdk's `elementOf` from `@ui-sdk/core/observe` as `window.sodiumElementOf` to enable ref-based pointer input. The Sodium docs provide both.

## Simulate failures and read page state

Error, offline and empty states deserve the same inspection as the happy path. `sodium_network` changes the open page's context:

```json
{ "block": ["**/api/**", "**/*.json"] }
```

`block` adds URL globs whose requests fail as a network error, `offline: true` cuts the network entirely, and `clear: true` removes every rule and goes back online. Call it with no arguments to read the rules, `blockedCount` and the 20 most recent `blockedRequests`. Rules apply to requests made after the call, so reload or repeat the action that loads the data. Requests the browser can answer from its HTTP cache may still succeed offline.

`sodium_open` with `fresh: false` navigates the current page instead of creating a context, and reloads when the URL is unchanged. Storage, cookies, network rules and saved captures carry over, while the viewport, theme and reduced-motion preference follow the arguments. Use it to check that a preference or recent-items list survives a reload, or to reload with a request blocked.

`sodium_evaluate` returns the JSON value of a JavaScript expression or function in the page, with promises awaited:

```json
{ "expression": "() => navigator.clipboard.readText()" }
```

Use it for what a screenshot can't show: the query string, `localStorage`, what a copy button put on the clipboard (each context may read and write the clipboard), or a computed value. Values longer than 20,000 characters come back as truncated JSON text. A thrown error returns `error` with the page's message. Drive input with `sodium_capture` or `sodium_act` so the trace records it.

## Read a capture

`sodium_capture` includes a JPEG filmstrip by default. Set `image: false` to skip building and returning the filmstrip. The recorder still measures visual motion and keeps frames for `sodium_frame` and `sodium_compare`, including when you use `save_as`.

To inspect one component at a larger scale, set `region: "target"` to crop around the interaction target. For actions without a target, or when the moving surface is larger than the control, supply a separate role, CSS or bridge-ref target as `region`.

```json
{
  "action": { "kind": "hover", "target": { "by": "role", "role": "button", "name": "Settings" } },
  "region": "target",
  "padding": 24,
  "frames": 9,
  "playback_rate": 0.5
}
```

The crop stays at the same viewport coordinates throughout the capture, so movement remains visible. Initial bounds are intersected with enclosing overflow clips. `padding` adds 0–240 CSS pixels around those bounds (default 24). A region the action reveals, such as a toast, popover or error message that isn't mounted or visible yet, is located when the recording ends: the report sets `regionResolved: "after"` and crops every frame to its final bounds, and event scoping covers the whole page.

If the region still cannot be resolved, the action may already have run. The capture fails with `cropBlocked: true`, `error` and `regionUnavailable` giving the reason. It returns no image, stores no recording and leaves previous captures intact. The same protection applies to `image: false` and CLI comparisons. An invalid `region: "target"` or a region matching several elements fails up front.

Choose a larger surrounding region or omit it when an open popup may extend beyond the crop. The report includes `captureRegion` with its viewport coordinates and dimensions, and `sodium_frame` returns the cropped frame at its original resolution. Events, bridge change notifications and animation telemetry are scoped to that element and its descendants, with enclosing scroll events retained. Bridge state diffs and full snapshots cover the page. Use the same region with a pointer move to inspect hover exit.

The recorder subscribes to Chromium's compositor screencast before the interaction. Every delivered image has a browser timestamp on the same time axis as the DOM events and geometry samples. `frames` controls the maximum number of thumbnails in the filmstrip (1–12). One thumbnail shows the last delivered frame. `recordedFrames` counts the retained frames (`compact: false` lists their times in `recordedFrameTimesMs`) and `filmstripFrameIndices` maps each thumbnail to its recording index. Use `sodium_frame` with `{"index":12,"source":"recording"}` to examine any retained frame at original resolution.

The capture traces CSS transition run, start, end and cancellation events, CSS animation start, iteration, end and cancellation, and Web Animations API progress and play state. CSS lifecycle events include the elapsed animation time and the nearest recorded frame index. Each observed animation also records its own `terminalEvents` (finish, cancel or remove) with nearest frame indices, including when an exiting component is detached from the document. `actionStartedMs` marks input dispatch, and each animation reports its observed terminal state. The full trace also includes sampled progress during transit. `preexisting` distinguishes motion already running before the action.

`duration_ms` sets the minimum recording window. By default `wait_for_end` keeps recording newly started finite animations until they finish or the four-second observation limit is reached. It also follows mounted elements with `data-ending-style` in the capture region for up to a second. A `persistent-ending-style` finding identifies an element still marked at the end and reports how long it was observed. Use `wait_for_end: false` for a fixed window. Longer input actions may extend recording. `unfinishedAnimations` identifies finite animations still running or pending when capture ends. Slow browser animations with `playback_rate` for more detail. JavaScript timers, pointer input and wheel scrolling run in real time. Infinite or preexisting motion does not extend the window.

Chromium emits frames when the page paints, and delivery may skip paints under load. The recording retains up to 600 frames or 64 MiB of incoming JPEG data. `discardedFrames` counts received frames discarded by the recorder, including frames without timestamps. Review actual timestamps and lifecycle events to locate motion boundaries.

Telemetry retains up to 600 animation objects, 2400 ordinary/lifecycle events, and 1200 pointer events. `discardedAnimations`, `discardedEvents` and `discardedPointerEvents` report overflow. Settling checks live animations even when the telemetry limit is reached.

`visualMotion` compares consecutive recorded images, including JavaScript-driven motion, scrolling and canvas changes. Both raw and compact reports include the first and last detectable change times. When changes occur, both include `peak` as `{frameIndex, ms, changedPixels}` for the earliest frame with the largest changed pixel count. Compact reports give the count in `changedFrames`. Set `compact: false` for the full `changes` list. Pixels count when any RGB channel changes by more than 12 levels, with at least four changed pixels per frame. These are observed visual differences in the recording, subject to compression, unrelated content updates and frame delivery.

The trace records focus, viewport and nested scroll events, ui-sdk change notifications, animation properties, easing and timing. When the bridge labels any in-scope change `source: "virtual"`, `bridgeSourceNote` reports that source and its count, including changes beyond the retained list. Trusted browser pointer events can receive this SDK classification. It samples the physical target's rectangle and computed motion styles on animation frames. Supply a `watch` CSS selector to track another part, such as a dialog that mounts after its trigger is clicked. The full viewport filmstrip includes portaled content.

### Track multiple elements and accessibility state

Use `watches` to name up to eight CSS selectors. Each named track samples its matching element on the same browser animation frames. Missing elements and ambiguous selectors are recorded with `matchCount`, so a track can follow mounting, exiting and replacement. Element IDs link visual samples to DOM events and animation records within the capture.

```json
{
  "action": {
    "kind": "click",
    "target": { "by": "role", "role": "button", "name": "Rename project", "scope": ".stage-demo" }
  },
  "watches": {
    "panel": "[data-slot='dialog-content']",
    "backdrop": "[data-slot='dialog-backdrop']",
    "trigger": ".stage-demo [data-slot='dialog-trigger']"
  },
  "accessibility": true,
  "save_as": "dialog-before"
}
```

Use `compact: false` to inspect all retained samples frame by frame. Both the original `samples` and the named `elementTracks` report viewport rectangles, layout dimensions, transforms, opacity, display, visibility, filter, backdrop filter, clip path, border radius, overflow, colors and shadow. Named element samples carry nearest recorded frame indices. Element identity includes explicit ARIA naming references and whether those referenced IDs exist. The element IDs are local to one capture.

Set `accessibility: true` to collect `accessibilityTimeline` from Chromium's computed accessibility tree, including actual accessible names, roles, focus, selection, expanded, checked, pressed, disabled and other exposed states. The first entry contains the initial controls; later entries contain additions, updates and removals. Each sample has start and completion times on the capture's time axis, with a nearest frame index. Sampling runs approximately every 100 ms and retains up to 400 controls per sample, prioritizing focus and active state. `domStateChanges` records observed ARIA and native attribute mutations in the region, alongside existing focus events. A mutation's time is its observation time. This provides additional detail between accessibility tree samples.

### Compare design iterations

Set `save_as` on both captures, using the same URL, viewport, input sequence and watches. Saved captures survive `sodium_open`, so you can reload after a source edit or repeat with a different reduced-motion preference.

```json
{ "baseline": "dialog-before", "candidate": "dialog-after", "frames": 6, "diff": true }
```

Call `sodium_compare` with those names. The tool returns measurements and deltas, configuration differences, per-watch geometry/property summaries, observed dialog names and focus changes when accessibility sampling is enabled, and paired images aligned by elapsed time from input dispatch. Each pair identifies the actual recording frame indices and timestamps, including when the requested time is outside a recording's range. Supply `at_ms: [0, 80, 160, 240, 400]` to compare specific elapsed times.

The sheet shows baseline and candidate by default. Add `diff: true` for a third column that highlights changed pixels in pink over a dimmed candidate. For JSON alone, set `image: false` and omit `diff`. The server skips the sheet and still computes all measurements, `visualDiff` and each frame pair’s `pixelDiff` at full resolution. The report includes `baselineElements` and `candidateElements` only for captures with named watches.

- Each entry in `framePairs` includes `pixelDiff`. A pixel counts when any RGB channel differs by more than 12. The result gives `changedPixels`, `changedPercent` rounded to two decimals and `diffBounds` in image pixels (`x`, `y`, `width`, `height`). Fewer than four changed pixels gives `identical: true` and null bounds. Different dimensions yield `sizeMismatch: true`, `baselineSize` and `candidateSize` instead of pixel counts.
- `visualDiff` gives the total `pairsCompared`, split into `identicalPairs`, `changedPairs` and `sizeMismatchPairs`. `maxChangedPercent` is the largest measured percentage, or zero when no pair has matching dimensions.

JPEG compression and unrelated activity inside the crop can affect the counts. Inspect the original frames to confirm what changed.

Retrieve an original image from either capture using `sodium_frame` with `{"capture_id":"dialog-before","source":"recording","index":-1}`. Negative indices count back from the end of either the filmstrip or recording. The server retains the 12 most recent named inspections and recordings in memory. A thirteenth name evicts the oldest and reports `evictedCapture`. Reusing a name replaces it. Captures are released when the MCP server exits.

During recording, `layout-shift` reports a layout-shift session score above 0.01, excluding shifts following recent input. `slow-click-commit` marks a delay above 50 ms from a click on something actionable (a control, an interactive role, a focusable element or anything with a pointer cursor) to the first observed DOM mutation in scope. `view-transition-ghosting` marks an outgoing snapshot that remains visible alongside the incoming view without an exit animation. These measurements describe the capture window. Review findings also point to measured hit-target movement on hover, animated layout properties and spatial animations under reduced motion. Page-wide animation observations can include other moving components. Use the target and timestamp to identify the relevant frames.

## Regression tests

`pnpm test` runs the unit tests. With a Sodium docs site running (for example the dev server on port 5173), run the end-to-end smoke test over stdio and replay the focused no-ghosting, row-overlap and reduced-motion regressions:

```bash
pnpm test:smoke http://127.0.0.1:5173
pnpm test:refinements http://127.0.0.1:5173 1280
pnpm test:refinements http://127.0.0.1:5173 390
```

Set `SODIUM_MCP_SERVER=dist/cli.js` to test the built server instead of the sources.

Results are written under `tests/results/`.
