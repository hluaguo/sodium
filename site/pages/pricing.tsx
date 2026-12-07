import { For, Show } from "solid-js"
import { components, freeBlocks } from "@registry/registry"

const PLANS = [
  {
    name: "Free",
    price: "€0",
    cadence: "forever",
    description: "The foundations for any project.",
    features: [
      `All ${components.length - freeBlocks.length} UI primitives, ${freeBlocks.length} free blocks and effects, and the theme`,
      "React 19 and Solid 2 source code",
      "Live playgrounds and agent inspector",
      "Public registry, Markdown and copy prompts",
      "Runtime agent integration",
      "MIT license, including commercial use",
    ],
  },
  {
    name: "Pro",
    price: "€99",
    cadence: "/ year",
    description: "Build complete interfaces faster.",
    features: [
      "Everything in Free",
      "Full source of premium, agent-ready blocks",
      "React and Solid implementations",
      "Authenticated registry and MCP access",
      "New blocks and updates while subscribed",
      "Unlimited personal and commercial projects",
    ],
  },
  {
    name: "Forever",
    price: "€149",
    cadence: "once",
    description: "Buy the library once. Keep building.",
    features: [
      "Everything in Pro",
      "All future premium library releases",
      "No recurring subscription",
      "Keep the source you download",
      "Unlimited personal and commercial projects",
    ],
  },
] as const

function Pricing() {
  return (
    <article class="pricing-page" data-agent-hidden>
      <header class="pricing-intro">
        <p class="pricing-eyebrow">Free components and blocks.</p>
        <h1>Build freely. Ship faster.</h1>
        <p class="lede">
          Sodium’s primitives and free blocks are open source. Pro includes a preview collection of complete, agent-operable interfaces that
          build on the same components and design system.
        </p>
        <p class="pricing-status">Pricing preview · Paid plans are not available yet.</p>
      </header>

      <div class="pricing-grid" aria-label="Sodium plans">
        <For each={PLANS}>
          {(plan) => (
            <section class={["pricing-card", { "pricing-featured": plan.name === "Forever" }]} aria-label={plan.name}>
              <div class="pricing-card-heading">
                <h2>{plan.name}</h2>
                <span class="pricing-tag">{plan.name === "Free" ? "Available now" : plan.name === "Forever" ? "One-time · Planned" : "Planned"}</span>
              </div>
              <p class="pricing-amount"><strong>{plan.price}</strong><span>{plan.cadence}</span></p>
              <p class="pricing-description">{plan.description}</p>
              <Show when={plan.name === "Free"} fallback={<span class="pricing-action pricing-action-planned">Coming soon</span>}>
                <a class="pricing-action pricing-action-primary" href="/components">Explore free components <span aria-hidden="true">↗</span></a>
              </Show>
              <ul class="pricing-features">
                <For each={plan.features}>
                  {(feature) => <li><span aria-hidden="true">✓</span>{feature}</li>}
                </For>
              </ul>
            </section>
          )}
        </For>
      </div>

      <section class="pricing-faq">
        <h2>Good to know</h2>
        <div class="pricing-answers">
          <section>
            <h3>What will be in Sodium Pro?</h3>
            <p>Agent workflows, review desks, evaluation and usage dashboards, and workspace layouts. Explore the <a href="/blocks">block previews</a>.</p>
          </section>
          <section>
            <h3>Do I need Pro to use Sodium with AI?</h3>
            <p>No. The public registry, installation prompts, documentation and runtime agent bridge remain free. The planned premium MCP integration makes discovering and installing paid blocks easier.</p>
          </section>
          <section>
            <h3>What happens if I cancel Pro?</h3>
            <p>Under the proposed license, you keep and can continue using the source you obtained while subscribed. Access to new premium downloads ends when your subscription expires.</p>
          </section>
          <section>
            <h3>Can I use the blocks in client projects?</h3>
            <p>Yes, under the proposed commercial license. You can customize and ship blocks in your own products and client projects, but not redistribute them as a competing component library or standalone UI kit.</p>
          </section>
        </div>
        <p class="muted small">Paid features, prices and license terms are provisional until launch. The existing MIT-licensed components are unaffected.</p>
      </section>
    </article>
  )
}

export { Pricing }
