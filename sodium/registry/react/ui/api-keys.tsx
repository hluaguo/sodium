"use client"
import { useRef, useState } from "react"
import { Button } from "./button"
import { CopyButton } from "./copy-button"
import { Field, FieldError, FieldLabel } from "./field"
import { Input } from "./input"
import { Select, SelectContent, SelectItem, SelectLabel, SelectTrigger } from "./select"
import {
  apiKeys,
  apiKeyScopes,
  demoSecret,
  keyFromSecret,
  keyNameProblem,
  maskKey,
  scopeLabel,
  type ApiKey,
  type ApiKeyRequest,
  type ApiKeyScope,
} from "@/lib/sodium-api-keys"
import "./api-keys.css"

export type { ApiKey, ApiKeyRequest, ApiKeyScope }
export type ApiKeysProps = {
  keys?: ApiKey[]
  /** Creates the key on your server and returns its secret, which is shown once. */
  onCreate?: (request: ApiKeyRequest) => unknown
  onRevoke?: (key: ApiKey) => unknown
}

export function ApiKeys({ keys: initial = apiKeys, onCreate, onRevoke }: ApiKeysProps = {}) {
  const [created, setCreated] = useState<ApiKey[]>([])
  const [revoked, setRevoked] = useState<string[]>([])
  const [name, setName] = useState("")
  const [scope, setScope] = useState<ApiKeyScope>("read")
  const [check, setCheck] = useState(false)
  const [secret, setSecret] = useState<{ id: string; value: string } | null>(null)
  const [confirming, setConfirming] = useState("")
  const [status, setStatus] = useState("")
  const body = useRef<HTMLDivElement>(null)
  const nameField = useRef<HTMLInputElement>(null)
  const keys = [...created, ...initial]
  const isRevoked = (key: ApiKey) => !!key.revoked || revoked.includes(key.id)
  const current = keys.map((key) => ({ ...key, revoked: isRevoked(key) }))
  const nameError = check ? keyNameProblem(name, current) : undefined
  const focusLater = (selector: string) =>
    requestAnimationFrame(() => body.current?.querySelector<HTMLElement>(selector)?.focus())

  async function create() {
    setCheck(true)
    if (keyNameProblem(name, current)) return nameField.current?.focus()
    const request = { name: name.trim(), scope }
    const result = await onCreate?.(request)
    const value = typeof result === "string" ? result : demoSecret(request.name, created.length)
    const key = keyFromSecret(request, value, `new-${created.length + 1}`)
    // Commit the reveal and rows together; never clone a one-time secret.
    setCreated((old) => [key, ...old])
    setSecret({ id: key.id, value })
    setName("")
    setCheck(false)
    setStatus(`Created ${key.name}. Copy its secret now.`)
  }
  async function revoke(key: ApiKey) {
    await onRevoke?.(key)
    setRevoked((old) => [...old, key.id])
    setConfirming("")
    if (secret?.id === key.id) setSecret(null)
    setStatus(`Revoked ${key.name}.`)
  }

  return (
    <section data-slot="api-keys" aria-label="API keys">
      <header data-ak-head="">
        <h2>API keys</h2>
        <span>{current.filter((key) => !key.revoked).length} active</span>
      </header>
      <form data-ak-create="" noValidate onSubmit={(event) => event.preventDefault()}>
        <Field name="key-name" invalid={!!nameError}>
          <FieldLabel>Key name</FieldLabel>
          <Input
            ref={nameField}
            autoComplete="off"
            placeholder="CI deploys"
            value={name}
            onValueChange={(value) => setName(value)}
          />
          {nameError && <FieldError match>{nameError}</FieldError>}
        </Field>
        <div data-ak-scope="">
          <Select
            items={apiKeyScopes}
            value={scope}
            onValueChange={(value) => {
              if (value) setScope(value as ApiKeyScope)
            }}
          >
            <SelectLabel>Permission</SelectLabel>
            <SelectTrigger />
            <SelectContent>
              {apiKeyScopes.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button type="submit" onClick={create}>
          Create key
        </Button>
      </form>
      <div data-ak-body="" ref={body}>
        {secret && (
          <div data-ak-item="reveal" data-ak-reveal="">
            <p>
              <strong>Copy your new key now.</strong> It won't be shown again.
            </p>
            <div data-ak-secret-row="">
              <code data-ak-secret="">{secret.value}</code>
              <CopyButton text={secret.value} label="Copy secret key" size="sm" />
            </div>
            <Button variant="outline" size="sm" onClick={() => setSecret(null)}>
              Done
            </Button>
          </div>
        )}
        {keys.map((key) => (
          <div
            key={key.id}
            data-ak-item={`key:${key.id}`}
            data-ak-row=""
            data-revoked={isRevoked(key) ? "" : undefined}
          >
            <div data-ak-info="">
              <div data-ak-title="">
                <strong>{key.name}</strong>
                <span>{scopeLabel(key.scope)}</span>
              </div>
              <code>{maskKey(key)}</code>
              <span data-ak-meta="">
                {isRevoked(key) ? `Created ${key.created}` : `Created ${key.created} · Last used ${key.lastUsed}`}
              </span>
            </div>
            {isRevoked(key) ? (
              <span data-ak-revoked="">Revoked</span>
            ) : confirming === key.id ? (
              <div data-ak-confirm="" role="group" aria-label={`Revoke ${key.name}?`}>
                <Button variant="danger" size="sm" aria-label={`Revoke ${key.name} now`} onClick={() => revoke(key)}>
                  Revoke
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={`Keep ${key.name}`}
                  onClick={() => {
                    setConfirming("")
                    focusLater(`[data-ak-item="key:${key.id}"] [data-ak-revoke]`)
                  }}
                >
                  Keep
                </Button>
              </div>
            ) : (
              <Button
                variant="ghost"
                size="sm"
                data-ak-revoke=""
                aria-label={`Revoke ${key.name}`}
                onClick={() => {
                  setConfirming(key.id)
                  focusLater(`[data-ak-item="key:${key.id}"] [data-ak-confirm] [data-variant="danger"]`)
                }}
              >
                Revoke
              </Button>
            )}
          </div>
        ))}
      </div>
      <p data-ak-announce="" role="status">
        {status}
      </p>
    </section>
  )
}
