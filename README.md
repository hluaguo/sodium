<h1>
  <a href="https://sodium-ui.dev/blocks/flicker-grid">
    <picture>
      <source media="(prefers-reduced-motion: reduce)" srcset="docs/images/sodium-flicker-grid.png">
      <img src="docs/images/sodium-flicker-grid.gif" alt="Sodium" width="1024">
    </picture>
  </a>
</h1>

**Sodium gives you UI components, application blocks, and motion effects for React 19 and Solid 2.** Copy the TypeScript and CSS into your app and edit them there. Both implementations share the same styles and design tokens.

[Use headless primitives](https://sodium-ui.dev/primitives) · [Browse components](https://sodium-ui.dev/components) · [Explore blocks and motion](https://sodium-ui.dev/blocks) · [Try page templates](https://sodium-ui.dev/templates) · [Read the setup guide](https://sodium-ui.dev/docs) · [Sodium MCP](#sodium-mcp)

## Start a project

[Choose examples and download a Vite starter](https://sodium-ui.dev/starter). Mix components, variants, blocks, motion effects and page templates. The ZIP includes editable TypeScript, local Geist fonts, shared dependencies and your choice of React or Solid with CSS or Tailwind v4.

Open the [dashboard preset](https://sodium-ui.dev/starter?items=interactive-metric-card,histogram,activity-heatmap&layout=page&spans=6,6,12&heading=Operations) to compose one responsive page. Select a section to set its width, use **Alt + ↑/↓** to reorder it, and switch to **Phone** to check how the sections stack. **Copy preview** shares the standalone page. **Copy link** shares the editable project. Both ZIP formats include `src/sodium-page.tsx` and its layout CSS.

Bookmark examples as you browse or press **S** on a component, block or template page. Open **Saved examples** to revisit them, copy a project link or load the set into the starter. Bookmarks persist in this browser. The link includes the example IDs, framework and token system.

Reorder the examples with the arrows below the list or press **Alt + ↑** or **Alt + ↓** on a focused example. The selected example opens first when someone follows the project link or runs the downloaded app.

Open **Theme** to adjust spacing, corner radii and primary colors in both modes. Copy the CSS for an existing app or share a project link with your examples and theme. Choose **View files** to search the generated project and copy or download individual files, including the theme overrides in `src/app.css`.

For a **Vite app**, extract the ZIP and run `npm install` and `npm run dev`. Use `npm run dev:agent` to enable local inspection with [Sodium MCP](#sodium-mcp). The UI SDK bridge stays off in normal development and production builds.

Run `npm run build:html` in a downloaded Vite app to bundle the examples, styles, fonts and license notices in one `dist/sodium.html` file. Open it directly in a browser, even offline.

For an existing app, choose **Source only**. The ZIP includes the selected source, shared dependencies, examples, theme and an integration guide in `SODIUM.md`. **Copy install prompt** gives your coding agent the matching registry docs, variant names and theme overrides.

Every example also has a [standalone preview](https://sodium-ui.dev/preview?example=benchmark-report). Open **Install** on an item or **Code** on a variant to copy its preview link or iframe embed. Links keep the selected color scheme. Embeds follow the browser theme by default.

On a component page, expand **Customize** and choose **Copy playground link** to reopen those controls. The preview and embed reflect the edited settings. Only the controls in Customize go into the link, so form entries and other interactions stay local. The starter ZIP always includes the original complete example.

For a single behavior, open **Code** on the [primitives page](https://sodium-ui.dev/primitives#distribution). Each ZIP includes a framework-free TypeScript example and the source files it needs. You can also ask Sodium MCP for a primitive by name to get the example and Markdown guide.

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
| [sodium-mcp](skills/sodium-mcp/SKILL.md)       | Record interactions, compare motion frame by frame or look up a Sodium component. |

Run this from your app directory and select the skills you want.

```sh
npx skills add hluaguo/sodium
```

To install one skill, run `npx skills add hluaguo/sodium --skill improve-ui` with the name you want. From a local checkout, use `npx skills add /path/to/sodium/skills`.

You can also list the skills from the [site registry](https://sodium-ui.dev/.well-known/agent-skills/index.json) with `npx skills add https://sodium-ui.dev --list`.

Connect [Sodium MCP](#sodium-mcp) for live inspection and recording. The two design skills also work with screenshots or source alone.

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

**One click, nine frames.** Click **Swap image** in [Slat Reveal](https://sodium-ui.dev/blocks/slat-reveal) and watch the wave appear from top to bottom. Read the capture from left to right. At 322 ms, the top slats already show the wave while the orbital drawing is still visible below.

![Nine frames of Slat Reveal, from before the click to 1039 ms afterward. Horizontal strips turn in sequence until the wave fills the image.](docs/images/slat-reveal-frames.webp)

<details>
<summary>Watch the replay alongside reduced motion</summary>

With reduced motion enabled, the same click reveals the wave in a single 150 ms fade.

<a href="https://sodium-ui.dev/blocks/slat-reveal">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/images/slat-reveal-comparison.png">
    <img src="docs/images/slat-reveal-comparison.gif" alt="Two recordings of the same click. On the left, strips of a wave appear over an orbital drawing. On the right, the whole wave fades in together." width="1000">
  </picture>
</a>

</details>

With Node.js 22.18 or later and Chrome or Chromium installed, configure your MCP client to launch `npx -y sodium-mcp@0.3.1` over stdio. [npm package](https://www.npmjs.com/package/sodium-mcp) · [Copy the client configuration](https://sodium-ui.dev/docs/mcp#connect)

**Try it with your agent**

> Open https://sodium-ui.dev/blocks/slat-reveal and record a click on “Swap image”. Show me nine timestamped frames, from before the click through the final image. Include the middle of the transition so I can see how the slats turn.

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

GitHub Actions checks each push to `dev` once. When a push updates this repository's `dev` → `main` pull request, the pull request shows the push checks. GitHub marks the duplicate workflow as skipped before it allocates a runner. Opening or reopening a pull request, updating another branch or pushing to a fork's pull request still runs the pull request checks.

CI compares against a successful `dev` commit that is an ancestor of the checkout. For a pull request run, that commit must also contain the base commit. Without a usable baseline, pull requests compare against their base and pushes run the full suite. A manual Check run forces the full suite.

The runner checks the diff before downloading dependencies. An unchanged tree needs no setup beyond Node. Formatting-only changes such as a root README edit use a small Oxfmt cache and run `format:check` in all three workspaces. Other changes use the frozen workspace and Turborepo. CI caches pnpm separately so prepared browser jobs can skip it. If the workspace cache is missing, CI runs `pnpm install --frozen-lockfile`.

Small changes finish in one job. For larger runs, CI builds once, lists Playwright tests and balances up to 12 shards by estimated runtime. Static checks run alongside those shards. To reproduce a shard, use the same base and shard numbers shown in Actions, for example `pnpm check --changed <base> --browser --shard 2/8 --force`. CI retries failed tests once with tracing, fails on flaky results and merges failure reports into HTML.

Playwright discovers specs from [its project configuration](playwright.config.ts). Group component tests under `test.describe(item.name, ...)` and shared checks under `test.describe("shared", ...)`. New projects and unrecognized groups run by default on browser plans. If a suite needs another build, declare it in [turbo.json](turbo.json) and register its task and output directory in [checks.ts](scripts/checks.ts). See the [contributor guide](AGENTS.md) and [registry guide](sodium/README.md#contribute) for package checks and new components.

Parity compares rendered markup and agent state of the React and Solid examples. On a mismatch, it attaches both snapshots to the test result. Playground tests exercise every live preview and framework switching on representative pages. Set `SODIUM_SCREENSHOTS=1` to save block layout screenshots to `tests/results/free-blocks/`. MCP integration runs one MCP server per worker against the built site, both registry downloads and, for MCP changes, standalone HTML fixtures.

To run a suite directly, build first (`pnpm build`, `pnpm --dir sodium-mcp build` or `pnpm --dir sodium parity:build`), then run `pnpm exec playwright test --project playgrounds -g project-board`. Add `--last-failed` to rerun only the tests that failed.

## License

Sodium is [MIT-licensed](LICENSE). The underlying [UI SDK](https://ui-sdk.dev) packages use Apache-2.0.
