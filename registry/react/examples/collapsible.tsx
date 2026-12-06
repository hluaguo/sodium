import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "@/components/ui/collapsible"

function Example() {
  return (
    <Collapsible style={{ width: "min(100%, 20rem)" }}>
      <CollapsibleTrigger>3 more environment variables</CollapsibleTrigger>
      <CollapsiblePanel>
        <code>DATABASE_URL</code>, <code>REDIS_URL</code>, <code>SENTRY_DSN</code>
      </CollapsiblePanel>
    </Collapsible>
  )
}

export { Example }
