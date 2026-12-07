export type PromptMode = "Ask" | "Edit" | "Plan"
export type PromptScope = "Current file" | "Tests" | "Docs"
export type PromptRequest = { prompt: string; mode: PromptMode; scope: PromptScope[] }
export const promptModes: PromptMode[] = ["Ask", "Edit", "Plan"]
export const promptScopes: PromptScope[] = ["Current file", "Tests", "Docs"]
export const starters = [
  { label: "Explain", prompt: "Explain the current file." },
  { label: "Write tests", prompt: "Suggest tests for the current file." },
  { label: "Plan changes", prompt: "Outline the next steps for this feature." },
]
