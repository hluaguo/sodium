import { createSignal, For, Show } from "solid-js"
import { Dynamic, type JSX } from "@solidjs/web"
import { AgentComposer } from "@blocks/agent-composer"
import { ExecutionInspector } from "@blocks/execution-inspector"
import { AgentWorkspace } from "@blocks/agent-workspace"
import { ApprovalInbox } from "@blocks/approval-inbox"
import { EvaluationDashboard } from "@blocks/evaluation-dashboard"
import { DocumentProcessingDesk } from "@blocks/document-processing-desk"
import { UsageDashboard } from "@blocks/usage-dashboard"
import { WorkflowEditor } from "@blocks/workflow-editor"
import { blockCatalog, type BlockId } from "../block-catalog"
import { path } from "../router"
import "./blocks.css"

const BLOCK_COMPONENTS: Record<BlockId, () => JSX.Element> = {
  "agent-composer": () => <AgentComposer />,
  "execution-inspector": () => <ExecutionInspector />,
  "agent-workspace": () => <AgentWorkspace />,
  "approval-inbox": () => <ApprovalInbox />,
  "evaluation-dashboard": () => <EvaluationDashboard />,
  "document-processing-desk": () => <DocumentProcessingDesk />,
  "usage-dashboard": () => <UsageDashboard />,
  "workflow-editor": () => <WorkflowEditor />,
}

const GROUPS = ["All", ...new Set(blockCatalog.map((b) => b.group))] as const

function LiveBlockStage(props: { id: BlockId; resetKey: number }) {
  return (
    <div class="block-stage">
      <For each={[props.resetKey]}>{() => <Dynamic component={BLOCK_COMPONENTS[props.id]} />}</For>
    </div>
  )
}

function BlockShowcaseCard(props: { id: BlockId; title: string; group: string; description: string }) {
  const [resetKey, setResetKey] = createSignal(1)
  return (
    <section class="block-showcase-item">
      <div class="block-showcase-head" data-agent-hidden>
        <div class="block-showcase-meta">
          <div class="block-showcase-title">
            <h2>
              <a href={`/blocks/${props.id}`}>{props.title}</a>
            </h2>
            <span class="block-gallery-group">{props.group}</span>
          </div>
          <p>{props.description}</p>
        </div>
        <div class="block-showcase-actions">
          <button type="button" class="block-ghost-action" onClick={() => setResetKey((n) => n + 1)}>
            Reset
          </button>
          <a class="block-ghost-action" href={`/blocks/${props.id}`}>
            Open <span aria-hidden="true">↗</span>
          </a>
        </div>
      </div>
      <LiveBlockStage id={props.id} resetKey={resetKey()} />
    </section>
  )
}

function Blocks() {
  const selected = () => blockCatalog.find((block) => path() === `/blocks/${block.id}` || path() === `/blocks/${block.id}/`)
  const [group, setGroup] = createSignal<string>("All")
  const filtered = () => (group() === "All" ? blockCatalog : blockCatalog.filter((block) => block.group === group()))

  return (
    <Show
      when={selected()}
      fallback={
        <article class="blocks-page">
          <header class="blocks-heading" data-agent-hidden>
            <div class="blocks-heading-copy">
              <h1>Blocks</h1>
              <p class="blocks-lede">Live application interfaces built on Sodium primitives, for React 19 and Solid 2.</p>
            </div>
            <div class="blocks-heading-actions">
              <a class="blocks-pricing-link" href="/pricing">
                View pricing <span aria-hidden="true">↗</span>
              </a>
            </div>
          </header>

          <div class="blocks-filters" role="group" aria-label="Filter blocks by category" data-agent-hidden>
            <For each={GROUPS}>
              {(item) => {
                const count = () => (item === "All" ? blockCatalog.length : blockCatalog.filter((b) => b.group === item).length)
                return (
                  <button
                    type="button"
                    class="blocks-filter"
                    aria-pressed={group() === item ? "true" : "false"}
                    onClick={() => setGroup(item)}
                  >
                    <span>{item}</span>
                    <span class="blocks-filter-count">{count()}</span>
                  </button>
                )
              }}
            </For>
          </div>

          <div class="blocks-showcase-list">
            <For each={filtered()}>
              {(block) => (
                <BlockShowcaseCard id={block.id} title={block.title} group={block.group} description={block.description} />
              )}
            </For>
          </div>

          <p class="blocks-availability" data-agent-hidden>Premium access is not available for purchase yet.</p>
        </article>
      }
    >
      {(block) => <BlockDetail id={block().id} />}
    </Show>
  )
}

function BlockDetail(props: { id: BlockId }) {
  const block = () => blockCatalog.find((item) => item.id === props.id)!
  const [resetKey, setResetKey] = createSignal(1)
  return (
    <article class="blocks-page block-detail">
      <a href="/blocks" class="block-back" data-agent-hidden>
        ← All blocks
      </a>
      <header class="blocks-heading" data-agent-hidden>
        <div class="blocks-heading-copy">
          <span class="block-gallery-group">{block().group}</span>
          <h1>{block().title}</h1>
          <p class="block-description">{block().description}</p>
        </div>
        <div class="blocks-heading-actions">
          <button type="button" class="block-ghost-action" onClick={() => setResetKey((n) => n + 1)}>
            Reset demo
          </button>
          <a class="blocks-pricing-link" href="/pricing">
            Premium access <span aria-hidden="true">↗</span>
          </a>
        </div>
      </header>
      <LiveBlockStage id={props.id} resetKey={resetKey()} />
      <section class="block-feature-list" data-agent-hidden>
        <h2>Included</h2>
        <ul>
          <For each={block().features}>{(feature) => <li>{feature}</li>}</For>
        </ul>
      </section>
      <p class="blocks-availability" data-agent-hidden>React 19 and Solid 2 source. Premium access is not available for purchase yet.</p>
    </article>
  )
}

export { Blocks }
