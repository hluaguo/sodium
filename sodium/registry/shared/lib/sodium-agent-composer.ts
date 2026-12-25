export type AgentReplyFile = { name: string; detail?: string }
export type AgentReply = string | { text: string; files?: AgentReplyFile[] }

export type AgentTurn<Request> = {
  id: number
  request: Request
  status: "running" | "success" | "error" | "idle"
  steps: string[]
  text: string
  files: AgentReplyFile[]
}

export const turnLabels = { running: "Working", success: "Done", error: "Didn’t finish", idle: "Stopped" } as const

export function startTurn<Request>(turns: readonly AgentTurn<Request>[], id: number, request: Request) {
  const turn: AgentTurn<Request> = { id, request, status: "running", steps: [], text: "", files: [] }
  return turns.some((item) => item.id === id) ? turns.map((item) => (item.id === id ? turn : item)) : [...turns, turn]
}

export function patchTurn<Request>(
  turns: readonly AgentTurn<Request>[],
  id: number,
  patch: (turn: AgentTurn<Request>) => Partial<AgentTurn<Request>>,
) {
  return turns.map((turn) => (turn.id === id ? { ...turn, ...patch(turn) } : turn))
}

export function finishTurn(reply: AgentReply) {
  return typeof reply === "string"
    ? { status: "success" as const, text: reply, files: [] }
    : { status: "success" as const, text: reply.text, files: reply.files ?? [] }
}

export function stepStatus(turn: Pick<AgentTurn<unknown>, "status" | "steps">, index: number) {
  if (index < turn.steps.length - 1 || turn.status === "success") return "complete" as const
  if (turn.status === "running") return "running" as const
  return turn.status === "error" ? ("error" as const) : ("skipped" as const)
}
