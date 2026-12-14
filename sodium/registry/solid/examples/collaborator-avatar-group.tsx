import { createSignal } from "solid-js"
import { CollaboratorAvatarGroup, type CollaboratorAvatar } from "@/components/ui/collaborator-avatar-group"

const collaborators: CollaboratorAvatar[] = [
  { id: "elena", name: "Elena Park", presence: "online" },
  { id: "morgan", name: "Morgan Shah", presence: "away" },
  { id: "kai", name: "Kai Wu", presence: "online" },
  { id: "julian", name: "Julian Lin", presence: "offline" },
  { id: "rina", name: "Rina Ito", presence: "online" },
]

export function Example(props: { maxVisible?: number; readOnly?: boolean } = {}) {
  const [following, setFollowing] = createSignal<string | null>("elena")
  return (
    <CollaboratorAvatarGroup
      label="Design review"
      collaborators={collaborators}
      maxVisible={props.maxVisible}
      value={props.readOnly ? null : following()}
      onValueChange={props.readOnly ? undefined : setFollowing}
    />
  )
}
