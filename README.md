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

## Try the banner in your app

The wordmark above is [Flicker Grid](https://sodium-ui.dev/blocks/flicker-grid). Open the demo and press **Pulse grid** to send a ripple through the letters. You can use the same component with your own text.

**React 19.** In a project with shadcn configured and `@/` mapped to `src/`, add Flicker Grid and its dependencies with the CLI:

```sh
npx shadcn@latest add https://sodium-ui.dev/r/react/flicker-grid.json
```

**Solid 2.** Select **Solid** in the [setup guide](https://sodium-ui.dev/docs) to configure the framework packages and path alias. The [Solid Flicker Grid instructions](https://sodium-ui.dev/r/solid/flicker-grid.md) list the registry items in install order. Copy each file to its declared `target`.

With the plain CSS theme, import `src/styles/sodium.css` once in your app entry. Then render the grid in either framework:

```tsx
import { FlickerGrid } from "@/components/ui/flicker-grid"

export default function Banner() {
  return <FlickerGrid text="HELLO" interactive showControls />
}
```

## Explore the demos

- **[Button](https://sodium-ui.dev/components/button)** — Press **Save changes** to try an async action. The button shows pending feedback and guards against repeat presses.
- **[Product Configurator](https://sodium-ui.dev/blocks/product-configurator)** — Choose a walnut finish, change the shelf width, and watch the quote update. Click a cabinet door or focus it and press Space to swing it open.

Each demo includes source for both frameworks. Choose **React** or **Solid** to get the matching code, registry files, and install prompt for your coding agent.

## Sodium MCP

Sodium MCP lets your coding agent click through a page in local Chromium and show you what happened between screenshots. It works with any web framework.

**What happens when someone turns on reduced motion?** We recorded the same **Swap image** click twice in [Slat Reveal](https://sodium-ui.dev/blocks/slat-reveal). By default, eight horizontal slats turn in sequence. With reduced motion enabled, the wave fades in as a single image over 150 ms. Both clicks reveal the same artwork.

<a href="https://sodium-ui.dev/blocks/slat-reveal">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/images/slat-reveal-comparison.png">
    <img src="docs/images/slat-reveal-comparison.gif" alt="Two recordings of the same click. On the left, strips of a wave appear over an orbital drawing. On the right, the whole wave fades in together." width="1000">
  </picture>
</a>

With Node.js 22.18 or later and Chrome or Chromium installed, configure your MCP client to launch `npx -y sodium-mcp@0.3.0` over stdio. [npm package](https://www.npmjs.com/package/sodium-mcp) · [Copy the client configuration](https://sodium-ui.dev/docs/mcp#connect)

**Try it with your agent**

> Open https://sodium-ui.dev/blocks/slat-reveal and record a click on “Swap image”. Reopen the page with reduced motion enabled and record the same click. Show the two captures side by side. Which animations changed, and did both clicks reveal the wave?

## Develop locally

Use Node.js 26 and pnpm 12.9.0. From the repository root:

```sh
mise install
pnpm install
pnpm setup:hooks
pnpm dev
```

Open `http://localhost:5173` for the docs and live playgrounds. Work on the site in [site/](site/), the registry in [sodium/](sodium/), or the MCP server in [sodium-mcp/](sodium-mcp/).

Run `pnpm lint` and `pnpm build` for site changes. See the [contributor guide](AGENTS.md) for browser tests, package checks, and the release workflow, and the [registry guide](sodium/README.md#contribute) for adding a component or block.

## License

Sodium is [MIT-licensed](LICENSE). The underlying [UI SDK](https://ui-sdk.dev) packages use Apache-2.0.
