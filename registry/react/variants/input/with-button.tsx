import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

function Example() {
  return (
    <form
      style={{ display: "flex", gap: "0.5rem", width: "min(100%, 24rem)" }}
      onSubmit={(event) => event.preventDefault()}
    >
      <Input type="email" name="email" aria-label="Email address" placeholder="teammate@company.com" />
      <Button type="submit">Invite</Button>
    </form>
  )
}

export { Example }
