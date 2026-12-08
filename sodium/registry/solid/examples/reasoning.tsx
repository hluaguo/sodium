import { Reasoning } from "@/components/ui/reasoning"

export function Example(props: { streaming?: boolean } = {}) {
  return (
    <div style={{ width: "min(100%, 28rem)", "min-width": "0" }}>
      <Reasoning streaming={props.streaming} elapsed={props.streaming ? undefined : 14}>
        <p>
          The failing test expects the session to expire after 30 minutes, but the fixture freezes the clock at login.
        </p>
        <p>
          Advancing the fake timer before the assertion should reproduce it. I'll check whether other tests rely on the
          frozen clock first.
        </p>
      </Reasoning>
    </div>
  )
}
