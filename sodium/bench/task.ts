export const REGIONS = [
  { value: "us-east", label: "US East" },
  { value: "eu-central", label: "EU Central" },
  { value: "ap-south", label: "Asia Pacific" },
  { value: "sa-east", label: "South America" },
  { value: "af-south", label: "Africa" },
]

export type TaskState = { name: string; region: string | null; deploy: boolean; notify: boolean; saved: string }

export const mode = () => new URLSearchParams(location.search).get("mode") ?? "rows"
