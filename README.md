<h1>
  <a href="https://sodium-ui.dev">
    <picture>
      <source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: dark)" srcset="docs/images/hero-dark-still.webp">
      <source media="(prefers-reduced-motion: reduce)" srcset="docs/images/hero-light-still.webp">
      <source media="(prefers-color-scheme: dark)" srcset="docs/images/hero-dark.webp">
      <img src="docs/images/hero-light.webp" alt="Sodium. The words “Feel the motion of agents” ride an easing curve as it changes shape." width="100%">
    </picture>
  </a>
</h1>

**Your app can move like the ones people screen-record.** Sodium gives you 250+ interface pieces, each built for both React 19 and Solid 2, and 80+ product films you can edit like code. It also gives your coding agent a way to watch motion frame by frame. All of it is free, and the source is yours once you copy it in.

[Browse the library](https://sodium-ui.dev/library) · [Get started](https://sodium-ui.dev/docs) · [Frames](https://sodium-ui.dev/frames/) · [Sodium MCP](#sodium-mcp) · [Agent skills](#agent-skills)

## 250+ pieces, from a button to a whole site

Everything below is a recording of a live demo. Click one and play with it.

<table>
  <tr>
    <td width="33%" valign="top">
      <a href="https://sodium-ui.dev/components/split-flap">
        <picture>
          <source media="(prefers-reduced-motion: reduce)" srcset="site/stills/ui/split-flap.webp">
          <img src="docs/images/library/split-flap.webp" alt="A departure board flips from Gate 12 Boarding to Build 4821 Passed" width="100%">
        </picture>
      </a>
      <br><strong><a href="https://sodium-ui.dev/components/split-flap">Split Flap</a></strong><br>A departure board for status messages
    </td>
    <td width="33%" valign="top">
      <a href="https://sodium-ui.dev/components/easing-editor">
        <picture>
          <source media="(prefers-reduced-motion: reduce)" srcset="site/stills/ui/easing-editor.webp">
          <img src="docs/images/library/easing-editor.webp" alt="A handle is dragged and the easing curve and its coordinates follow" width="100%">
        </picture>
      </a>
      <br><strong><a href="https://sodium-ui.dev/components/easing-editor">Easing Editor</a></strong><br>Drag a curve and copy its CSS
    </td>
    <td width="33%" valign="top">
      <a href="https://sodium-ui.dev/components/morph-card">
        <picture>
          <source media="(prefers-reduced-motion: reduce)" srcset="site/stills/ui/morph-card.webp">
          <img src="docs/images/library/morph-card.webp" alt="A card grows from a grid into a detail view and returns" width="100%">
        </picture>
      </a>
      <br><strong><a href="https://sodium-ui.dev/components/morph-card">Morph Card</a></strong><br>A card opens into its own detail view
    </td>
  </tr>
  <tr>
    <td width="33%" valign="top">
      <a href="https://sodium-ui.dev/components/slat-reveal">
        <picture>
          <source media="(prefers-reduced-motion: reduce)" srcset="docs/images/library/slat-reveal-still.webp">
          <img src="docs/images/library/slat-reveal.webp" alt="Horizontal slats turn from one drawing to another" width="100%">
        </picture>
      </a>
      <br><strong><a href="https://sodium-ui.dev/components/slat-reveal">Slat Reveal</a></strong><br>One picture turns into the next
    </td>
    <td width="33%" valign="top">
      <a href="https://sodium-ui.dev/blocks/product-configurator">
        <picture>
          <source media="(prefers-reduced-motion: reduce)" srcset="site/stills/ui/product-configurator.webp">
          <img src="docs/images/library/product-configurator.webp" alt="A shelf changes finish, width and base while the price updates" width="100%">
        </picture>
      </a>
      <br><strong><a href="https://sodium-ui.dev/blocks/product-configurator">Product Configurator</a></strong><br>A block with a live preview and quote
    </td>
    <td width="33%" valign="top">
      <a href="https://sodium-ui.dev/templates/saas-landing">
        <picture>
          <source media="(prefers-reduced-motion: reduce)" srcset="site/stills/ui/saas-landing.webp">
          <img src="docs/images/library/saas-landing.webp" alt="A dark landing page with an orbiting particle ring" width="100%">
        </picture>
      </a>
      <br><strong><a href="https://sodium-ui.dev/templates/saas-landing">SaaS Landing</a></strong><br>A template for a whole product site
    </td>
  </tr>
</table>

| [Components](https://sodium-ui.dev/components) | [Blocks](https://sodium-ui.dev/blocks) | [Templates](https://sodium-ui.dev/templates) | [Primitives](https://sodium-ui.dev/primitives) |
| ---------------------------------------------- | -------------------------------------- | -------------------------------------------- | ---------------------------------------------- |
| 130+ styled controls and effects               | 75+ complete app sections              | 10 full pages and workflows                  | 30+ unstyled mechanics                         |

- **React and Solid get the same library.** Every piece ships for both, and automated tests compare their markup and behavior.
- **Agents can use what you build.** Controls expose their state and actions through [UI SDK](https://ui-sdk.dev), so an agent can press the button without guessing at pixels.
- **The styling is plain CSS.** Change the design tokens to restyle everything, or use the Tailwind v4 theme.

### Add one in a single command

In a React project with [shadcn](https://ui.shadcn.com/docs/cli) set up, run:

```sh
npx shadcn@latest add @sodium/easing-editor
```

Import `src/styles/sodium.css` once in your app, then import the component from `@/components/ui/easing-editor`.

For Solid, or to let your agent do the work, paste this:

```text
Read https://sodium-ui.dev/llms.txt and set up Sodium for my framework.
Then add Easing Editor and show me where you used it.
```

Every item page also has an **Install** panel with the files and packages it needs.

## 80+ product films you can edit like code

[Sodium Frames](https://sodium-ui.dev/frames/) gives your launch a film that looks commissioned. Every shot below is animated in TypeScript. Change the words, drop in your photo or screen recording, and retime the action by name.

<table>
  <tr>
    <td width="33%" valign="top">
      <a href="https://sodium-ui.dev/frames/instant-sole">
        <picture>
          <source media="(prefers-reduced-motion: reduce)" srcset="frames/kit/library/posters/instant-sole.webp">
          <img src="docs/images/frames/instant-sole.webp" alt="A running shoe separates into its layers and lands" width="100%">
        </picture>
      </a>
      <br><strong><a href="https://sodium-ui.dev/frames/instant-sole">Instant Sole</a></strong><br>A shoe comes apart in flight
    </td>
    <td width="33%" valign="top">
      <a href="https://sodium-ui.dev/frames/out-of-office">
        <picture>
          <source media="(prefers-reduced-motion: reduce)" srcset="frames/kit/library/posters/out-of-office.webp">
          <img src="docs/images/frames/out-of-office.webp" alt="A toggle in the words Out of office opens onto a photo of poppies" width="100%">
        </picture>
      </a>
      <br><strong><a href="https://sodium-ui.dev/frames/out-of-office">Out of Office</a></strong><br>A switch finishes the sentence
    </td>
    <td width="33%" valign="top">
      <a href="https://sodium-ui.dev/frames/loudhailer">
        <picture>
          <source media="(prefers-reduced-motion: reduce)" srcset="frames/kit/library/posters/loudhailer.webp">
          <img src="docs/images/frames/loudhailer.webp" alt="The word LOUDER grows out of a red cone" width="100%">
        </picture>
      </a>
      <br><strong><a href="https://sodium-ui.dev/frames/loudhailer">Loudhailer</a></strong><br>A word gets louder
    </td>
  </tr>
  <tr>
    <td width="33%" valign="top">
      <a href="https://sodium-ui.dev/frames/slat-turn">
        <picture>
          <source media="(prefers-reduced-motion: reduce)" srcset="frames/kit/library/posters/slat-turn.webp">
          <img src="docs/images/frames/slat-turn.webp" alt="Billboard prisms turn from a lamp to a swimmer walking past beach huts" width="100%">
        </picture>
      </a>
      <br><strong><a href="https://sodium-ui.dev/frames/slat-turn">Slat Turn</a></strong><br>A billboard changes its poster
    </td>
    <td width="33%" valign="top">
      <a href="https://sodium-ui.dev/frames/one-line">
        <picture>
          <source media="(prefers-reduced-motion: reduce)" srcset="frames/kit/library/posters/one-line.webp">
          <img src="docs/images/frames/one-line.webp" alt="A single line draws a long dog" width="100%">
        </picture>
      </a>
      <br><strong><a href="https://sodium-ui.dev/frames/one-line">One Line</a></strong><br>A dog drawn without lifting the pen
    </td>
    <td width="33%" valign="top">
      <a href="https://sodium-ui.dev/frames/citrus-mill">
        <picture>
          <source media="(prefers-reduced-motion: reduce)" srcset="frames/kit/library/posters/citrus-mill.webp">
          <img src="docs/images/frames/citrus-mill.webp" alt="An enamel spice mill opens, separates and reassembles" width="100%">
        </picture>
      </a>
      <br><strong><a href="https://sodium-ui.dev/frames/citrus-mill">Citrus Mill</a></strong><br>An enamel mill shows its burrs
    </td>
  </tr>
</table>

[Browse every film](https://sodium-ui.dev/frames/) · [Read the Frames guide](frames/README.md)

## Sodium MCP

**Your agent writes animations it has never seen. Now it can watch them.** Sodium MCP clicks through your page in local Chromium and hands back timestamped frames of everything between the click and the final state. It works with any web framework.

Here is one click, caught in nine frames:

![Nine frames of Slat Reveal, from before the click to 1039 ms afterward. Horizontal strips turn in sequence until the wave fills the image.](docs/images/slat-reveal-frames.webp)

You need Node.js 22.18 or later and Chrome or Chromium.

```sh
claude mcp add sodium-mcp -- npx -y sodium-mcp
```

```sh
codex mcp add sodium-mcp -- npx -y sodium-mcp
```

Then ask for the recording above:

> Open https://sodium-ui.dev/components/slat-reveal and record a click on “Swap image”. Show me nine timestamped frames, from before the click through the final image.

[Set up another client](https://sodium-ui.dev/docs/mcp#connect) · [All tools](sodium-mcp/README.md)

## Agent skills

**Fix the janky motion in the app you already have.** One command, any framework, no Sodium components needed.

```sh
npx skills add hluaguo/sodium --skill review-motion
```

Then ask your agent to “review the motion in this project and fix the worst five transitions.”

![The same share menu 200 milliseconds after a click. Before the fix only a sliver is open. After the fix the whole menu is ready to use.](docs/images/review-motion.webp)

This is a test menu 200 ms after the click. On the left, its height animates for 600 ms. On the right, the skill replaced that with a 220 ms fade and scale from the button.

| Skill                                          | Use it to                                                             |
| ---------------------------------------------- | --------------------------------------------------------------------- |
| [review-motion](skills/review-motion/SKILL.md) | Find and fix slow, janky or inaccessible transitions                  |
| [improve-ui](skills/improve-ui/SKILL.md)       | Trace a task through your interface and fix what gets in the way      |
| [extract-taste](skills/extract-taste/SKILL.md) | Turn a reference you like into design tokens and an original example  |
| [sodium-motion](skills/sodium-motion/SKILL.md) | Make a product video from an interaction, a brief or a reference clip |
| [sodium-mcp](skills/sodium-mcp/SKILL.md)       | Record interactions and compare motion frame by frame                 |
| [sodium-cli](skills/sodium-cli/SKILL.md)       | Run the same browser checks from the terminal                         |

Run `npx skills add hluaguo/sodium` to choose from the full list. [See example prompts](https://sodium-ui.dev/docs/skills).

## Contribute

With Node.js 26 and pnpm 12.9.0:

```sh
pnpm install
pnpm dev
```

Open `http://localhost:5173` for the site and live playgrounds. The [contributing guide](docs/contributing.md) covers the repository, checks and CI.

## License

Sodium is [MIT-licensed](LICENSE). The underlying [UI SDK](https://ui-sdk.dev) packages use Apache-2.0.
