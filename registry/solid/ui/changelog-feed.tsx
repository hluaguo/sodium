import { createSignal, For } from "solid-js"
import { Button } from "./button"
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "./collapsible"
import { releases, type ChangeCategory, type Release, type ReleaseChange } from "@/lib/sodium-changelog-feed"
import { flipPresence } from "@/lib/sodium-flip"
import "./changelog-feed.css"

export type { Release, ReleaseChange, ChangeCategory }
export type ChangelogFeedProps = { items?: readonly Release[] }
type Filter = "All" | ChangeCategory
const filters: Filter[] = ["All", "Added", "Improved", "Fixed"]

export function ChangelogFeed(props: ChangelogFeedProps = {}) {
  const [filter, setFilter] = createSignal<Filter>("All")
  const [version, setVersion] = createSignal("")
  let list!: HTMLDivElement
  const changeList = (update: () => void) =>
    flipPresence(list, "[data-cl-release]", "data-cl-release", () => {
      update()
      return true
    })
  const all = () => props.items ?? releases
  const changes = (release: Release) =>
    release.changes.filter((change) => filter() === "All" || change.category === filter())
  const visible = () =>
    all().filter((release) => (!version() || release.version === version()) && changes(release).length)

  return (
    <section data-slot="changelog-feed" aria-label="Changelog">
      <header data-cl-head="">
        <h2>Changelog</h2>
        <div data-cl-filters="" role="group" aria-label="Change category">
          <For each={filters}>
            {(item) => (
              <Button
                size="sm"
                variant={filter() === item ? "primary" : "ghost"}
                aria-pressed={filter() === item ? "true" : "false"}
                onClick={() => {
                  if (filter() !== item) changeList(() => setFilter(item))
                }}
              >
                {item}
              </Button>
            )}
          </For>
        </div>
      </header>
      <nav data-cl-versions="" aria-label="Release versions">
        <Button
          variant={version() === "" ? "secondary" : "ghost"}
          size="sm"
          aria-pressed={version() === "" ? "true" : "false"}
          onClick={() => {
            if (version()) changeList(() => setVersion(""))
          }}
        >
          All versions
        </Button>
        <For each={all()}>
          {(release) => (
            <Button
              variant={version() === release.version ? "secondary" : "ghost"}
              size="sm"
              aria-pressed={version() === release.version ? "true" : "false"}
              aria-label={`Jump to v${release.version}`}
              onClick={() => {
                if (version() !== release.version) changeList(() => setVersion(release.version))
              }}
            >
              v{release.version}
            </Button>
          )}
        </For>
      </nav>
      <div data-cl-list="" ref={list}>
        <For each={visible()}>
          {(release) => (
            <article data-cl-release={release.version}>
              <div data-cl-ledger="">
                <strong>v{release.version}</strong>
                <time datetime={release.date}>{release.date}</time>
              </div>
              <div data-cl-content="">
                <h3>{release.title}</h3>
                <ul data-cl-changes="">
                  <For each={changes(release)}>
                    {(change) => (
                      <li>
                        <span data-cl-category={change.category}>{change.category}</span>
                        <span>{change.title}</span>
                      </li>
                    )}
                  </For>
                </ul>
                <Collapsible>
                  <CollapsibleTrigger aria-label={`Release v${release.version} details`}>
                    Release details
                  </CollapsibleTrigger>
                  <CollapsiblePanel>
                    <div data-cl-details="">
                      <For each={changes(release)}>
                        {(change) => (
                          <p>
                            <strong>{change.title}.</strong> {change.detail}
                          </p>
                        )}
                      </For>
                    </div>
                  </CollapsiblePanel>
                </Collapsible>
              </div>
            </article>
          )}
        </For>
        {!visible().length && <p data-cl-empty="">No matching releases.</p>}
      </div>
    </section>
  )
}
