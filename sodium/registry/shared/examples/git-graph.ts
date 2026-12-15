import { filterCommits, layoutGitGraph, type GitCommit } from "@/lib/sodium-git-graph"

const common = { author: "Mina", time: "Today", files: [] }
const commits: GitCommit[] = [
  {
    ...common,
    id: "eb133de",
    shortSha: "eb133de",
    message: "Merge search",
    parents: ["04cc8ca", "3889adb"],
    refs: [{ kind: "branch", name: "dev" }],
  },
  { ...common, id: "3889adb", shortSha: "3889adb", message: "Index file names", parents: ["04cc8ca"] },
  { ...common, id: "04cc8ca", shortSha: "04cc8ca", message: "Add file list", parents: [] },
]

export const { rows, edges, laneCount } = layoutGitGraph(commits)
export const matches = layoutGitGraph(filterCommits(commits, { query: "file", scope: "main" }))
