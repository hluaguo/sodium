"use client"

import { useMemo, useRef, useState } from "react"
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

function Refs({ commit }: { commit: GitCommit }) {
  if (!commit.refs?.length) return null
  return (
    <span data-sd-git-refs="">
      {commit.refs.map((ref) => (
        <span key={ref.kind + ref.name} data-sd-git-ref={ref.kind} title={refLabel(ref)}>
          {ref.kind !== "head" && (
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d={refIcons[ref.kind]} />
            </svg>
          )}
          <span>{refLabel(ref)}</span>
        </span>
      ))}
    </span>
  )
}

export function GitHistory(props: GitHistoryProps) {
  const root = useRef<HTMLElement>(null)
  const [query, setQuery] = useState("")
  const [scope, setScope] = useState<GitScope>("all")
  const [local, setLocal] = useState(props.defaultValue)
  const [file, setFile] = useState<{ id: string; path: string }>()
  const graph = useMemo(() => historyGraph(props.commits, query, scope), [props.commits, query, scope])
  const value = props.value ?? local
  const detail = useMemo(() => inspectCommit(graph, value), [graph, value])
  const commit = detail?.commit
  const patch = detail?.files.find(({ path }) => file?.id === commit?.id && file?.path === path) ?? detail?.files[0]
  const title = props.title ?? "Git history"
  const Heading = `h${props.headingLevel ?? 2}` as const
  const Subject = props.headingLevel === 4 ? "h5" : props.headingLevel === 3 ? "h4" : "h3"

  function reset() {
    setQuery("")
    setScope("all")
    focusCommit(root.current)
  }

  function select(id: string) {
    if (!graph.rows.some((row) => row.commit.id === id)) reset()
    else focusCommit(root.current)
    if (id === (value ?? graph.head?.id)) return
    if (props.value === undefined) setLocal(id)
    setFile(undefined)
    props.onValueChange?.(id)
  }

  return (
    <section ref={root} data-slot="git-history" data-sodium-block="" data-scope={scope} aria-label={title}>
      <header data-sd-git-toolbar="">
        <div data-sd-git-heading="">
          <Heading data-slot="git-history-title">
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path d="M5 7v6m10-5c0 5-10 1-10 6" />
              <circle cx="5" cy="5" r="2.5" />
              <circle cx="15" cy="5" r="2.5" />
              <circle cx="5" cy="15" r="2.5" />
            </svg>
            {title}
          </Heading>
          <span data-sd-git-repo="">
            {props.repository && <span>{props.repository}</span>}
            {graph.head && <span>HEAD · {graph.branch}</span>}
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
            value={query}
            onValueChange={setQuery}
          />
          <InputClear aria-label="Clear commit search" />
        </InputGroup>
        <SegmentedControl<GitScope>
          size="sm"
          aria-label="Commit scope"
          value={scope}
          onValueChange={(next) => next && setScope(next)}
        >
          {Object.entries(scopes).map(([key, label]) => (
            <SegmentedControlItem key={key} value={key}>
              {label}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
      </header>
      {detail && commit ? (
        <div data-sd-git-panes="">
          <div data-sd-git-log="">
            <div
              role="listbox"
              aria-label="Commits"
              style={{ "--sd-git-lanes": graph.laneCount, "--sd-git-index": detail.index } as React.CSSProperties}
            >
              <svg data-sd-git-edges="" viewBox={graph.viewBox} preserveAspectRatio="none" aria-hidden="true">
                {graph.paths.map((path) => (
                  <path key={path.d} data-lane={path.lane} d={path.d} vectorEffect="non-scaling-stroke" />
                ))}
              </svg>
              {graph.rows.map((row) => (
                <Button
                  key={row.commit.id}
                  variant="ghost"
                  role="option"
                  data-sd-git-row=""
                  aria-label={row.commit.shortSha + " " + row.commit.message}
                  aria-description={row.description}
                  aria-selected={row.index === detail.index}
                  tabIndex={row.index === detail.index ? 0 : -1}
                  onClick={() => select(row.commit.id)}
                  onKeyDown={(event) => navigateCommits(event, graph, row.index, select)}
                >
                  <span data-sd-git-track="">
                    <svg
                      data-sd-git-node={row.node}
                      data-lane={row.lane}
                      style={{ left: row.position * 100 + "%" }}
                      viewBox="0 0 16 16"
                      aria-hidden="true"
                    >
                      <circle cx="8" cy="8" r="7.25" />
                      <circle cx="8" cy="8" r="4" />
                    </svg>
                  </span>
                  <span data-sd-git-summary="">
                    <span data-sd-git-message="" title={row.commit.message}>
                      {row.commit.message}
                    </span>
                    <Refs commit={row.commit} />
                    <span data-sd-git-meta="">
                      <code>{row.commit.shortSha}</code>
                      <span>{row.commit.author}</span>
                      <span>{row.commit.time}</span>
                    </span>
                  </span>
                  {row.commit.status && <StatusGlyph status={checks[row.commit.status]} />}
                </Button>
              ))}
            </div>
          </div>
          <div data-slot="git-history-inspector" role="region" aria-label="Commit details">
            <div data-sd-git-details="">
              <div data-sd-git-revision="">
                <svg viewBox="0 0 16 16" aria-hidden="true">
                  <path d="M1 8h3m8 0h3" />
                  <circle cx="8" cy="8" r="3.75" />
                </svg>
                <code title={commit.id}>{commit.shortSha}</code>
                <CopyButton text={commit.id} aria-label="Copy commit SHA" size="icon" variant="ghost" />
                <Refs commit={commit} />
              </div>
              <Subject data-slot="git-history-subject" aria-live="polite">
                {commit.message}
              </Subject>
              {commit.body && <p>{commit.body}</p>}
              <div data-sd-git-byline="">
                <span>
                  {commit.author} · {commit.time}
                </span>
                {detail.parents.length > 0 && (
                  <span data-sd-git-parents="">
                    {detail.parents.length === 1 ? "Parent" : "Parents"}
                    {detail.parents.map((parent) =>
                      parent.available ? (
                        <Button
                          key={parent.id}
                          size="sm"
                          variant="ghost"
                          aria-label={"Inspect parent " + parent.sha}
                          onClick={() => select(parent.id)}
                        >
                          {parent.sha}
                        </Button>
                      ) : (
                        <code key={parent.id} title={parent.id}>
                          {parent.sha}
                        </code>
                      ),
                    )}
                  </span>
                )}
              </div>
            </div>
            {patch ? (
              <>
                <div data-sd-git-files="" role="group" aria-label="Changed files">
                  {detail.files.map((change) => (
                    <Button
                      key={change.path}
                      variant="ghost"
                      aria-label={change.path}
                      aria-description={`${change.added} additions, ${change.removed} deletions`}
                      aria-pressed={patch.path === change.path}
                      onClick={() => {
                        setFile({ id: commit.id, path: change.path })
                        props.onFileChange?.(change.path, commit.id)
                      }}
                    >
                      <span>{change.path}</span>
                      <span data-sd-git-add="">+{change.added}</span>
                      <span data-sd-git-del="">−{change.removed}</span>
                    </Button>
                  ))}
                </div>
                <div data-sd-git-hunk="">{patch.header}</div>
                <DiffLines
                  label={"Changes in " + patch.path}
                  lines={patch.lines}
                  lineNumbers={patch.lineNumbers ?? true}
                  wrap
                />
              </>
            ) : (
              <p data-sd-git-empty="">No file changes</p>
            )}
          </div>
        </div>
      ) : (
        <div data-sd-git-empty="">
          <span role="status">{props.commits.length ? "No matching commits" : "No commits yet"}</span>
          {(query || scope !== "all") && (
            <Button variant="outline" onClick={reset}>
              Reset filters
            </Button>
          )}
        </div>
      )}
    </section>
  )
}
