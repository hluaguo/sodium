export type GitRef = { kind: "head" | "branch" | "worktree" | "tag"; name: string }
export type GitCommitFile = {
  path: string
  lines: readonly { type: "add" | "del" | "ctx"; text: string }[]
  lineNumbers?: readonly [number, number]
}
export type GitCommit = {
  id: string
  shortSha: string
  message: string
  body?: string
  author: string
  time: string
  parents: readonly string[]
  refs?: readonly GitRef[]
  status?: "passed" | "running" | "failed"
  files: readonly GitCommitFile[]
}
export type GitScope = "all" | "main" | "feature" | "worktrees"
export type GitGraphEdge = {
  fromRow: number
  fromLane: number
  toRow: number
  toLane: number
  kind: "straight" | "fork" | "merge"
}
export type GitGraphRow = { commit: GitCommit; lane: number; activeLanes: number[] }

function firstParents(commits: readonly GitCommit[], tips: readonly GitCommit[]) {
  const ids = new Set(tips.map((commit) => commit.id))
  for (const { id, parents } of commits) {
    if (ids.has(id) && parents.length) ids.add(parents[0])
  }
  return ids
}

function mainTips(commits: readonly GitCommit[]) {
  const tips = commits.filter((commit) =>
    commit.refs?.some((ref) => ref.kind === "branch" && (ref.name === "dev" || ref.name === "main")),
  )
  if (tips[0] === commits[0]) return tips
  const parents = new Set(commits.flatMap((commit) => commit.parents))
  const first = commits.find(
    (commit) =>
      !parents.has(commit.id) && !commit.refs?.some((ref) => ref.kind === "worktree" || ref.kind === "branch"),
  )
  if (first && (!tips.length || firstParents(commits, [first]).has(tips[0].id))) tips.unshift(first)
  return tips
}

export function filterCommits(
  commits: readonly GitCommit[],
  { query = "", scope = "all" }: { query?: string; scope?: GitScope } = {},
): readonly GitCommit[] {
  const words = query.toLowerCase().trim().split(/\s+/)
  if (!words[0] && scope === "all") return commits
  const main = firstParents(commits, mainTips(commits))
  const worktrees = firstParents(
    commits,
    commits.filter((commit) => commit.refs?.some((ref) => ref.kind === "worktree")),
  )
  const nearest = new Map<string, string[]>()
  const visible: GitCommit[] = []
  for (let i = commits.length - 1; i >= 0; i--) {
    const commit = commits[i]
    const { id, shortSha, message, body, author, refs } = commit
    const group = main.has(id) ? "main" : worktrees.has(id) ? "worktrees" : "feature"
    if (scope !== "all" && scope !== group) continue
    const text = [id, shortSha, message, body, author, ...(refs?.map((ref) => ref.name) ?? [])].join(" ").toLowerCase()
    const parents = [...new Set(commit.parents.flatMap((parent) => nearest.get(parent) ?? []))]
    if (words.every((word) => text.includes(word))) {
      visible.push({ ...commit, parents })
      nearest.set(id, [id])
    } else {
      nearest.set(id, parents)
    }
  }
  return visible.reverse()
}

type Track = { start: number; end: number; lane: number }

function assignLanes(tracks: Track[]) {
  const occupiedUntil: number[] = []
  for (const track of tracks.sort((a, b) => a.end - b.end)) {
    if (track.end < track.start) continue
    let lane = 0
    while (occupiedUntil[lane] >= track.start) lane++
    occupiedUntil[lane] = track.end
    track.lane = lane + 1
  }
  return occupiedUntil.length + 1
}

export function layoutGitGraph(commits: readonly GitCommit[]) {
  const tip = mainTips(commits)[0] ?? commits[0]
  const trunk = firstParents(commits, tip ? [tip] : [])
  const primary: Track = { start: 0, end: 0, lane: 0 }
  const indices = new Map(commits.map((commit, row) => [commit.id, row]))
  const tracks: Track[] = []
  const pending = new Map<Track, string>()
  let incoming: { from: Track; via: Track }[] = []

  function trackFor(id: string, start: number) {
    for (const [track, target] of pending) if (target === id) return track
    const track = { start, end: -1, lane: 0 }
    tracks.push(track)
    return track
  }

  const positions = commits.map((commit, row) => {
    const node = trunk.has(commit.id) ? primary : trackFor(commit.id, row)
    node.end = row
    const segments = incoming.map(({ from, via }) => ({
      from,
      to: pending.get(via) === commit.id ? node : via,
      merge: from !== via,
    }))
    for (const [track, target] of pending) {
      if (target === commit.id) pending.delete(track)
      else track.end = row
    }
    const active = [...pending.keys()]
    incoming = active.map((track) => ({ from: track, via: track }))
    for (const [index, parent] of [...new Set(commit.parents)].entries()) {
      if ((indices.get(parent) ?? -1) <= row) continue
      const via = index === 0 ? node : trackFor(parent, row + 1)
      pending.set(via, parent)
      incoming.push({ from: node, via })
    }
    return { commit, node, active, segments }
  })

  const laneCount = commits.length ? assignLanes(tracks) : 0
  const edges: GitGraphEdge[] = []
  const rows: GitGraphRow[] = positions.map(({ commit, node, active, segments }, toRow) => {
    for (const { from, to, merge } of segments) {
      const kind = from.lane === to.lane ? "straight" : merge ? "merge" : "fork"
      edges.push({ fromRow: toRow - 1, fromLane: from.lane, toRow, toLane: to.lane, kind })
    }
    const activeLanes = active.map((track) => track.lane).sort((a, b) => a - b)
    return { commit, lane: node.lane, activeLanes }
  })
  return { rows, edges, laneCount }
}
