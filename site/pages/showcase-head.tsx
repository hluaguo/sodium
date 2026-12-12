import type { JSX } from "@solidjs/web"

export function ShowcaseHead(props: { title: string; count: number; children: JSX.Element }) {
  return (
    <header class="showcase-head" data-agent-hidden>
      <h1 class="showcase-title">{props.title}</h1>
      <span class="showcase-total" aria-hidden="true">
        {String(props.count).padStart(2, "0")}
      </span>
      <p class="showcase-description">{props.children}</p>
    </header>
  )
}
