import { For, Show } from "solid-js"
import { RULES } from "@registry/agent-docs"
import { components, FRAMEWORK_INFO, freeBlocks } from "@registry/registry"
import { TextBlock } from "../lib/code"
import { framework, FrameworkSwitch } from "../lib/framework"
import { ArrowRightIcon } from "../lib/icons"

const label = () => FRAMEWORK_INFO[framework()].label
const isReact = () => framework() === "react"

const origin = () => location.origin

function Installation() {
  return (
    <article class="doc" data-agent-hidden>
      <header class="doc-head">
        <div class="doc-head-bar">
          <p class="eyebrow">Getting started</p>
          <FrameworkSwitch />
        </div>
        <h1>Installation</h1>
        <p class="lede">
          Sodium isn't an npm package. Your agent, or you, copies each component's source into your app, so you own it
          and can change anything.
        </p>
      </header>

      <h2>With an agent</h2>
      <p>Paste this into Claude Code, Cursor or any coding agent inside a {label()} project:</p>
      <TextBlock
        class="prompt-block"
        text={`Read ${origin()}/llms.txt. This project uses ${isReact() ? "React" : "Solid 2"}. Set up Sodium (theme first), then add the Button, Input and Dialog components from its ${framework()} registry, following the rules in that file.`}
      />
      <p>
        The agent reads <a href="/llms.txt">llms.txt</a>, fetches each item from{" "}
        <code>/r/{framework()}/&lt;name&gt;.json</code>, and writes the files. Every component page also has a{" "}
        <strong>Copy prompt</strong> button with the exact steps for that component.
      </p>

      <h2>By hand</h2>
      <ol class="steps">
        <Show
          when={isReact()}
          fallback={
            <li>
              Start from a Solid 2 app. Sodium needs <code>solid-js</code> and <code>@solidjs/web</code> 2.x.
              <TextBlock text="npm init solid@latest" />
            </li>
          }
        >
          <li>
            Start from a React 19 app: Vite, Next.js or anything else that runs React.
            <TextBlock text="npm create vite@latest my-app -- --template react-ts" />
          </li>
        </Show>
        <li>
          Install ui-sdk, which provides the behavior.
          <TextBlock text={`npm install @ui-sdk/${framework()} @ui-sdk/core`} />
        </li>
        <li>
          With Vite, keep ui-sdk's core out of pre-bundling, so your app and <code>@ui-sdk/{framework()}</code> share one
          copy.
          <TextBlock
            title="vite.config.ts"
            text={
              isReact()
                ? `import react from "@vitejs/plugin-react"\nimport { defineConfig } from "vite"\n\nexport default defineConfig({\n  plugins: [react()],\n  optimizeDeps: { exclude: ["@ui-sdk/core"] },\n  resolve: { alias: { "@": "/src" } },\n})`
                : `import solid from "@solidjs/vite-plugin"\nimport { defineConfig } from "vite"\n\nexport default defineConfig({\n  plugins: [solid()],\n  optimizeDeps: { exclude: ["@ui-sdk/core"] },\n  resolve: { alias: { "@": "/src" } },\n})`
            }
          />
        </li>
        <li>
          Copy the theme to <code>src/styles/sodium.css</code> from <a href={`/r/${framework()}/theme.json`}>/r/{framework()}/theme.json</a>{" "}
          and import it once, first.
          <TextBlock title={isReact() ? "src/main.tsx" : "src/index.tsx"} text={`import "./styles/sodium.css"`} />
        </li>
        <li>
          Copy components from their pages into <code>src/components/ui/</code>. Each is a <code>.tsx</code> file and a{" "}
          <code>.css</code> file it imports itself, so you only load the CSS you use.
          <Show when={isReact()}>
            {" "}
            The registry follows shadcn's schema, so <code>npx shadcn@latest add {origin()}/r/react/button.json</code> works
            too.
          </Show>
        </li>
      </ol>

      <h2>Theming</h2>
      <p>
        Every color, radius, size and duration is a <code>--sd-*</code> custom property. Override them in your own CSS;
        dark mode follows <code>prefers-color-scheme</code> or <code>data-theme="dark"</code> on <code>&lt;html&gt;</code>.
      </p>
      <TextBlock
        title="src/styles/app.css"
        text={`:root {\n  --sd-radius: 0.5rem;\n  --sd-primary: oklch(0.209 0 0);\n}`}
      />

      <h2>Rules for agents</h2>
      <p>Sodium's prompts for {label()} include these rules:</p>
      <ul>
        <For each={RULES[framework()]}>{(rule) => <li>{rule}</li>}</For>
      </ul>

      <nav class="pager" aria-label="Next steps">
        <a href="/components">
          <span class="pager-dir">
            Explore <ArrowRightIcon />
          </span>
          <strong>{components.filter((c) => !c.block).length} Components</strong>
          <span class="pager-cat">Live interactive primitives</span>
        </a>
        <a href="/docs/agents" class="next">
          <span class="pager-dir">
            Next guide <ArrowRightIcon />
          </span>
          <strong>Agents</strong>
          <span class="pager-cat">llms.txt &amp; runtime bridge</span>
        </a>
      </nav>
    </article>
  )
}

function AgentsGuide() {
  return (
    <article class="doc" data-agent-hidden>
      <header class="doc-head">
        <div class="doc-head-bar">
          <p class="eyebrow">Getting started</p>
          <FrameworkSwitch />
        </div>
        <h1>Agents</h1>
        <p class="lede">
          Agents meet Sodium twice: when they build your UI, and when they use it. Sodium is designed for both.
        </p>
      </header>

      <h2>Building: docs made for agents</h2>
      <ul class="spaced">
        <li>
          <a href="/llms.txt">/llms.txt</a> indexes every component with a one-line description and links for React and
          Solid. <a href={`/r/${framework()}/llms-full.txt`}>/r/{framework()}/llms-full.txt</a> has every {label()} doc in
          one file.
        </li>
        <li>
          <code>/r/{framework()}/&lt;name&gt;.md</code> is the Markdown twin of each component page: install steps, usage,
          props, styling hooks, agent actions and keyboard support.
        </li>
        <li>
          <code>/r/{framework()}/&lt;name&gt;.json</code> is a registry item in shadcn's schema, with file contents inlined,
          so one fetch has everything needed to write the component.
        </li>
        <li>
          <strong>Copy prompt</strong> on each page gives exact steps, dependencies in order, and rules that keep agents
          writing the right framework's code.
        </li>
      </ul>

      <h2>Using: the agent bridge</h2>
      <p>
        Sodium components are ui-sdk components, so they register with ui-sdk's agent bridge. Create it once in the
        browser:
      </p>
      <TextBlock title="src/agent.ts" text={`import { createAgent } from "${FRAMEWORK_INFO[framework()].agentImport}"\n\nexport const agent = createAgent()`} />
      <p>
        <code>agent.snapshot()</code> lists every component with its label, state and the actions it accepts.{" "}
        <code>agent.act()</code> runs steps by label, through each component's own API, so your change callbacks run with{" "}
        <code>details.source === "agent"</code> and can cancel anything.
      </p>
      <TextBlock
        text={`await agent.act({\n  steps: [\n    { ref: "Project name", action: "setValue", args: ["Atlas"] },\n    { ref: "Region", action: "setValue", args: ["Asia Pacific"] },\n    { ref: "Save settings", action: "press" },\n  ],\n})`}
      />
      <p>
        Hand <code>agentTools</code> to your model as tool definitions, or call <code>registerTools(agent, {"{ allow }"})</code>{" "}
        to expose them to a browser agent through WebMCP. This site does both: open the console and try{" "}
        <code>sodiumAgent.snapshot()</code>.
      </p>
      <p>
        Fewer steps, too. On a settings form (rename the project, pick a region, flip a switch, check a box, save), an
        agent using the bridge reads one snapshot and sends one <code>act()</code>: 2 tool calls and about 440 tokens.
        Browser automation that re-reads the accessibility tree after every click took 7 calls and about 680 tokens. Each
        call is a round trip to the model, so the difference shows up as time and cost. You can rerun it with{" "}
        <code>pnpm bench</code>.
      </p>

      <h2>Make your UI legible</h2>
      <ul class="spaced">
        <li>Label every control. The label is how people using screen readers and agents both find it.</li>
        <li>
          Pass <code>items</code> to Select so agents can list choices while it's closed.
        </li>
        <li>
          Mark consequential actions with <code>data-agent-confirm="Delete the project?"</code> so a person approves them.
        </li>
        <li>
          Wrap chrome agents shouldn't touch in <code>data-agent-hidden</code>, and secrets in{" "}
          <code>data-agent-secret</code>.
        </li>
      </ul>
      <p>
        The full bridge reference lives in ui-sdk's docs: <a href="https://ui-sdk.dev/docs/agents">ui-sdk.dev/docs/agents</a>.
      </p>

      <nav class="pager" aria-label="Next steps">
        <a href="/components">
          <span class="pager-dir">
            Explore <ArrowRightIcon />
          </span>
          <strong>Components</strong>
          <span class="pager-cat">Try live playgrounds &amp; bridge console</span>
        </a>
        <a href="/blocks" class="next">
          <span class="pager-dir">
            Explore <ArrowRightIcon />
          </span>
          <strong>{freeBlocks.length} Blocks</strong>
          <span class="pager-cat">Complete screens operated by agents</span>
        </a>
      </nav>
    </article>
  )
}

export { AgentsGuide, Installation }
