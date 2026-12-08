import { createSignal, onSettled } from "solid-js"
import { Button } from "@/components/ui/button"
import { PromptComposer, type ComposerAttachment, type QueuedMessage } from "@/components/ui/prompt-composer"

export function Example(props: { placeholder?: string } = {}) {
  const [running, setRunning] = createSignal(false)
  const [queue, setQueue] = createSignal<QueuedMessage[]>([])
  const [files, setFiles] = createSignal<ComposerAttachment[]>([
    { id: "brief", name: "session-brief.md", size: "4 KB" },
  ])
  let timer: ReturnType<typeof setTimeout> | undefined
  onSettled(() => () => clearTimeout(timer))
  const finish = () => {
    clearTimeout(timer)
    timer = setTimeout(() => {
      const [next, ...rest] = queue()
      setQueue(rest)
      if (next) finish()
      else setRunning(false)
    }, 2400)
  }
  const submit = (text: string) => {
    if (running()) return setQueue((items) => [...items, { id: String(Date.now()), text }])
    setRunning(true)
    finish()
  }
  return (
    <div style={{ width: "min(100%, 32rem)", "min-width": "0" }}>
      <PromptComposer
        placeholder={props.placeholder}
        running={running()}
        onSubmit={submit}
        onStop={() => {
          clearTimeout(timer)
          setQueue([])
          setRunning(false)
        }}
        attachments={files()}
        onRemoveAttachment={(id) => setFiles((items) => items.filter((file) => file.id !== id))}
        queue={queue()}
        onRemoveQueued={(id) => setQueue((items) => items.filter((item) => item.id !== id))}
      >
        <Button
          variant="ghost"
          size="icon"
          aria-label="Attach file"
          onClick={() =>
            setFiles((items) => [
              ...items,
              { id: String(items.length + 1), name: `notes-${items.length + 1}.txt`, size: "1 KB" },
            ])
          }
        >
          <svg
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="m12.5 7.25-4.6 4.6a2.75 2.75 0 0 1-3.9-3.9l4.95-4.95a1.75 1.75 0 0 1 2.5 2.5L6.5 10.45a.75.75 0 0 1-1.05-1.05L9.75 5.1" />
          </svg>
        </Button>
      </PromptComposer>
    </div>
  )
}
