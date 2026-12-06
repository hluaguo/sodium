import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover"

function Example() {
  return (
    <Popover>
      <PopoverTrigger>Share</PopoverTrigger>
      <PopoverContent>
        <PopoverTitle>Share this project</PopoverTitle>
        <PopoverDescription>Anyone with the link can view it.</PopoverDescription>
        <div style={{ display: "flex", gap: "0.375rem", "margin-top": "0.25rem" }}>
          <Input size="sm" aria-label="Link" readonly value="sodium.dev/p/apollo" />
          <Button size="sm" onClick={() => navigator.clipboard.writeText("https://sodium.dev/p/apollo")}>
            Copy
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  )
}

export { Example }
