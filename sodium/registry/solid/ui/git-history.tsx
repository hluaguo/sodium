import { createMemo, createSignal, For, Show } from "solid-js"
import { Dynamic } from "@solidjs/web"
import type { GitCommit, GitScope } from "@/lib/sodium-git-graph"
import {
  checks,
  focusCommit,
  historyGraph,
  inspectCommit,
  navigateCommits,
  refIcons,
  refLabel,
  scopes,
  type GitHistoryProps,
} from "@/lib/sodium-git-history"
import { Button } from "./button"
import { CopyButton } from "./copy-button"
import { DiffLines } from "./diff-lines"
import { Input, InputClear, InputGroup } from "./input"
import { SegmentedControl, SegmentedControlItem } from "./segmented-control"
import { StatusGlyph } from "./status-glyph"
import "./git-history.css"

export type { GitCommit, GitCommitFile, GitRef, GitScope } from "@/lib/sodium-git-graph"
export type { GitHistoryProps }

function Refs(props: { commit: GitCommit }) {
  return (
    <Show when={props.commit.refs?.length}>
      <span data-sd-git-refs="">
        <For each={props.commit.refs}>
          {(ref) => (
            <span data-sd-git-ref={ref.kind} title={refLabel(ref)}>
              {ref.kind !== "head" && (
                <svg viewBox="0 0 16 16" aria-hidden="true">
                  <path d={refIcons[ref.kind]} />
                </svg>
              )}
              <span>{refLabel(ref)}</span>
            </span>
          )}
        </For>
      </span>
    </Show>
  )
}

export function GitHistory(props: GitHistoryProps) {
  let root!: HTMLElement
  const [query, setQuery] = createSignal("")
  const [scope, setScope] = createSignal<GitScope>("all")
  const [local, setLocal] = createSignal(() => props.defaultValue)
  const [file, setFile] = createSignal<{ id: string; path: string }>()
  const graph = createMemo(() => historyGraph(props.commits, query(), scope()))
  const detail = createMemo(() => inspectCommit(graph(), props.value ?? local()))
  const patch = createMemo(
    () =>
      detail()?.files.find(({ path }) => file()?.id === detail()?.commit.id && file()?.path === path) ??
      detail()?.files[0],
  )
  const title = () => props.title ?? "Git history"

  function reset() {
    setQuery("")
    setScope("all")
    focusCommit(root)
  }

  function select(id: string) {
    if (!graph().rows.some((row) => row.commit.id === id)) reset()
    else focusCommit(root)
    if (id === (props.value ?? local() ?? graph().head?.id)) return
    if (props.value === undefined) setLocal(id)
    setFile(undefined)
    props.onValueChange?.(id)
  }

  return (
    <section ref={root} data-slot="git-history" data-sodium-block="" data-scope={scope()} aria-label={title()}>
      <header data-sd-git-toolbar="">
        <div data-sd-git-heading="">
          <Dynamic component={`h${props.headingLevel ?? 2}` as const} data-slot="git-history-title">
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path d="M5 7v6m10-5c0 5-10 1-10 6" />
              <circle cx="5" cy="5" r="2.5" />
              <circle cx="15" cy="5" r="2.5" />
              <circle cx="5" cy="15" r="2.5" />
            </svg>
            {title()}
          </Dynamic>
          <span data-sd-git-repo="">
            {props.repository && <span>{props.repository}</span>}
            {graph().head && <span>HEAD · {graph().branch}</span>}
          </span>
        </div>
        <InputGroup>
          <svg data-sd-git-search="" viewBox="0 0 16 16" aria-hidden="true">
            <circle cx="7" cy="7" r="4.5" />
            <path d="m10.5 10.5 3.5 3.5" />
          </svg>
          <Input
            type="search"
            aria-label="Search commits"
            placeholder="Search commits"
            value={query()}
            onValueChange={(value) => setQuery(value)}
          />
          <InputClear aria-label="Clear commit search" />
        </InputGroup>
        <SegmentedControl<GitScope>
          size="sm"
          aria-label="Commit scope"
          value={scope()}
          onValueChange={(next) => next && setScope(next)}
        >
          <For each={Object.entries(scopes)}>
            {([key, label]) => <SegmentedControlItem value={key}>{label}</SegmentedControlItem>}
          </For>
        </SegmentedControl>
      </header>
      <Show
        when={detail()}
        fallback={
          <div data-sd-git-empty="">
            <span role="status">{props.commits.length ? "No matching commits" : "No commits yet"}</span>
            {(query() || scope() !== "all") && (
              <Button variant="outline" onClick={reset}>
                Reset filters
              </Button>
            )}
          </div>
        }
      >
        {(current) => (
          <div data-sd-git-panes="">
            <div data-sd-git-log="">
              <div
                role="listbox"
                aria-label="Commits"
                style={{ "--sd-git-lanes": graph().laneCount, "--sd-git-index": current().index }}
              >
                <svg data-sd-git-edges="" viewBox={graph().viewBox} preserveAspectRatio="none" aria-hidden="true">
                  <For each={graph().paths} keyed={false}>
                    {(path) => <path data-lane={path().lane} d={path().d} vector-effect="non-scaling-stroke" />}
                  </For>
                </svg>
                <For each={graph().rows} keyed={(row) => row.commit.id}>
                  {(row) => (
                    <Button
                      variant="ghost"
                      role="option"
                      data-sd-git-row=""
                      aria-label={row().commit.shortSha + " " + row().commit.message}
                      aria-description={row().description}
                      aria-selected={row().index === current().index ? "true" : "false"}
                      tabindex={row().index === current().index ? 0 : -1}
                      onClick={() => select(row().commit.id)}
                      onKeyDown={(event) => navigateCommits(event, graph(), row().index, select)}
                    >
                      <span data-sd-git-track="">
                        <svg
                          data-sd-git-node={row().node}
                          data-lane={row().lane}
                          style={{ left: row().position * 100 + "%" }}
                          viewBox="0 0 16 16"
                          aria-hidden="true"
                        >
                          <circle cx="8" cy="8" r="7.25" />
                          <circle cx="8" cy="8" r="4" />
                        </svg>
                      </span>
                      <span data-sd-git-summary="">
                        <span data-sd-git-message="" title={row().commit.message}>
                          {row().commit.message}
                        </span>
                        <Refs commit={row().commit} />
                        <span data-sd-git-meta="">
                          <code>{row().commit.shortSha}</code>
                          <span>{row().commit.author}</span>
                          <span>{row().commit.time}</span>
                        </span>
                      </span>
                      <Show when={row().commit.status}>{(status) => <StatusGlyph status={checks[status()]} />}</Show>
                    </Button>
                  )}
                </For>
              </div>
            </div>
            <div data-slot="git-history-inspector" role="region" aria-label="Commit details">
              <div data-sd-git-details="">
                <div data-sd-git-revision="">
                  <svg viewBox="0 0 16 16" aria-hidden="true">
                    <path d="M1 8h3m8 0h3" />
                    <circle cx="8" cy="8" r="3.75" />
                  </svg>
                  <code title={current().commit.id}>{current().commit.shortSha}</code>
                  <CopyButton text={current().commit.id} aria-label="Copy commit SHA" size="icon" variant="ghost" />
                  <Refs commit={current().commit} />
                </div>
                <Dynamic
                  component={props.headingLevel === 4 ? "h5" : props.headingLevel === 3 ? "h4" : "h3"}
                  data-slot="git-history-subject"
                  aria-live="polite"
                >
                  {current().commit.message}
                </Dynamic>
                {current().commit.body && <p>{current().commit.body}</p>}
                <div data-sd-git-byline="">
                  <span>
                    {current().commit.author} · {current().commit.time}
                  </span>
                  <Show when={current().parents.length}>
                    <span data-sd-git-parents="">
                      {current().parents.length === 1 ? "Parent" : "Parents"}
                      <For each={current().parents}>
                        {(parent) =>
                          parent.available ? (
                            <Button
                              size="sm"
                              variant="ghost"
                              aria-label={"Inspect parent " + parent.sha}
                              onClick={() => select(parent.id)}
                            >
                              {parent.sha}
                            </Button>
                          ) : (
                            <code title={parent.id}>{parent.sha}</code>
                          )
                        }
                      </For>
                    </span>
                  </Show>
                </div>
              </div>
              <Show when={patch()} fallback={<p data-sd-git-empty="">No file changes</p>}>
                {(active) => (
                  <>
                    <div data-sd-git-files="" role="group" aria-label="Changed files">
                      <For each={current().files} keyed={(change) => change.path}>
                        {(change) => (
                          <Button
                            variant="ghost"
                            aria-label={change().path}
                            aria-description={`${change().added} additions, ${change().removed} deletions`}
                            aria-pressed={active().path === change().path ? "true" : "false"}
                            onClick={() => {
                              setFile({ id: current().commit.id, path: change().path })
                              props.onFileChange?.(change().path, current().commit.id)
                            }}
                          >
                            <span>{change().path}</span>
                            <span data-sd-git-add="">+{change().added}</span>
                            <span data-sd-git-del="">−{change().removed}</span>
                          </Button>
                        )}
                      </For>
                    </div>
                    <div data-sd-git-hunk="">{active().header}</div>
                    <DiffLines
                      label={"Changes in " + active().path}
                      lines={active().lines}
                      lineNumbers={active().lineNumbers ?? true}
                      wrap
                    />
                  </>
                )}
              </Show>
            </div>
          </div>
        )}
      </Show>
    </section>
  )
}
