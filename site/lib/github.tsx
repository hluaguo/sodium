import { createSignal, onSettled, Show } from "solid-js"
import { dismissStarInvite } from "./notify"
import { REPOSITORY, repositoryStars } from "./repository"

function StarIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path d="m8 1.25 2.1 4.3 4.75.7-3.43 3.34.81 4.72L8 12.08l-4.23 2.23.81-4.72-3.43-3.34 4.75-.7Z" />
    </svg>
  )
}

export function GitHubLink() {
  const [stars, setStars] = createSignal<number>()
  onSettled(() => {
    void repositoryStars().then(setStars)
  })
  return (
    <a class="github-link chrome-glass" href={REPOSITORY} target="_blank" rel="noopener" onClick={dismissStarInvite}>
      <StarIcon />
      <span>
        <span class="sr-only">Star on </span>GitHub
      </span>
      <Show when={stars() != null}>
        <span class="github-count">
          {stars()?.toLocaleString("en-US")}
          <span class="sr-only"> {stars() === 1 ? "star" : "stars"}</span>
        </span>
      </Show>
    </a>
  )
}

export function StarLink(props: { class?: string }) {
  return (
    <a class={["home-cta", props.class]} href={REPOSITORY} target="_blank" rel="noopener" onClick={dismissStarInvite}>
      <StarIcon /> Star on GitHub
    </a>
  )
}
