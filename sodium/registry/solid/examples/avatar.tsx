import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"

const photo =
  "data:image/svg+xml," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#1c1c1c"/><circle cx="32" cy="25" r="11" fill="#d4d4d4"/><path d="M12 60c2-12 10-18 20-18s18 6 20 18" fill="#d4d4d4"/></svg>',
  )

function Example() {
  return (
    <div style={{ display: "flex", gap: "0.75rem", "align-items": "center" }}>
      <Avatar size="lg">
        <AvatarImage src={photo} alt="Grace Hopper" />
        <AvatarFallback>GH</AvatarFallback>
      </Avatar>
      <Avatar>
        <AvatarImage src="data:image/png," alt="Ada Lovelace" />
        <AvatarFallback>AL</AvatarFallback>
      </Avatar>
      <Avatar size="sm" shape="square">
        <AvatarFallback>Na</AvatarFallback>
      </Avatar>
    </div>
  )
}

export { Example }
