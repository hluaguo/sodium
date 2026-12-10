export type Decision = "pending" | "approved" | "rejected"
export type Request = {
  id: string
  title: string
  actor: string
  time: string
  detail: string
  consequences: string
  state: Decision
  target?: string
  scope?: string
}
