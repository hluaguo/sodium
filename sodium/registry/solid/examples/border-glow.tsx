import { BorderGlowCard, BorderGlowGroup } from "@/components/ui/border-glow"
import { Button } from "@/components/ui/button"
import { createSignal } from "solid-js"

export function Example() {
  const [trace, setTrace] = createSignal(0)
  return (
    <div style={{ display: "grid", gap: "1rem", width: "min(100%, 40rem, calc(100vw - 5.5rem))" }}>
      <BorderGlowGroup label="Sodium features" traceCard="bridge" traceKey={trace()}>
        <BorderGlowCard id="bridge">
          <svg
            aria-hidden="true"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
          >
            <path d="M4 8h16M4 16h16M8 4v16M16 4v16" />
          </svg>
          <strong>Agent bridge</strong>
          <span>Operate controls by name.</span>
          <Button size="sm" variant="outline" onClick={() => setTrace((n) => n + 1)}>
            Trace bridge card
          </Button>
        </BorderGlowCard>
        <BorderGlowCard id="registry">
          <svg
            aria-hidden="true"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
          >
            <path d="m3 7 9-4 9 4-9 4-9-4Zm0 5 9 4 9-4M3 17l9 4 9-4" />
          </svg>
          <strong>Registry</strong>
          <span>Copy source into your app.</span>
        </BorderGlowCard>
        <BorderGlowCard id="motion">
          <svg
            aria-hidden="true"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
          >
            <path d="M3 18c5 0 5-12 10-12h8M17 2l4 4-4 4" />
          </svg>
          <strong>Motion tokens</strong>
          <span>One coherent rhythm.</span>
        </BorderGlowCard>
        <BorderGlowCard id="mcp">
          <svg
            aria-hidden="true"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
          >
            <path d="M8 4H4v16h4M16 4h4v16h-4M9 12h6" />
          </svg>
          <strong>MCP</strong>
          <span>Inspect rendered interfaces.</span>
        </BorderGlowCard>
        <BorderGlowCard id="frameworks" wide>
          <svg
            aria-hidden="true"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
          >
            <rect x="3" y="6" width="12" height="12" rx="2" />
            <rect x="9" y="3" width="12" height="12" rx="2" />
          </svg>
          <strong>React + Solid</strong>
          <span>Behavior shared in the core.</span>
        </BorderGlowCard>
      </BorderGlowGroup>
    </div>
  )
}
