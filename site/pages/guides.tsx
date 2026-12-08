import { Show } from "solid-js"
import { FRAMEWORK_INFO } from "@registry/registry"
import { TextBlock } from "../lib/code"
import { framework, FrameworkSwitch } from "../lib/framework"

const label = () => FRAMEWORK_INFO[framework()].label
const isReact = () => framework() === "react"
const origin = () => location.origin

function Installation() {
  return (
    <article class="doc guide" data-agent-hidden>
      <header class="doc-head">
        <div class="doc-head-bar">
          <h1>Installation</h1>
          <FrameworkSwitch />
        </div>
        <p>Sodium is a copy-in library. The source belongs to your project.</p>
      </header>

      <h2>With an agent</h2>
      <TextBlock
        class="prompt-block"
        text={`Read ${origin()}/llms.txt. Set up Sodium in this ${label()} project and add Button, Input and Dialog from the ${framework()} registry.`}
      />

      <h2>By hand</h2>
      <ol class="steps">
        <li>
          Start with a {isReact() ? "React 19" : "Solid 2"} app and install ui-sdk.
          <TextBlock text={`npm install ${FRAMEWORK_INFO[framework()].packages.filter(p => p.startsWith("@ui-sdk/")).join(" ")}`} />
        </li>
        <li>
          Write the theme <a href={`/r/${framework()}/theme.json`}>registry JSON</a> file contents to <code>src/styles/sodium.css</code> and import it before your app styles.
          <TextBlock title={isReact() ? "src/main.tsx" : "src/index.tsx"} text={'import "./styles/sodium.css"'} />
        </li>
        <li>
          With Vite, exclude the shared ui-sdk runtime from pre-bundling and resolve <code>@/</code> to <code>src/</code>.
          <TextBlock
            title="vite.config.ts"
            text={isReact()
              ? 'import react from "@vitejs/plugin-react"\nimport { defineConfig } from "vite"\n\nexport default defineConfig({\n  plugins: [react()],\n  optimizeDeps: { exclude: ["@ui-sdk/core"] },\n  resolve: { alias: { "@": "/src" } },\n})'
              : 'import solid from "@solidjs/vite-plugin"\nimport { defineConfig } from "vite"\n\nexport default defineConfig({\n  plugins: [solid()],\n  optimizeDeps: { exclude: ["@ui-sdk/core"] },\n  resolve: { alias: { "@": "/src" } },\n})'}
          />
        </li>
        <li>
          Choose a <a href="/components">component</a> or <a href="/blocks">block</a> and copy the files from its registry JSON into their target paths, including dependencies.
          <Show when={isReact()}>
            <p>With shadcn configured, you can also use:</p>
            <TextBlock text={`npx shadcn@latest add ${origin()}/r/react/button.json`} />
          </Show>
        </li>
      </ol>

      <h2 id="theming">Theming and styling</h2>
      <p>Override <code>--sd-*</code> tokens in your app CSS. Dark mode follows your system or <code>data-theme="dark"</code> on <code>&lt;html&gt;</code>.</p>
      <TextBlock title="src/styles/app.css" text={":root {\n  --sd-radius: 0.5rem;\n  --sd-primary: oklch(0.209 0 0);\n}"} />
      <p>Components expose native element props, state-aware classes and styles, and <code>data-slot</code> attributes. Unlayered CSS overrides <code>@layer sodium</code>.</p>
      <p><a href="/llms.txt">Framework and agent rules</a> · <a href="/docs/agents">Agent bridge</a></p>
    </article>
  )
}

function AgentsGuide() {
  return (
    <article class="doc guide" data-agent-hidden>
      <header class="doc-head">
        <div class="doc-head-bar">
          <h1>Agents</h1>
          <FrameworkSwitch />
        </div>
        <p>Install components from the registry, or operate them through the ui-sdk bridge.</p>
      </header>

      <h2 id="building-docs-made-for-agents">Install</h2>
      <ul>
        <li><a href="/llms.txt">llms.txt</a> — shared setup, framework rules and component index.</li>
        <li><a href={`/r/${framework()}/llms-full.txt`}>llms-full.txt</a> — complete {label()} reference.</li>
        <li><code>/r/{framework()}/&lt;name&gt;.json</code> — installable source and dependencies.</li>
        <li><code>/r/{framework()}/&lt;name&gt;.md</code> — component API and examples.</li>
      </ul>

      <h2 id="using-the-agent-bridge">Use the bridge</h2>
      <TextBlock title="src/agent.ts" text={`import { createAgent } from "${FRAMEWORK_INFO[framework()].agentImport}"\n\nexport const agent = createAgent()\nagent.snapshot()`} />
      <p><code>snapshot()</code> returns controls, labels, state and actions. <code>act()</code> runs steps through the component API with <code>details.source === "agent"</code>.</p>
      <TextBlock
        text={'await agent.act({\n  steps: [\n    { ref: "Project name", action: "setValue", args: ["Atlas"] },\n    { ref: "Region", action: "setValue", args: ["Asia Pacific"] },\n    { ref: "Save settings", action: "press" },\n  ],\n})'}
      />
      <p>Expose <code>agentTools</code> to a model, or use <code>registerTools(agent, {"{ allow }"})</code> for WebMCP. Try <code>sodiumAgent.snapshot()</code> on a component demo.</p>

      <h2 id="make-your-ui-legible">Accessible and safe controls</h2>
      <ul>
        <li>Give every control an accessible name; pass <code>items</code> to Select so closed choices are discoverable.</li>
        <li>Use <code>data-agent-confirm</code> for consequential actions requiring human confirmation.</li>
        <li>Use <code>data-agent-hidden</code> for site chrome and <code>data-agent-secret</code> for secrets.</li>
      </ul>
      <p><a href="https://ui-sdk.dev/docs/agents">ui-sdk bridge reference</a> · <a href="/sodium-mcp.md">Sodium MCP</a></p>
    </article>
  )
}

export { AgentsGuide, Installation }
