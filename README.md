<h1>
  <a href="https://sodium-ui.dev/blocks/flicker-grid">
    <picture>
      <source media="(prefers-reduced-motion: reduce)" srcset="docs/images/sodium-flicker-grid.png">
      <img src="docs/images/sodium-flicker-grid.gif" alt="Sodium" width="1024">
    </picture>
  </a>
</h1>

**Sodium gives you UI components, application blocks, and motion effects for React 19 and Solid 2.** Copy the TypeScript and CSS into your app and edit them there. Both implementations share the same styles and design tokens.

[Browse components](https://sodium-ui.dev/components) · [Explore blocks and motion](https://sodium-ui.dev/blocks) · [Read the setup guide](https://sodium-ui.dev/docs) · [Sodium MCP](#sodium-mcp)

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

Each demo includes source for both frameworks. Choose **React** or **Solid** to get the matching code, registry files, and install prompt for your coding agent.

## Sodium MCP

Sodium MCP lets your coding agent click through a page in local Chromium and show you what happened between screenshots. It works with any web framework.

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

Run `pnpm check` for changes since `origin/main`, including uncommitted work. Use `pnpm check --full` to run every check. See the [contributor guide](AGENTS.md) for browser tests and package checks, and the [registry guide](sodium/README.md#contribute) for adding a component or block.

GitHub Actions runs the same command on pull requests and pushes to `dev`, split with `--shard i/4`. Shard 1 runs the static and shared page checks, the last shard runs MCP integration, and every shard checks its share of components. Locally, independent jobs share a pool of up to five slots. Set `SODIUM_CHECK_JOBS=2` to limit concurrent jobs on a smaller machine. Browser workers run the slowest measured cases first. See `tests/results/checks.json` for job durations, cache hits, case timings and browser driver CPU and peak memory. Driver measurements exclude Chromium subprocesses.

The site build, registry tests and consumer installations share one production registry. The runner verifies cached site output in `dist/` and reuses successful registry lint and tests, consumer compilations and browser checks. Consumer results follow each component's dependencies and demos. `pnpm check --full` bypasses these caches.

Parity compares rendered markup and agent state in Chromium. Root checks save text snapshots only for mismatches. Playground checks exercise framework switching on representative pages and keep the layout and interaction checks for all selected demos. Run `node tests/playgrounds/run.ts project-board` after a site build to save screenshots for review. Direct `pnpm build` and `pnpm --dir sodium parity button` also run fresh, and direct parity runs save every comparison.

MCP integration runs up to three independent browser sessions at once, capped by `SODIUM_CHECK_JOBS`. Site and component changes check the built site and both registry downloads. MCP server and harness changes also exercise standalone HTML fixtures. The timing report counts the selected groups separately. To run both directly after building the site and MCP package, use `node tests/mcp/smoke.ts`.

## License

Sodium is [MIT-licensed](LICENSE). The underlying [UI SDK](https://ui-sdk.dev) packages use Apache-2.0.
