import {
  filterCommits,
  layoutGitGraph,
  type GitCommit,
  type GitCommitFile,
  type GitGraphEdge,
  type GitRef,
  type GitScope,
} from "./sodium-git-graph"

export type GitHistoryProps = {
  commits: readonly GitCommit[]
  title?: string
  headingLevel?: 2 | 3 | 4
  repository?: string
  value?: string
  defaultValue?: string
  onValueChange?: (id: string) => void
  onFileChange?: (path: string, commitId: string) => void
}

export const scopes = { all: "All", main: "Main", feature: "Feature", worktrees: "Worktrees" }
export const checks = { passed: "complete", running: "running", failed: "error" } as const

export function refLabel(ref: GitRef) {
  return ref.kind === "worktree" ? "worktree: " + ref.name : ref.name
}

function edgePath({ fromRow, fromLane, toRow, toLane, kind }: GitGraphEdge) {
  const x = 12 + fromLane * 24
  const y = 32 + fromRow * 64
  const end = 12 + toLane * 24
  const bottom = 32 + toRow * 64
  if (kind === "straight") return `M${x} ${y}V${bottom}`
  if (kind === "merge") return `M${x} ${y}C${x} ${y + 28} ${end} ${y + 12} ${end} ${y + 40}V${bottom}`
  return `M${x} ${y}V${bottom - 40}C${x} ${bottom - 12} ${end} ${bottom - 28} ${end} ${bottom}`
}

export function historyGraph(commits: readonly GitCommit[], query: string, scope: GitScope) {
  const byId = new Map(commits.map((commit) => [commit.id, commit]))
  const head = commits.find((commit) => commit.refs?.some((ref) => ref.kind === "head"))
  const branch = head?.refs?.find((ref) => ref.kind === "branch" || ref.kind === "worktree")
  const { rows, edges, laneCount } = layoutGitGraph(filterCommits(commits, { query, scope }))
  return {
    byId,
    head,
    branch: branch?.name ?? head?.shortSha,
    laneCount,
    viewBox: `0 0 ${laneCount * 24} ${rows.length * 64}`,
    paths: edges.map((edge) => ({ d: edgePath(edge), lane: Math.max(edge.fromLane, edge.toLane) })),
    rows: rows.map(({ commit: visible, lane }, index) => {
      const commit = byId.get(visible.id)!
      const worktree = commit.refs?.some((ref) => ref.kind === "worktree")
      const node = commit === head ? "head" : commit.parents.length > 1 ? "merge" : worktree ? "worktree" : "commit"
      const description = [
        commit.author,
        commit.time,
        ...(commit.refs?.map(refLabel) ?? []),
        commit.status && "Checks " + commit.status,
      ]
      return {
        commit,
        index,
        lane,
        node,
        position: (lane + 0.5) / laneCount,
        description: description.filter(Boolean).join(", "),
      }
    }),
  }
}

function filePatch(file: GitCommitFile) {
  let added = 0
  let removed = 0
  for (const line of file.lines) {
    if (line.type === "add") added++
    if (line.type === "del") removed++
  }
  const [before, after] = file.lineNumbers ?? [1, 1]
  const header = `@@ -${before},${file.lines.length - added} +${after},${file.lines.length - removed} @@`
  return { ...file, added, removed, header }
}

export function inspectCommit(graph: ReturnType<typeof historyGraph>, value?: string) {
  const row = graph.rows.find(({ commit }) => commit.id === (value ?? graph.head?.id)) ?? graph.rows[0]
  if (!row) return
  const { commit } = row
  const parents = commit.parents.map((id) => ({
    id,
    sha: graph.byId.get(id)?.shortSha ?? id.slice(0, 7),
    available: graph.byId.has(id),
  }))
  return { commit, index: row.index, parents, files: commit.files.map(filePatch) }
}

export function navigateCommits(
  event: { key: string; preventDefault(): void },
  graph: ReturnType<typeof historyGraph>,
  index: number,
  select: (id: string) => void,
) {
  const last = graph.rows.length - 1
  const keys: Record<string, number> = {
    ArrowDown: Math.min(index + 1, last),
    ArrowUp: Math.max(0, index - 1),
    Home: 0,
    End: last,
  }
  if (!Object.hasOwn(keys, event.key)) return
  event.preventDefault()
  select(graph.rows[keys[event.key]].commit.id)
}

export function focusCommit(root: HTMLElement | null) {
  requestAnimationFrame(() => {
    const row = root?.querySelector<HTMLElement>('[role="option"][aria-selected="true"]')
    row?.focus({ preventScroll: true })
    row?.scrollIntoView({ block: "nearest" })
  })
}

export const refIcons = {
  branch: "M4 2v8m0 0a2 2 0 1 0 0 4 2 2 0 1 0 0-4Zm8-8a2 2 0 1 0 0 4 2 2 0 1 0 0-4Zm0 4c0 4-6 2-6 6",
  tag: "M2 2h6l6 6-6 6-6-6ZM5.5 5.5h.01",
  worktree: "M2 2h5v5H2zm7 7h5v5H9zM4.5 7v4.5H9",
}
