import { useEffect, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { PromptComposer, type ComposerAttachment, type QueuedMessage } from "@/components/ui/prompt-composer"

export function Example(props: { placeholder?: string } = {}) {
  const counter = useRef(1)
  const [running, setRunning] = useState(false)
  const [queue, setQueue] = useState<QueuedMessage[]>([])
  const [files, setFiles] = useState<ComposerAttachment[]>([{ id: "brief", name: "session-brief.md", size: "4 KB" }])
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const queueRef = useRef(queue)
  queueRef.current = queue
  useEffect(() => () => clearTimeout(timer.current), [])
  const finish = () => {
    clearTimeout(timer.current)
    timer.current = setTimeout(() => {
      const [next, ...rest] = queueRef.current
      setQueue(rest)
      if (next) finish()
      else setRunning(false)
    }, 2400)
  }
  const submit = (text: string) => {
    if (running) return setQueue((items) => [...items, { id: String(Date.now()), text }])
    setRunning(true)
    finish()
  }
  return (
    <div style={{ width: "min(100%, 32rem)", minWidth: 0 }}>
      <PromptComposer
        placeholder={props.placeholder}
        running={running}
        onSubmit={submit}
        onStop={() => {
          clearTimeout(timer.current)
          setQueue([])
          setRunning(false)
        }}
        attachments={files}
        onRemoveAttachment={(id) => setFiles((items) => items.filter((file) => file.id !== id))}
        queue={queue}
        onRemoveQueued={(id) => setQueue((items) => items.filter((item) => item.id !== id))}
      >
        <Button
          variant="ghost"
          size="icon"
          aria-label="Attach file"
          onClick={() => {
            const number = ++counter.current
            setFiles((items) => [...items, { id: String(number), name: `notes-${number}.txt`, size: "1 KB" }])
          }}
        >
          <svg
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="m12.5 7.25-4.6 4.6a2.75 2.75 0 0 1-3.9-3.9l4.95-4.95a1.75 1.75 0 0 1 2.5 2.5L6.5 10.45a.75.75 0 0 1-1.05-1.05L9.75 5.1" />
          </svg>
        </Button>
      </PromptComposer>
    </div>
  )
}
