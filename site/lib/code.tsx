import { createEffect, Show } from "solid-js"
import { useSource, type HighlightedSource, type SourceLoader } from "./docs-cache"
import { ResetIcon } from "./icons"
import { inviteStar } from "./notify"
import { CopyButton } from "./copy"

function renderSource(element: HTMLElement, { code, syntax }: HighlightedSource) {
  const { palette, spans } = syntax
  const fragment = document.createDocumentFragment()
  const paint = (node: HTMLElement, index: number) => {
    const [light, dark] = palette[index]!
    node.style.setProperty("--shiki-light", light)
    node.style.setProperty("--shiki-dark", dark)
  }
  paint(element, 0)
  let cursor = 0
  for (const [gap, length, color] of spans) {
    if (gap) fragment.append(code.slice(cursor, cursor + gap))
    cursor += gap
    const node = document.createElement("span")
    paint(node, color)
    node.textContent = code.slice(cursor, cursor + length)
    fragment.append(node)
    cursor += length
  }
  if (cursor < code.length) fragment.append(code.slice(cursor))
  element.replaceChildren(fragment)
}

function CodeBlock(props: { source: HighlightedSource; title?: string; class?: string }) {
  let content!: HTMLElement
  createEffect(
    () => props.source,
    (source) => renderSource(content, source),
  )
  return (
    <figure class={["code", props.class]} data-agent-hidden>
      <Show when={props.title}>
        <figcaption>{props.title}</figcaption>
      </Show>
      <CopyButton class="code-copy" text={() => props.source.code} onCopied={inviteStar} />
      <div class="code-body">
        <pre tabindex={0}>
          <code class="shiki" ref={content} />
        </pre>
      </div>
    </figure>
  )
}

export function LoadFallback(props: { failed: boolean; retry: () => void; class?: string }) {
  return (
    <Show when={props.failed} fallback={<div class={["skeleton", props.class]} />}>
      <div class={["load-error", props.class]} role="alert">
        <p>Couldn't load this part of the page. Check your connection.</p>
        <button type="button" class="load-error-retry" onClick={() => props.retry()}>
          <ResetIcon />
          Try again
        </button>
      </div>
    </Show>
  )
}

export function SourceFile(props: { file: { target: string; load: SourceLoader } }) {
  const source = useSource(() => props.file.load)
  return (
    <Show when={source.data()} fallback={<LoadFallback failed={source.failed()} retry={source.retry} />}>
      {(data) => <CodeBlock title={props.file.target} source={data()} class="source" />}
    </Show>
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
