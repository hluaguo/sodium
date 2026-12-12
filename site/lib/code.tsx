import { Show } from "solid-js"
import { inviteStar } from "./notify"
import { CopyButton } from "./copy"

function CodeBlock(props: { html: string; code: string; title?: string; class?: string }) {
  return (
    <figure class={["code", props.class]} data-agent-hidden>
      <Show when={props.title}>
        <figcaption>{props.title}</figcaption>
      </Show>
      <CopyButton class="code-copy" text={() => props.code} onCopied={inviteStar} />
      <div class="code-body" innerHTML={props.html} />
    </figure>
  )
}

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
