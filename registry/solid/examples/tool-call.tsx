import { ToolCall, ToolCallGroup, type ToolCallStatus } from "@/components/ui/tool-call"

export function Example(props: { status?: ToolCallStatus } = {}) {
  return (
    <div style={{ display: "grid", gap: "0.25rem", width: "min(100%, 28rem)", "min-width": "0" }}>
      <ToolCallGroup label="Explored 3 files">
        <ToolCall name="read_file" detail="src/auth/session.ts" duration="18ms" />
        <ToolCall name="read_file" detail="src/auth/session.test.ts" duration="12ms" />
        <ToolCall name="grep" detail="useFakeTimers" duration="41ms" />
      </ToolCallGroup>
      <ToolCall
        name="run_tests"
        detail="pnpm test session"
        status={props.status ?? "complete"}
        duration="2.4s"
        input={'{\n  "command": "pnpm test session",\n  "timeout": 60000\n}'}
        output={
          props.status === "error"
            ? "FAIL src/auth/session.test.ts\n  expected 'expired', received 'active'"
            : "PASS src/auth/session.test.ts\n  12 passed (2.4s)"
        }
      />
      <ToolCall name="write_file" detail="src/auth/session.ts" status="awaiting" />
    </div>
  )
}
