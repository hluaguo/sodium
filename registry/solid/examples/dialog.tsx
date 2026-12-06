import { createSignal } from "solid-js"
import { Input } from "@/components/ui/input"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"

function Example() {
  const [name, setName] = createSignal("Apollo")
  const [draft, setDraft] = createSignal("Apollo")

  return (
    <Dialog
      onOpenChange={(open, details) => {
        if (open) setDraft(name())
        else if (details.returnValue === "save") setName(draft())
      }}
    >
      <DialogTrigger>Rename {name()}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Rename project</DialogTitle>
          <DialogDescription>Links to the old name keep working.</DialogDescription>
        </DialogHeader>
        <Input aria-label="Project name" value={draft()} onValueChange={(value) => setDraft(value)} />
        <DialogFooter>
          <DialogClose>Cancel</DialogClose>
          <DialogClose variant="primary" value="save">
            Save
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export { Example }
