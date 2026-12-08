import { ArtifactReview, type ArtifactCheck, type ArtifactVersion } from "@/components/ui/artifact-review"

const versions: ArtifactVersion[] = [
  {
    id: "v1",
    label: "v1",
    blocks: [
      { id: "title", kind: "heading", text: "Release notes: offline drafts" },
      { id: "intro", text: "Drafts now save on your device while you're offline and sync when you reconnect." },
      { id: "limits", kind: "item", text: "Attachments upload once you're back online." },
    ],
  },
  {
    id: "v2",
    label: "v2",
    blocks: [
      { id: "title", kind: "heading", text: "Release notes: offline drafts" },
      {
        id: "intro",
        text: "Drafts now save on your device while you're offline and sync automatically when you reconnect.",
      },
      { id: "limits", kind: "item", text: "Attachments upload once you're back online." },
      { id: "conflicts", kind: "item", text: "If a draft changed in two places, you choose which version to keep." },
    ],
  },
  {
    id: "v3",
    label: "v3",
    blocks: [
      { id: "title", kind: "heading", text: "Release notes: offline drafts" },
      {
        id: "intro",
        text: "Drafts save on your device while you're offline and sync on their own when you reconnect.",
      },
      {
        id: "conflicts",
        kind: "item",
        text: "If a draft changed in two places, both versions are kept side by side for you to merge.",
      },
      { id: "storage", kind: "item", text: "Offline drafts use up to 50 MB and clear after 30 days." },
    ],
  },
]

const checklist: ArtifactCheck[] = [
  { id: "accurate", label: "Matches the shipped behavior" },
  { id: "limits", label: "States storage limits" },
  { id: "tone", label: "Plain language, no jargon" },
]

export function Example() {
  return (
    <div style={{ width: "min(100%, 52rem)", "min-width": "0" }}>
      <ArtifactReview
        title="Offline drafts release notes"
        versions={versions}
        checklist={checklist}
        defaultChecked={["tone"]}
      />
    </div>
  )
}
