export type ApiKeyScope = "read" | "write" | "admin"
export type ApiKey = {
  id: string
  name: string
  /** The secret's visible start, like "sk_live". */
  prefix: string
  /** The secret's last four characters. */
  last4: string
  scope: ApiKeyScope
  created: string
  lastUsed: string
  revoked?: boolean
}
export type ApiKeyRequest = { name: string; scope: ApiKeyScope }

export const apiKeyScopes: { value: ApiKeyScope; label: string }[] = [
  { value: "read", label: "Read only" },
  { value: "write", label: "Read and write" },
  { value: "admin", label: "Full access" },
]

export const apiKeys: ApiKey[] = [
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

export function scopeLabel(scope: ApiKeyScope) {
  return apiKeyScopes.find((option) => option.value === scope)?.label ?? scope
}

export function maskKey(key: Pick<ApiKey, "prefix" | "last4">) {
  return `${key.prefix}_••••${key.last4}`
}

export function keyNameProblem(name: string, keys: readonly ApiKey[]): string | undefined {
  const trimmed = name.trim()
  if (!trimmed) return "Name the key so you can recognize it later."
  if (keys.some((key) => !key.revoked && key.name.toLowerCase() === trimmed.toLowerCase()))
    return "An active key already has this name."
  return undefined
}

/** A stand-in secret for the demo, the same in every framework for the same name and count. */
export function demoSecret(name: string, count: number) {
  let seed = 2166136261
  for (const char of `${name}:${count}`) seed = Math.imul(seed ^ char.charCodeAt(0), 16777619)
  const alphabet = "abcdefghijklmnopqrstuvwxyz0123456789"
  let secret = ""
  for (let i = 0; i < 32; i++) {
    seed = Math.imul(seed ^ (seed >>> 15), 2246822507) ^ Math.imul(seed ^ (seed >>> 13), 3266489909)
    secret += alphabet[(seed >>> 0) % alphabet.length]
  }
  return `sk_live_${secret}`
}

/** A listed key for a new secret: everything but the secret itself. */
export function keyFromSecret(request: ApiKeyRequest, secret: string, id: string): ApiKey {
  const cut = secret.lastIndexOf("_")
  return {
    id,
    name: request.name.trim(),
    prefix: cut > 0 ? secret.slice(0, cut) : "sk",
    last4: secret.slice(-4),
    scope: request.scope,
    created: "Just now",
    lastUsed: "Never",
  }
}
