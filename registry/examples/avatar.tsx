import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"

function Example() {
  return (
    <div style={{ display: "flex", gap: "0.75rem", "align-items": "center" }}>
      <Avatar size="lg">
        <AvatarImage src="https://avatars.githubusercontent.com/u/79226042?v=4" alt="Solid" />
        <AvatarFallback>SO</AvatarFallback>
      </Avatar>
      <Avatar>
        <AvatarImage src="/missing.png" alt="Ada Lovelace" />
        <AvatarFallback>AL</AvatarFallback>
      </Avatar>
      <Avatar size="sm" shape="square">
        <AvatarFallback>Na</AvatarFallback>
      </Avatar>
    </div>
  )
}

export { Example }
