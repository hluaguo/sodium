import { ApiKeys, type ApiKey, type ApiKeyRequest } from "@/components/ui/api-keys"

const apiKeys: ApiKey[] = [
  {
    id: "production",
    name: "Production server",
    prefix: "sk_live",
    last4: "4f2a",
    scope: "write",
    created: "Mar 2, 2026",
    lastUsed: "2 minutes ago",
  },
  {
    id: "analytics",
    name: "Analytics export",
    prefix: "sk_live",
    last4: "9c1e",
    scope: "read",
    created: "Jan 18, 2026",
    lastUsed: "Yesterday",
  },
  {
    id: "staging",
    name: "Staging",
    prefix: "sk_test",
    last4: "77d0",
    scope: "admin",
    created: "Nov 4, 2025",
    lastUsed: "Never",
  },
]

function createDemoKey(request: ApiKeyRequest) {
  return `demo_${request.scope}_${request.name.replace(/\s+/g, "-")}`
}

export function Example() {
  return <ApiKeys keys={apiKeys} onCreate={createDemoKey} onRevoke={() => undefined} />
}
