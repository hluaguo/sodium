<h1>
  <a href="https://sodium-ui.dev/components/flicker-grid">
    <img src="docs/images/sodium-flicker-grid.png" alt="Sodium" width="1024">
  </a>
</h1>

**Free React 19 and Solid 2 components, blocks and templates you copy into your app, with the tools to check how they move.** Sodium also includes [Frames](https://sodium-ui.dev/frames/), a kit for turning an interaction into an editable product film.

[Browse the library](https://sodium-ui.dev/library) · [Components](https://sodium-ui.dev/components) · [Blocks](https://sodium-ui.dev/blocks) · [Templates](https://sodium-ui.dev/templates) · [Primitives](https://sodium-ui.dev/primitives) · [Setup guide](https://sodium-ui.dev/docs) · [Sodium MCP](#sodium-mcp)

## Fix janky motion in your own app

```sh
npx skills add hluaguo/sodium --skill review-motion
```

Then ask your coding agent to **“review the motion in this project and fix the worst five transitions.”** It works with any framework and needs no Sodium components.

![The same share menu 200 milliseconds after a click. Before the fix only a sliver is open. After the fix the whole menu is ready to use.](docs/images/review-motion.webp)

This is one test menu 200 ms after the click. On the left, its height animates for 600 ms. On the right, the [review-motion skill](skills/review-motion/SKILL.md) replaced that with a 220 ms fade and scale from the button.

## Use an example

Try [Easing Editor](https://sodium-ui.dev/components/easing-editor) and follow **Related Frame** to [Curve Editor](https://sodium-ui.dev/frames/curve-editor). Your agent can follow the same connection through `pairedWith` in the [library index](https://sodium-ui.dev/library.json).

Choose your framework in the [setup guide](https://sodium-ui.dev/docs). Then add a component and a film by name.

```sh
npx sodium-mcp add easing-editor curve-editor
```

The command copies the source and its dependencies into `src/`, keeps files you have edited and prints the packages to install. Open an item's **Install** panel to copy the files yourself. Open **Parts** to see what an item uses and where it appears. Try following [Motion Studio](https://sodium-ui.dev/templates/motion-studio#parts) down to [Easing Editor](https://sodium-ui.dev/components/easing-editor#parts). The [recipes](https://sodium-ui.dev/recipes) show how to combine controls for common tasks.

Every example also has a [standalone preview](https://sodium-ui.dev/preview?example=benchmark-report). Open **Install** on an item or **Code** on a variant to copy its preview link or iframe embed. Links keep the selected color scheme. Embeds follow the browser theme by default.

On a component page, expand **Customize** and choose **Copy playground link** to reopen those controls. The preview and embed reflect the edited settings. Only the controls in Customize go into the link, so form entries and other interactions stay local.

For a single behavior, open **Code** on the [primitives page](https://sodium-ui.dev/primitives#distribution). Each ZIP includes a framework-free TypeScript example and the source files it needs. You can also ask Sodium MCP for a primitive by name to get the example and Markdown guide.

## Direct a product film

[Sodium Frames](https://sodium-ui.dev/frames/) is a [copy-in motion kit](frames/README.md) for product videos. Pick a gesture, change a named cut or put a real screen recording inside the shot. With Node 22.18 or later, run this from any folder.

```sh
npx sodium-mcp frames backbone verb-director --fill Trace=curve-editor --mark revolve=36f --to ./wheel
```

Open `wheel/index.html` for the offline preview. The project includes the TypeScript, editable timing and [agent skill](frames/skills/sodium-frames/SKILL.md).

## Try Sodium with your favourite agent

Copy this prompt into your coding agent to find a starting point for your app. Tell it what you're building, or let it suggest a few ideas from the registry.

```text
Visit https://github.com/hluaguo/sodium and read the README.
Browse the registry using https://sodium-ui.dev/llms.txt.

Give me a short tour with three examples: a component, an application
block, and a motion effect. Link to each live demo and tell me when
I'd use it. Recommend one to try first and show me how to add it
for my framework. If you need to know my stack or goal, ask me.

Read https://sodium-ui.dev/sodium-mcp.md and explain what Sodium MCP
lets a coding agent do. Give me one prompt I can use to record an
interaction in the demo you recommended and inspect it frame by frame.
```

## Agent skills

Choose a skill by the result you want. [Browse example prompts and install commands](https://sodium-ui.dev/docs/skills).

| Skill                                          | Use it to                                                                         |
| ---------------------------------------------- | --------------------------------------------------------------------------------- |
| [extract-taste](skills/extract-taste/SKILL.md) | Turn a reference into editable design tokens, specimens and an original example.  |
| [improve-ui](skills/improve-ui/SKILL.md)       | Trace a task through an existing interface, identify friction and verify fixes.   |
| [review-motion](skills/review-motion/SKILL.md) | Find slow, janky or inaccessible transitions in any project and fix them.         |
| [sodium-cli](skills/sodium-cli/SKILL.md)       | Run a browser check or capture an interaction from the terminal.                  |
| [sodium-mcp](skills/sodium-mcp/SKILL.md)       | Record interactions, compare motion frame by frame or look up a Sodium component. |
| [sodium-motion](skills/sodium-motion/SKILL.md) | Make an editable product video from an interaction, a brief or a reference clip.  |

Run this from your app directory and select the skills you want.

```sh
npx skills add hluaguo/sodium
```

To install one skill, run `npx skills add hluaguo/sodium --skill improve-ui` with the name you want. From a local checkout, use `npx skills add /path/to/sodium/skills`.

You can also list the skills from the [site registry](https://sodium-ui.dev/.well-known/agent-skills/index.json) with `npx skills add https://sodium-ui.dev --list`.

Connect [Sodium MCP](#sodium-mcp) for live inspection and recording. The design skills and review-motion also work from source, though a browser is needed to confirm how a change feels.

## Explore the demos

- **[Button](https://sodium-ui.dev/components/button)** — Press **Save changes** to try an async action. The button shows pending feedback and guards against repeat presses.
- **[Product Configurator](https://sodium-ui.dev/blocks/product-configurator)** — Choose a walnut finish, change the shelf width, and watch the quote update. Click a cabinet door or focus it and press Space to swing it open.
- **[Data Explorer](https://sodium-ui.dev/preview?example=data-explorer)** — Try the sample bike trips or open a local CSV. Filter by a histogram range, copy a whole row into a spreadsheet or export a selection. Your data stays in the browser.
- **[Conference Schedule](https://sodium-ui.dev/templates/conference-schedule)** — Browse a two-day program in your time zone, find overlapping sessions and download your saved talks as an .ics file.
- **[Benchmark Report](https://sodium-ui.dev/templates/benchmark-report)** — Pin peak memory for v1.2 and switch from P50 to P95. See where the change in memory use reverses, then export the comparison as CSV. The example uses simulated builds.

Each demo includes source for both frameworks. Choose **React** or **Solid** to get the matching code, registry files, and install prompt for your coding agent.

## Sodium MCP

Sodium MCP lets your coding agent click through a page in local Chromium and show you what happened between screenshots. It works with any web framework.

Use `sodium_components` to find related examples and read their source without opening a browser. For example, `{"layer":"template","uses":"histogram"}` finds pages with a histogram. If the tool lists `source`, try `{"name":"data-explorer","source":"example","framework":"react"}` for the complete React example and its preview link.

**One click, nine frames.** Click **Swap image** in [Slat Reveal](https://sodium-ui.dev/components/slat-reveal) and watch the wave appear from top to bottom. Read the capture from left to right. At 322 ms, the top slats already show the wave while the orbital drawing is still visible below.

![Nine frames of Slat Reveal, from before the click to 1039 ms afterward. Horizontal strips turn in sequence until the wave fills the image.](docs/images/slat-reveal-frames.webp)

<details>
<summary>Compare the same click with reduced motion</summary>

With reduced motion enabled, the same click reveals the wave in a single 150 ms fade.

<a href="https://sodium-ui.dev/components/slat-reveal">
  <img src="docs/images/slat-reveal-comparison.png" alt="Slat Reveal during the same click. On the left the wave appears in strips. On the right the whole wave fades in together." width="1000">
</a>

</details>

With Node.js 22.18 or later and Chrome or Chromium installed, configure your MCP client to launch `npx -y sodium-mcp@0.4.0` over stdio. [npm package](https://www.npmjs.com/package/sodium-mcp) · [Copy the client configuration](https://sodium-ui.dev/docs/mcp#connect)

**Try it with your agent**

> Open https://sodium-ui.dev/components/slat-reveal and record a click on “Swap image”. Show me nine timestamped frames, from before the click through the final image. Include the middle of the transition so I can see how the slats turn.

## Develop locally

Use Node.js 26 and pnpm 12.9.0. From the repository root:

```sh
mise install
pnpm install
pnpm dev
```

Open `http://localhost:5173` for the docs and live playgrounds. Work on the site in [site/](site/), the registry in [sodium/](sodium/), or the MCP server in [sodium-mcp/](sodium-mcp/).

For repeat installations, `pnpm setup:deps` uses the frozen workspace lockfile and prefers packages in the local pnpm store. Add `--offline` to require a warm store.

### Checks

| Command                       | Scope                                                   |
| ----------------------------- | ------------------------------------------------------- |
| `pnpm check`                  | Changes since `origin/main`, including uncommitted work |
| `pnpm check --changed`        | Staged, unstaged and new files since `HEAD`             |
| `pnpm check --changed <base>` | Changes since the merge base with a branch or commit    |
| `pnpm check --full`           | Every check                                             |
| `pnpm check --full --force`   | Every check with Turborepo cache reads disabled         |

Both stages run by default. Use `--static` for format, lint, unit tests, registry tests and isolated consumer installations. Use `--browser` for the selected builds and Playwright tests. Turborepo reuses successful tasks and restores their outputs from `.turbo/cache`. Browser results also depend on the selected tests, browser version and shard. Add `--force` to any command to rerun its tasks. Screenshot runs always bypass task cache reads.

GitHub Actions checks each push to `dev` once. This repository's `dev` → `main` pull request uses those checks when opened, reopened or updated. All other pull requests run their own checks, including pull requests from a fork's `dev` branch.

CI compares against a successful `dev` commit that is an ancestor of the checkout. For a pull request run, that commit must also contain the base commit. Without a usable baseline, pull requests compare against their base and pushes run the full suite. A manual Check run forces the full suite.

The runner checks the diff before downloading dependencies. An unchanged tree needs no setup beyond Node. Formatting-only changes such as a root README edit use a small Oxfmt cache and run `format:check` in all three workspaces. Other changes and site deployments use the frozen workspace and Turborepo. CI groups caches by OS, architecture and Node major version. It caches pnpm separately so prepared browser jobs can skip it. If the workspace cache is missing, CI runs `pnpm install --frozen-lockfile`.

Small changes finish in one job. For larger runs, CI builds once, lists Playwright tests and balances up to four shards by estimated runtime. The shards start after static checks pass. To reproduce a shard, use the same base and shard numbers shown in Actions, for example `pnpm check --changed <base> --browser --shard 2/4 --force`. CI retries failed tests once with tracing and fails on flaky results. A failed browser job uploads its own HTML report and cancels the remaining shards.

Playwright discovers specs from [its project configuration](playwright.config.ts). Group component tests under `test.describe(item.name, ...)` and shared checks under `test.describe("shared", ...)`. New projects and unrecognized groups run by default on browser plans. If a suite needs another build, declare it in [turbo.json](turbo.json) and register its task and output directory in [checks.ts](scripts/checks.ts). See the [contributor guide](AGENTS.md) and [registry guide](sodium/README.md#contribute) for package checks and new components.

Parity compares rendered markup and agent state of the React and Solid examples. On a mismatch, it attaches both snapshots to the test result. Playground tests exercise every live preview and framework switching on representative pages. Set `SODIUM_SCREENSHOTS=1` to save block layout screenshots to `tests/results/free-blocks/`. MCP integration runs one MCP server per worker against the built site, both registry downloads and, for MCP changes, standalone HTML fixtures.

To run a suite directly, build first (`pnpm build`, `pnpm --dir sodium-mcp build` or `pnpm --dir sodium parity:build`), then run `pnpm exec playwright test --project playgrounds -g project-board`. Add `--last-failed` to rerun only the tests that failed.

## License

Sodium is [MIT-licensed](LICENSE). The underlying [UI SDK](https://ui-sdk.dev) packages use Apache-2.0.
