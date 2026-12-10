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
