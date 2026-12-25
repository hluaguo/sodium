"use client"
import { AgentComposer, type AgentReply, type AgentRequest } from "@/components/ui/agent-composer"

const models = [
  { value: "swift", label: "Swift", description: "Small edits and quick answers", mark: "S" },
  { value: "atlas", label: "Atlas", description: "Everyday changes across a few files", mark: "A" },
  { value: "deep", label: "Deep", description: "Hard bugs and long tasks", mark: "D" },
]

const promptStarters = [
  {
    label: "Fix a layout bug",
    text: "On small phones the last column of the calendar is cut off. Fix it and check it at 360 px. Start in ",
    file: "date-picker.css",
  },
  {
    label: "Find out why a test fails",
    text: "This test only fails on Mondays. Find the cause before you change anything: ",
    file: "opening-hours.test.ts",
  },
  {
    label: "Write release notes",
    text: "Write short release notes for customers. Leave out internal changes. Use ",
    file: "CHANGELOG.md",
  },
]

const mentions = promptStarters.map(({ file }) => ({ value: file, label: file }))

const work: Record<string, { steps: string[]; reply: AgentReply }> = {
  "date-picker.css": {
    steps: [
      "Read date-picker.css",
      "Opened the calendar at 360 px and saw Sunday cut off",
      "Replaced the fixed width with the space available",
      "Checked it again at 360, 390 and 768 px",
    ],
    reply: {
      text: "All seven days fit at 360 px. The calendar was set to 380 px wide, which is wider than the phone.",
      files: [
        { name: "date-picker.css", detail: "+2 −1" },
        { name: "date-picker.test.tsx", detail: "+14" },
      ],
    },
  },
  "opening-hours.test.ts": {
    steps: [
      "Read opening-hours.test.ts",
      "Ran it once for each day of the week",
      "Followed Monday through opening-hours.ts",
    ],
    reply:
      "The test is right and the code is wrong. On Mondays the shop is closed, so opening-hours.ts returns no hours and the next line reads from an empty list. Shall I return “Closed” instead?",
  },
  "CHANGELOG.md": {
    steps: ["Read CHANGELOG.md", "Set aside 9 internal changes", "Wrote up the 3 that customers will notice"],
    reply: {
      text: "Search now finds misspelled names. Exports open in your spreadsheet app without extra steps. The calendar fits on small phones.",
      files: [{ name: "release-notes.md", detail: "New file" }],
    },
  },
}

const pause = (signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 700)
    signal.addEventListener("abort", () => {
      clearTimeout(timer)
      reject(new Error("Stopped"))
    })
  })

async function runAgent({ prompt }: AgentRequest, signal: AbortSignal, onStep: (step: string) => void) {
  const file = prompt.map((part) => (typeof part === "string" ? "" : part.value)).find((value) => value in work)
  const { steps, reply } = file
    ? work[file]
    : {
        steps: ["Read your request"],
        reply: "This demo can answer the three examples. Pass your own agent to onSend to answer everything else.",
      }
  for (const step of steps) {
    await pause(signal)
    onStep(step)
  }
  await pause(signal)
  return reply
}

export function Example() {
  return (
    <AgentComposer
      models={models}
      defaultModel="atlas"
      mentions={mentions}
      promptStarters={promptStarters}
      initialPrompt={[promptStarters[0].text, { type: "file", value: mentions[0].value, label: mentions[0].label }]}
      onSend={runAgent}
    />
  )
}
