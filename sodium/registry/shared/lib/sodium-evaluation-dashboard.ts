export type EvalCase = {
  id: string
  name: string
  baseline: number
  candidate: number
  review: "pending" | "pass" | "fail"
  detail: string
  baselineOutput?: string
  candidateOutput?: string
}
