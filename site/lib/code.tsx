import { Show } from "solid-js"
import { CopyButton } from "./copy"

/** Code highlighted at build time. `html` comes from shiki via virtual:sodium-docs. */
function CodeBlock(props: { html: string; code: string; title?: string; class?: string }) {
  return (
    <figure class={["code", props.class]} data-agent-hidden>
      <Show when={props.title}>
        <figcaption>{props.title}</figcaption>
      </Show>
      <CopyButton class="code-copy" text={() => props.code} />
      <div class="code-body" innerHTML={props.html} />
    </figure>
  )
}

/** Plain text block, for prompts and generated snippets. */
function TextBlock(props: { text: string; title?: string; class?: string }) {
  return (
    <figure class={["code", "code-text", props.class]} data-agent-hidden>
      <Show when={props.title}>
        <figcaption>{props.title}</figcaption>
      </Show>
      <CopyButton class="code-copy" text={() => props.text} />
      <pre>{props.text}</pre>
    </figure>
  )
}

export { CodeBlock, TextBlock }
