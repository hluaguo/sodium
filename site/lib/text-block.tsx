import { Show } from "solid-js"
import { CopyButton } from "./copy"

export function TextBlock(props: { text: string; title?: string; class?: string }) {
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
