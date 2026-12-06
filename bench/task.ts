/** The agent task: the settings form from Sodium's home page, built the same way in both apps. */
export const REGIONS = [
  { value: "us-east", label: "US East" },
  { value: "eu-central", label: "EU Central" },
  { value: "ap-south", label: "Asia Pacific" },
  { value: "sa-east", label: "South America" },
  { value: "af-south", label: "Africa" },
]

export type TaskState = { name: string; region: string | null; deploy: boolean; notify: boolean; saved: string }

/** `?mode=task` renders the form instead of the rows. */
export const mode = () => new URLSearchParams(location.search).get("mode") ?? "rows"
