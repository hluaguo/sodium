import { Dynamic } from "@solidjs/web"
import { viteConfig } from "../lib/vite-config"
import { type Component, For, Show } from "solid-js"
import { publicSkills } from "../../skills/registry.ts"
import { CopyButton } from "../lib/copy"
import { DesignTokens, Theming, Motion } from "./foundations"
import { FRAMEWORK_INFO, TOKEN_SYSTEM_INFO, previewHref } from "../lib/catalog.ts"
import { TextBlock } from "../lib/text-block"
import { framework, FrameworkSwitch } from "../lib/framework"
import { tokenSystem, TokenSystemSwitch } from "../lib/token-system"
import { GUIDE_META, mcpConnections, mcpSetup, type GuideMeta } from "../lib/guide-list"
import { ArrowLeftIcon, ArrowRightIcon, FrameworkIcon, ReactIcon, SolidIcon, UiSdkIcon, ViteIcon } from "../lib/icons"

const label = () => FRAMEWORK_INFO[framework()].label
const isReact = () => framework() === "react"
const origin = () => location.origin

function GetStarted() {
  const theme = () => TOKEN_SYSTEM_INFO[tokenSystem()]
  const tailwind = () => tokenSystem() === "tailwind"
  return (
    <article class="doc guide" data-agent-hidden>
      <header class="doc-head">
        <div class="doc-head-bar">
          <h1>Get Started</h1>
          <div class="guide-setup-switches">
            <FrameworkSwitch />
            <TokenSystemSwitch />
          </div>
        </div>
        <p>
          Copy the theme and component source into your app. Choose your framework above, then follow the setup steps
          below. For working examples, browse the <a href="/recipes">recipes</a>.
          <Show when={!isReact()}>
            {" "}
            Starting a Solid 2 app? Follow the <a href="/solid">Solid 2 setup</a>.
          </Show>
        </p>
      </header>

      <section class="guide-prompt">
        <h2>
          <span class="signal-dot" aria-hidden="true" />
          With an agent
        </h2>
        <TextBlock
          class="prompt-block"
          text={`Read ${origin()}/llms.txt. Set up Sodium in this ${label()} project with the ${theme().label} token system (${theme().themeItem}). Import ${theme().stylesheet} and add Button, Input and Dialog from the ${framework()} registry.`}
        />
      </section>

      <h2>By hand</h2>
      <ol class="steps">
        <li>
          Start with a{" "}
          <span class="lib-inline">
            <FrameworkIcon framework={framework()} />
            {isReact() ? "React 19" : "Solid 2"}
          </span>{" "}
          app and install{" "}
          <span class="lib-inline">
            <UiSdkIcon />
            UI SDK
          </span>
          .
          <TextBlock
            text={`npm install ${FRAMEWORK_INFO[framework()].packages.filter((p) => p.startsWith("@ui-sdk/")).join(" ")}${tailwind() ? " tailwindcss@^4 @tailwindcss/vite@^4" : ""}`}
          />
        </li>
        <li>
          Write the stylesheet from <a href={`/r/${framework()}/${theme().themeItem}.json`}>{theme().themeItem}.json</a>{" "}
          to <code>{theme().stylesheet}</code>.{" "}
          {tailwind()
            ? "Use it as your Tailwind v4 entry. It already imports Tailwind."
            : "Import it before your app styles."}
          <TextBlock
            title={isReact() ? "src/main.tsx" : "src/index.tsx"}
            text={`import "${theme().stylesheet.replace(/^src\//, "./")}"`}
          />
        </li>
        <li>
          With{" "}
          <span class="lib-inline">
            <ViteIcon />
            Vite
          </span>
          , exclude the shared{" "}
          <span class="lib-inline">
            <UiSdkIcon />
            UI SDK
          </span>{" "}
          runtime from pre-bundling and resolve <code>@/</code> to <code>src/</code>.
          <TextBlock title="vite.config.ts" text={viteConfig(framework(), tailwind()).trimEnd()} />
        </li>
        <li>
          Choose a <a href="/components">component</a> or <a href="/blocks">block</a> and add it by name. The command
          copies its files and dependencies into <code>src/</code>, keeps files you have edited and prints the packages
          to install.
          <TextBlock text={`npx sodium-mcp add button --framework ${framework()} --tokens ${tokenSystem()}`} />
          <Show when={tailwind()}>
            <p>
              Use <code>theme-tailwind</code> for every dependency named <code>theme</code>.
            </p>
          </Show>
          <Show when={isReact() && !tailwind()}>
            <p>With shadcn configured, you can also use its CLI:</p>
            <TextBlock text={`npx shadcn@latest add ${origin()}/r/react/button.json`} />
          </Show>
        </li>
      </ol>

      <h2 id="theming">Theming and styling</h2>
      <Show
        when={tailwind()}
        fallback={
          <>
            <p>
              Override <code>--sd-*</code> tokens in your app CSS. Dark mode follows the system or{" "}
              <code>data-theme="dark"</code> on <code>&lt;html&gt;</code>.
            </p>
            <TextBlock
              title="src/styles/app.css"
              text={":root {\n  --sd-radius: 0.5rem;\n  --sd-primary: oklch(0.25 0 0);\n}"}
            />
            <p>
              Target component parts with <code>data-slot</code> and their state attributes. Unlayered CSS overrides{" "}
              <code>@layer sodium</code>.
            </p>
          </>
        }
      >
        <p>
          The Tailwind entry maps Sodium tokens with <code>@theme inline</code>. Add project aliases there, then apply
          utilities to individual parts.
        </p>
        <TextBlock title={theme().stylesheet} text={"@theme inline {\n  --color-panel: var(--sd-surface);\n}"} />
        <TextBlock
          title="Dialog surface"
          text={`<DialogContent\n  ${isReact() ? "className" : "class"}="bg-sd-surface text-sd-muted-fg rounded-sd-lg ease-sd duration-sd open:bg-panel dark:text-sd-fg"\n>\n  <DialogTitle>Workspace settings</DialogTitle>\n</DialogContent>`}
        />
        <p>
          <code>open:</code> targets <code>data-open</code>. <code>dark:</code> targets an explicit{" "}
          <code>data-theme="dark"</code> on the element or an ancestor.
        </p>
      </Show>
      <p>
        <a href="/llms.txt">Framework and agent rules</a>
      </p>
    </article>
  )
}

function Introduction() {
  return (
    <article class="doc guide" data-agent-hidden>
      <header class="doc-head">
        <h1>Introduction</h1>
        <p>
          Sodium is an MIT-licensed, copy-in UI library for{" "}
          <a class="lib-link" href="https://react.dev">
            <ReactIcon />
            React 19
          </a>{" "}
          and{" "}
          <a class="lib-link" href="https://www.solidjs.com">
            <SolidIcon />
            Solid 2
          </a>
          . Both implementations use{" "}
          <a class="lib-link" href="https://ui-sdk.dev">
            <UiSdkIcon />
            UI SDK
          </a>{" "}
          for behavior and share one stylesheet per component.
        </p>
      </header>

      <h2 id="primitives-and-blocks">Composition layers</h2>
      <ul>
        <li>
          <a href="/primitives">Primitives</a> handle one unstyled behavior, from keyboard focus to layout.{" "}
          <a href="/primitives/hover-collection">Hover Collection</a> tracks the pointer across gaps.
        </li>
        <li>
          <a href="/components">Components</a> give primitives a finished appearance and clear props.{" "}
          <a href="/components/toggle">Toggle</a> adds sizes, variants and a visible pressed state.
        </li>
        <li>
          <a href="/blocks">Blocks</a> combine components into a complete section.{" "}
          <a href="/blocks/comparison-table">Comparison Table</a> lets a reader compare and pin results.
        </li>
        <li>
          <a href="/templates">Templates</a> connect sections across a full page or application. In{" "}
          <a href="/templates/benchmark-report">Benchmark Report</a>, the pinned value selects the samples to plot.
        </li>
      </ul>

      <p>
        Open <strong>Parts</strong> on <a href="/blocks/motion-editor#parts">Motion Editor</a> to follow its controls
        down to their primitives or up to the pages that use them. Try a native control under <strong>Code</strong> on
        the <a href="/primitives/action-control">Action Control</a> page.
      </p>

      <h2 id="styling-and-tokens">Styling and tokens</h2>
      <p>
        Each part has a <code>data-slot</code> attribute. Other <code>data-*</code> attributes describe its state, so
        one CSS rule can style an open dialog in either framework. Sodium places its rules in <code>@layer sodium</code>
        . Your unlayered app styles can override them.
      </p>
      <p>
        One token manifest generates the plain CSS theme and the Tailwind v4 entry. Both use the same{" "}
        <code>--sd-*</code> values for light and dark themes. Tailwind maps them to utilities with{" "}
        <code>@theme inline</code>. Spacing follows a 4px grid. Color marks states such as success, warning and danger.
      </p>

      <h2 id="motion">Motion</h2>
      <p>
        Indicators glide between stationary controls using compositor-only <code>transform</code> and{" "}
        <code>opacity</code> animations. The click target stays under the pointer throughout a hover. With{" "}
        <code>prefers-reduced-motion: reduce</code>, spatial movement gives way to a short opacity fade.
      </p>

      <h2 id="agent-access">Agent access</h2>
      <p>
        On the demos, <code>window.sodiumAgent.snapshot()</code> lists controls by accessible name with their state and
        available actions. The <a href="/docs/agents">Agent Bridge</a> guide shows how to run those actions. For
        installation rules and the registry index, point your agent to <a href="/llms.txt">/llms.txt</a>.
      </p>
    </article>
  )
}

function AgentBridgeGuide() {
  return (
    <article class="doc guide" data-agent-hidden>
      <header class="doc-head">
        <div class="doc-head-bar">
          <h1>Agent Bridge</h1>
          <FrameworkSwitch />
        </div>
        <p>
          The browser-side{" "}
          <span class="lib-inline">
            <UiSdkIcon />
            UI SDK
          </span>{" "}
          bridge lets an agent read the state of a component and operate it by its accessible name.
        </p>
      </header>

      <h2 id="inspect-controls">Inspect controls</h2>
      <p>
        Open a component demo and run <code>window.sodiumAgent.snapshot()</code> in the browser console. The snapshot
        lists registered controls, their labels, state and available actions. In the DOM, each <code>data-slot</code>{" "}
        attribute identifies a component part, such as a dialog trigger or panel.
      </p>
      <p>To inspect your own app, create the bridge before your components render.</p>
      <TextBlock
        title="src/agent.ts"
        text={`import { createAgent } from "${FRAMEWORK_INFO[framework()].agentImport}"\n\nexport const agent = createAgent()\nagent.snapshot()`}
      />
      <h2 id="run-actions">Run actions</h2>
      <p>
        Use the labels and actions from the snapshot to build a sequence. Each step runs through the component API with{" "}
        <code>details.source === "agent"</code>.
      </p>
      <TextBlock
        text={
          'await agent.act({\n  steps: [\n    { ref: "Project name", action: "setValue", args: ["Atlas"] },\n    { ref: "Region", action: "setValue", args: ["Asia Pacific"] },\n    { ref: "Save settings", action: "press" },\n  ],\n})'
        }
      />
      <p>
        Expose <code>agentTools</code> to a model, or use <code>registerTools(agent, {"{ allow }"})</code> for WebMCP.
      </p>

      <h2 id="expose-controls">Choose which controls to expose</h2>
      <ul>
        <li>
          Give every control an accessible name. Pass <code>items</code> to Select so closed choices are discoverable.
        </li>
        <li>
          Use <code>data-agent-confirm</code> for consequential actions requiring human confirmation.
        </li>
        <li>
          Use <code>data-agent-hidden</code> for site chrome and <code>data-agent-secret</code> for secrets.
        </li>
      </ul>
      <p>
        <a href="https://ui-sdk.dev/docs/agents" class="lib-link">
          <UiSdkIcon />
          <span>Read the UI SDK bridge reference</span>
        </a>
      </p>

      <h2 id="registry-reference">Registry reference</h2>
      <ul class="guide-references">
        <li>
          <a href="/llms.txt">llms.txt</a>
          <span>Shared setup, framework rules and component index.</span>
        </li>
        <li>
          <a href={`/r/${framework()}/llms-full.txt`}>llms-full.txt</a>
          <span>
            Complete{" "}
            <span class="lib-inline">
              <FrameworkIcon framework={framework()} />
              {label()}
            </span>{" "}
            reference.
          </span>
        </li>
        <li>
          <code>/r/{framework()}/&lt;name&gt;.json</code>
          <span>Installable source and dependencies.</span>
        </li>
        <li>
          <code>/r/{framework()}/&lt;name&gt;.md</code>
          <span>Component API and examples.</span>
        </li>
      </ul>
    </article>
  )
}

function SkillsGuide() {
  return (
    <article class="doc guide skills-guide" data-agent-hidden>
      <header class="doc-head">
        <h1>Agent Skills</h1>
        <p>{GUIDE_META.find((guide) => guide.href === "/docs/skills")!.description}</p>
      </header>
      <For each={publicSkills}>
        {(skill) => (
          <section aria-labelledby={skill.name}>
            <h2 id={skill.name}>{skill.title}</h2>
            <p>
              {skill.summary}{" "}
              <a href={skill.path} aria-label={`Read SKILL.md for ${skill.name}`}>
                SKILL.md
              </a>
            </p>
            <figure class="code code-text">
              <pre>{skill.install}</pre>
              <CopyButton
                class="code-copy"
                text={() => skill.install}
                ariaLabel={`Copy install command for ${skill.name}`}
              />
            </figure>
            <div class="skill-prompt">
              <p>“{skill.prompt}”</p>
              <CopyButton text={() => skill.prompt} ariaLabel={`Copy prompt for ${skill.name}`} />
            </div>
          </section>
        )}
      </For>
    </article>
  )
}

function McpGuide() {
  return (
    <article class="doc guide mcp-guide" data-agent-hidden>
      <header class="doc-head">
        <h1>Sodium MCP</h1>
        <p>
          Record UI interactions frame by frame from your coding agent. Capture a hover, click or keypress in local
          Chromium, inspect the frame where the layout shifts, then replay it after a fix.
        </p>
      </header>

      <a href="/blocks/product-configurator">
        <img
          class="mcp-filmstrip"
          src="/brand/sodium-mcp-capture.jpg"
          alt="Open the shelf demo shown in this three-frame recording of a cabinet door swinging open"
          width={1053}
          height={275}
        />
      </a>
      <h2 id="cli">Run from the terminal</h2>
      <p>
        Run one command for a JSON report without connecting an MCP server. Use <code>npx sodium-mcp</code> or the{" "}
        <code>sodium</code> command installed by <code>npm install -g sodium-mcp</code>. The{" "}
        <a href="/docs/skills#sodium-cli">sodium-cli skill</a> teaches your agent this workflow.
      </p>
      <TextBlock
        text={`npx sodium-mcp components "copy to clipboard" --limit 5
url=http://localhost:5173
npx sodium-mcp inspect "$url" --a11y --fail-on-findings
npx sodium-mcp capture "$url" --click '#save' --out save.jpg
npx sodium-mcp compare --url "$url" --click '#save' --reduced-motion-candidate --diff --out motion.jpg`}
      />
      <p>
        Search components without a browser. For the other commands, use local Chromium and replace the URL and{" "}
        <code>#save</code> with your page and control. Add <code>--out</code> to save a screenshot, filmstrip or
        comparison sheet as a JPEG. In CI, <code>inspect --fail-on-findings</code> exits with code 2 if any viewport has
        layout or accessibility findings.
      </p>
      <p>
        If <code>npx sodium-mcp --help</code> lists <code>--video</code>, add <code>--video save.mp4</code> to the
        capture command to save a silent clip alongside the filmstrip. This requires FFmpeg with libx264. The{" "}
        <a href="/docs/skills#sodium-motion">sodium-motion skill</a> guides your agent through editing the clip into a
        product video.
      </p>
      <h2 id="connect">Connect your agent</h2>
      <p>{mcpSetup}</p>
      <For each={mcpConnections}>{(client) => <TextBlock title={client.title} text={client.text} />}</For>
      <p class="mcp-toolsets">
        To load fewer tools, append <code>--tools=browser</code> for the ten browser tools or{" "}
        <code>--tools=registry</code> for <code>sodium_components</code> alone. The default <code>--tools=all</code>{" "}
        enables both and lets you check a live page against the registry. The flag overrides{" "}
        <code>SODIUM_MCP_TOOLS</code>.
      </p>
      <h2 id="design-loop">Design loop</h2>
      <p>
        A button can look right at rest and still slip out from under the pointer on hover. Open the running page, find
        the button by its accessible name and record the hover. Inspect the frame where its bounds first move. After a
        CSS edit, replay the same input and compare both recordings at the same elapsed time.
      </p>

      <h2 id="tool-reference">Tool reference</h2>
      <dl class="mcp-reference">
        <dt>
          <code>sodium_components</code>
        </dt>
        <dd>
          Find an example by <code>query</code> or look up a <code>name</code> for source files, dependencies and agent
          actions. If your client lists <code>source</code>, request a filename, <code>example</code> or a variant such
          as <code>variant/with-icon</code> for Button. Open the returned preview to see the same example. When your
          client lists <code>layer</code> and <code>uses</code>, combine them to find pages that use a particular
          component. To find a <a href="/recipes">recipe</a>, try <code>{'{"recipe":true,"query":"csv"}'}</code> when
          available. Use the recipe slug to get its steps and the exact arguments for reading the example source.
        </dd>
        <dt>
          <code>sodium_open</code>
        </dt>
        <dd>
          Open a <code>url</code> in a fresh browser context. Set <code>theme</code>, viewport dimensions,{" "}
          <code>reduced_motion</code> and <code>scroll_y</code> to reproduce a viewing condition. Dense pages return
          counts by component kind and eight example refs. For the demo alone, use the registry’s <code>preview</code>{" "}
          URL, such as{" "}
          <a href={previewHref("benchmark-report")} target="_blank" rel="noopener">
            Benchmark report
          </a>
          . Set <code>example</code> to an item name or an <code>item/variant</code> pair.
        </dd>
        <dt>
          <code>sodium_inspect</code>
        </dt>
        <dd>
          Get a full-resolution screenshot and layout findings in one call. Set <code>region</code> to crop to a control
          or container, or <code>scroll_to</code> to inspect a section farther down the page. If your client lists{" "}
          <code>viewports</code>, try <code>[360, 768, 1280]</code> to compare widths without reloading. Use{" "}
          <code>full_region</code> for a tall example. If available, <code>document</code> compares the original HTML
          with the rendered metadata and <code>performance</code> reports page weight and the largest assets. Set{" "}
          <code>accessibility: true</code> to check the page or region at each viewport. For JSON alone, set{" "}
          <code>image: false</code> and omit <code>save_as</code>. This leaves the latest capture intact.
        </dd>
        <dt>
          <code>sodium_snapshot</code>
        </dt>
        <dd>
          Read the current page with no arguments. Get live component refs on a bridge-enabled page or the accessibility
          tree on a plain page.
        </dd>
        <dt>
          <code>sodium_query</code>
        </dt>
        <dd>
          Find controls by <code>role</code> and accessible <code>name</code>. A unique match supplies a target for the
          next capture.
        </dd>
        <dt>
          <code>sodium_act</code>
        </dt>
        <dd>
          Run ui-sdk bridge <code>steps</code> without recording, such as opening a dialog or choosing a tab before an
          inspection. Returns the bridge result and changed component fields, and waits for the resulting motion to
          settle.
        </dd>
        <dt>
          <code>sodium_capture</code>
        </dt>
        <dd>
          Record an <code>action</code> or use <code>idle</code> to observe autonomous motion. The default report
          returns changed component fields, describes each element once and leaves out transition events that its
          animation records already cover. Set <code>snapshot</code> to <code>"full"</code> for both snapshots and{" "}
          <code>compact</code> to <code>false</code> for the complete trace. Use <code>watches</code> to follow elements
          and <code>save_as</code> to keep the filmstrip and trace.
        </dd>
        <dt>
          <code>sodium_frame</code>
        </dt>
        <dd>
          Retrieve a full-resolution image by <code>index</code>. Use <code>-1</code> for the last frame or{" "}
          <code>capture_id</code> for a saved recording. Set <code>source</code> to <code>"recording"</code> to inspect
          frames between thumbnails.
        </dd>
        <dt>
          <code>sodium_compare</code>
        </dt>
        <dd>
          Keep up to 12 named inspections or recordings across page opens. Pass a saved <code>baseline</code> and{" "}
          <code>candidate</code> to pair frames by time since input. Use <code>at_ms</code> to inspect specific moments.
          Each pair’s <code>pixelDiff</code> gives the changed pixel count, percentage and bounds, or both image sizes
          when they differ. <code>visualDiff</code> summarizes the pairs and the largest percentage change. Set{" "}
          <code>diff: true</code> to highlight changed pixels in a third column. To keep the measurements and skip the
          JPEG, set <code>image: false</code> and omit <code>diff</code>.
        </dd>
      </dl>

      <h2 id="measurements">What a capture measures</h2>
      <ul class="mcp-measurements">
        <li>
          <strong>Layout findings.</strong> <code>sodium_inspect</code> flags horizontal page overflow, clipped
          controls, mid-word breaks, overlapping targets, empty grid cells and scaled-down interactive content. Each
          finding identifies the affected element.
        </li>
        <li>
          <strong>Accessibility findings.</strong> With <code>accessibility: true</code>, <code>sodium_inspect</code>{" "}
          checks WCAG AA text contrast, unnamed controls, targets smaller than 24 CSS pixels in either dimension,
          missing image alt text, broken ARIA references and skipped heading levels. Review up to five examples per
          issue. Contrast checks skip background images and gradients.
        </li>
        <li>
          <strong>Motion findings.</strong> <code>sodium_capture</code> measures layout shifts, delayed DOM updates
          after clicks and view transitions with a visible outgoing layer missing an exit animation.
        </li>
        <li>
          <strong>Geometry and opacity.</strong> Track up to eight named selectors with <code>watches</code>. Each
          sample ties bounding boxes, transforms and opacity to the nearest recorded frame.
        </li>
        <li>
          <strong>Accessible state.</strong> Use <code>accessibility: true</code> on <code>sodium_capture</code> to see
          when focus moved, a control expanded or its accessible name changed in Chromium’s computed tree.
        </li>
        <li>
          <strong>Hit-target stability.</strong> A hover trace flags movement of the physical target and records which
          element was under the pointer.
        </li>
        <li>
          <strong>Viewport and motion preferences.</strong> Repeat at a mobile viewport size to inspect wrapping and
          overlap. Open with <code>reduced_motion: true</code> to flag spatial animations under{" "}
          <code>prefers-reduced-motion: reduce</code>.
        </li>
      </ul>

      <h2 id="capture-a-hover">Capture a hover</h2>
      <p>
        Start the Sodium docs locally and open <code>/components/button</code> with <code>sodium_open</code>. Query for
        the button named “Save changes”. Use the returned target in <code>sodium_capture</code>.
      </p>
      <TextBlock
        title="sodium_capture"
        text={`{
  "action": {
    "kind": "hover",
    "target": {
      "by": "role",
      "role": "button",
      "name": "Save changes"
    }
  },
  "region": "target",
  "frames": 9,
  "duration_ms": 700,
  "save_as": "hover-before"
}`}
      />
      <p>
        After editing the hover style, open the page again and repeat the capture as <code>hover-after</code>. Pass both
        names to <code>sodium_compare</code> to inspect the change frame by frame.
      </p>
      <p>
        <a href="/sodium-mcp.md">Read the MCP specification and local setup instructions</a>
      </p>
    </article>
  )
}

const PAGES: Record<string, Component> = {
  "/docs": GetStarted,
  "/docs/introduction": Introduction,
  "/docs/design-tokens": DesignTokens,
  "/docs/theming": Theming,
  "/docs/motion": Motion,
  "/docs/agents": AgentBridgeGuide,
  "/docs/mcp": McpGuide,
  "/docs/skills": SkillsGuide,
}

function GuideAnswers(props: { guide: GuideMeta }) {
  return (
    <section class="doc guide guide-answers" data-agent-hidden>
      <h2 id="questions">Common questions</h2>
      <For each={props.guide.answers}>
        {(item) => (
          <div id={item.id}>
            <h3>{item.question}</h3>
            <p>{item.answer}</p>
          </div>
        )}
      </For>
      <Show when={props.guide.prompt}>
        <TextBlock title="Agent prompt" text={props.guide.prompt!} />
      </Show>
      <h2 id="related">Related guides and examples</h2>
      <div class="guide-related">
        <For each={props.guide.related}>{([href, label]) => <a href={href}>{label}</a>}</For>
        <Show when={props.guide.markdown.startsWith("/docs/")}>
          <a href={props.guide.markdown}>View Markdown</a>
        </Show>
      </div>
    </section>
  )
}

function GuidePagination(props: { guide: GuideMeta }) {
  const index = () => GUIDE_META.indexOf(props.guide)
  return (
    <nav class="pager guide-pagination" aria-label="Guide pagination" data-agent-hidden>
      <Show when={GUIDE_META[index() - 1]}>
        {(guide) => (
          <a href={guide().href} rel="prev">
            <span class="pager-dir">
              <ArrowLeftIcon />
              Previous
            </span>
            <strong>{guide().title}</strong>
          </a>
        )}
      </Show>
      <Show when={GUIDE_META[index() + 1]}>
        {(guide) => (
          <a href={guide().href} class="next" rel="next">
            <span class="pager-dir">
              Next
              <ArrowRightIcon />
            </span>
            <strong>{guide().title}</strong>
          </a>
        )}
      </Show>
    </nav>
  )
}

export function GuidePage(props: { guide: GuideMeta }) {
  return (
    <>
      <Dynamic component={PAGES[props.guide.href]} />
      <GuideAnswers guide={props.guide} />
      <GuidePagination guide={props.guide} />
    </>
  )
}
