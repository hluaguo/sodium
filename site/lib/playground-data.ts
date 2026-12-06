/** Framework-neutral playground data; only native JSX rendering differs. */
export type Values = Record<string, any>

export const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

export const frameworks = [
  { value: "solidstart", label: "SolidStart" },
  { value: "astro", label: "Astro" },
  { value: "vite", label: "Vite" },
  { value: "tanstack", label: "TanStack Start" },
]

export const regions = [
  { value: "us-east", label: "US East" },
  { value: "eu-central", label: "EU Central" },
  { value: "ap-south", label: "Asia Pacific" },
]

