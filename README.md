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

## Design skills

- [extract-taste](sodium-mcp/skills/extract-taste/SKILL.md) turns a visual reference into editable tokens and specimens, then applies them to a new example. Try “Extract the design language from this screenshot and use it for a settings panel.”
- [improve-ui](sodium-mcp/skills/improve-ui/SKILL.md) traces a user task, identifies friction, and verifies requested fixes in the running interface. Try “Improve the keyboard flow for this filter menu and check where focus lands when it closes.”

From your app directory, point the skills CLI at your local Sodium checkout.

```sh
npx skills add /path/to/sodium/sodium-mcp/skills --skill extract-taste improve-ui
```

Connect [Sodium MCP](#sodium-mcp) for live inspection, interaction recordings and registry lookup. Both skills can also work from screenshots or source.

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
pnpm setup:hooks
pnpm dev
```

Open `http://localhost:5173` for the docs and live playgrounds. Work on the site in [site/](site/), the registry in [sodium/](sodium/), or the MCP server in [sodium-mcp/](sodium-mcp/).

Run `pnpm check` for changes since `origin/main`, including uncommitted work. Use `pnpm check --full` for every release check. See the [contributor guide](AGENTS.md) for browser tests, package checks, and the release workflow, and the [registry guide](sodium/README.md#contribute) for adding a component or block.

## License

Sodium is [MIT-licensed](LICENSE). The underlying [UI SDK](https://ui-sdk.dev) packages use Apache-2.0.
