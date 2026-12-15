import { GitHistory, type GitCommit, type GitCommitFile } from "@/components/ui/git-history"

const search = "a0117828d51dda8aed85edd49e3a6ab7582ff2de"
const merge = "29d0cfc433b358fc45098766f25cc9b2a643f5ef"
const theme = "037466a18f2012e7e5a6d8fda3e5a436687e3a41"
const worktree = "680fc8c547e3c922e689a5b2d2cbcf82e3d81e76"
const preview = "81161b2199d2dec3b7a0ff78830f8cb1a38dab09"
const paths = "713c4a5a73ed464af8fe48d9e60787808f46ac48"
const agent = "39a41a1467942beed530da350f6503d995e12034"
const release = "49a3fb16c7efa30337198176411e6c2b710da83e"
const base = "646d625b393bb25b957db0777582e051c67c7741"

function patch(path: string, start: number, lines: string[]): GitCommitFile {
  return {
    path,
    lineNumbers: [start, start],
    lines: lines.map((line) => ({
      type: line.startsWith("+") ? "add" : line.startsWith("-") ? "del" : "ctx",
      text: line.slice(1),
    })),
  }
}

const presets = patch("theme/export.ts", 16, [
  " export function exportTheme(tokens: Tokens) {",
  "-  return JSON.stringify(tokens)",
  "+  const rules = Object.entries(tokens).map(",
  '+    ([key, value]) => "  --" + key + ": " + value + ";"',
  "+  )",
  '+  return [":root {", ...rules, "}"].join("\\n")',
  " }",
])
const contrast = patch("theme/preview.ts", 32, [
  " const { text, surface } = theme",
  "+const ratio = contrastRatio(text, surface)",
  "+showContrast(ratio.toFixed(2))",
  " renderPreview(theme)",
])

const commits: GitCommit[] = [
  {
    id: search,
    shortSha: "a011782",
    message: "Remember search per worktree",
    body: "Restore the last query when switching worktrees. Start with an empty search the first time a worktree opens.",
    author: "Mina Park",
    time: "8 min ago",
    parents: [merge],
    refs: [
      { kind: "head", name: "HEAD" },
      { kind: "branch", name: "dev" },
    ],
    status: "passed",
    files: [
      patch("search.ts", 24, [
        '-let query = ""',
        "+const queries = new Map<string, string>()",
        " ",
        " export function switchTree(root: string) {",
        '-  query = ""',
        "+  queries.set(activeRoot, input.value)",
        "   activeRoot = root",
        '+  input.value = queries.get(root) ?? ""',
        "   refreshResults()",
        " }",
      ]),
      patch("search.test.ts", 51, [
        '+it("restores the previous query", () => {',
        '+  switchTree("dev")',
        '+  input.value = "layout"',
        '+  switchTree("feature")',
        '+  expect(input.value).toBe("")',
        '+  switchTree("dev")',
        '+  expect(input.value).toBe("layout")',
        "+})",
      ]),
    ],
  },
  {
    id: merge,
    shortSha: "29d0cfc",
    message: "Merge theme studio into dev",
    body: "Bring the contrast preview and CSS export into the editor. Keep saved presets compatible with earlier builds.",
    author: "Mina Park",
    time: "32 min ago",
    parents: [paths, theme],
    status: "passed",
    files: [presets, contrast],
  },
  {
    id: theme,
    shortSha: "037466a",
    message: "Export presets as CSS variables",
    body: "Write the active preset as a root rule that can go straight into an application stylesheet.",
    author: "Theo Lin",
    time: "46 min ago",
    parents: [preview],
    refs: [{ kind: "branch", name: "feat/theme-studio" }],
    status: "passed",
    files: [presets],
  },
  {
    id: worktree,
    shortSha: "680fc8c",
    message: "Keep drafts between runs",
    body: "Store an unfinished prompt alongside its workspace so a new run can pick up where the last one stopped.",
    author: "Ari Bell",
    time: "1 hour ago",
    parents: [agent],
    refs: [{ kind: "worktree", name: "wt/agent-studio" }],
    status: "running",
    files: [
      patch("agent/drafts.ts", 12, [
        " export function openDraft(id: string) {",
        '-  return ""',
        '+  return drafts.get(id) ?? ""',
        " }",
        "+",
        "+export function saveDraft(id: string, text: string) {",
        "+  drafts.set(id, text)",
        "+}",
      ]),
      patch("agent/run.ts", 84, [
        " function closeRun() {",
        "+  saveDraft(workspace.id, input.value)",
        "   disconnect()",
        " }",
      ]),
    ],
  },
  {
    id: preview,
    shortSha: "81161b2",
    message: "Preview contrast as tokens change",
    body: "Recalculate the contrast ratio for the current text and surface pair on every edit.",
    author: "Theo Lin",
    time: "2 hours ago",
    parents: [paths],
    status: "passed",
    files: [contrast],
  },
  {
    id: paths,
    shortSha: "713c4a5",
    message: "Index worktrees by root path",
    body: "Use the canonical path as a stable key when two checkouts have the same folder name.",
    author: "Mina Park",
    time: "3 hours ago",
    parents: [release],
    status: "passed",
    files: [
      patch("repo/trees.ts", 38, [
        " for (const tree of worktrees) {",
        "-  index.set(tree.name, tree)",
        "+  index.set(normalize(tree.root), tree)",
        " }",
      ]),
    ],
  },
  {
    id: agent,
    shortSha: "39a41a1",
    message: "Stream tool calls into the run log",
    body: "Show a tool call as soon as it starts and attach the result to the same entry when it finishes.",
    author: "Ari Bell",
    time: "4 hours ago",
    parents: [release],
    status: "failed",
    files: [
      patch("agent/stream.ts", 62, [
        " for await (const event of events) {",
        '-  if (event.type === "result") log.add(event)',
        '+  if (event.type === "call") log.add(event)',
        '+  if (event.type === "result") {',
        "+    log.update(event.callId, event)",
        "+  }",
        " }",
      ]),
    ],
  },
  {
    id: release,
    shortSha: "49a3fb1",
    message: "Release Sodium 0.4.0",
    body: "Publish the updated registry and the first set of workspace controls.",
    author: "Mina Park",
    time: "Yesterday",
    parents: [base],
    refs: [
      { kind: "branch", name: "main" },
      { kind: "tag", name: "v0.4.0" },
    ],
    status: "passed",
    files: [
      patch("package.json", 2, [
        '   "name": "sodium",',
        '-  "version": "0.3.2",',
        '+  "version": "0.4.0",',
        '   "type": "module",',
      ]),
    ],
  },
  {
    id: base,
    shortSha: "646d625",
    message: "Normalize repository paths",
    body: "Resolve relative segments before comparing repository roots.",
    author: "Theo Lin",
    time: "2 days ago",
    parents: [],
    status: "passed",
    files: [
      patch("repo/path.ts", 1, [
        '+import { resolve } from "node:path"',
        "+",
        "+export function normalize(path: string) {",
        "+  return resolve(path)",
        "+}",
      ]),
    ],
  },
]

export function Example() {
  return <GitHistory repository="sodium" commits={commits} />
}
