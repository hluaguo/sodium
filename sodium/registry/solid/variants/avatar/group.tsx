import { For } from "solid-js"
import { Avatar, AvatarFallback, AvatarGroup } from "@/components/ui/avatar"

const reviewers = [
  { name: "Ada Lovelace", initials: "AL" },
  { name: "Grace Hopper", initials: "GH" },
  { name: "Alan Turing", initials: "AT" },
  { name: "Katherine Johnson", initials: "KJ" },
]
const more = ["Edsger Dijkstra", "Barbara Liskov", "Donald Knuth"]

function Example() {
  return (
    <AvatarGroup label="Reviewers">
      <For each={reviewers}>
        {(person) => (
          <Avatar role="img" aria-label={person.name} title={person.name}>
            <AvatarFallback aria-hidden="true">{person.initials}</AvatarFallback>
          </Avatar>
        )}
      </For>
      <Avatar role="img" aria-label={`${more.length} more: ${more.join(", ")}`} title={more.join(", ")}>
        <AvatarFallback aria-hidden="true">+{more.length}</AvatarFallback>
      </Avatar>
    </AvatarGroup>
  )
}

export { Example }
