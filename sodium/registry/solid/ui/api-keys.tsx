import { createSignal, For, Show } from "solid-js"
import { Button } from "./button"
import { CopyButton } from "./copy-button"
import { Field, FieldError, FieldLabel } from "./field"
import { Input } from "./input"
import { Select, SelectContent, SelectItem, SelectLabel, SelectTrigger } from "./select"
import {
  apiKeyScopes,
  keyFromSecret,
  keyNameProblem,
  maskKey,
  scopeLabel,
  type ApiKey,
  type ApiKeyRequest,
  type ApiKeyScope,
} from "@/lib/sodium-api-keys"
import { createPendingAction } from "@/lib/sodium-pending-action"
import "./api-keys.css"

export type { ApiKey, ApiKeyRequest, ApiKeyScope }
export type ApiKeysProps = {
  keys?: ApiKey[]
  /** Creates the key on your server and returns its secret, which is shown once. */
  onCreate?: (request: ApiKeyRequest) => string | Promise<string>
  onRevoke?: (key: ApiKey) => unknown
}

export function ApiKeys(props: ApiKeysProps = {}) {
  const [created, setCreated] = createSignal<ApiKey[]>([])
  const [revoked, setRevoked] = createSignal<string[]>([])
  const [name, setName] = createSignal("")
  const [scope, setScope] = createSignal<ApiKeyScope>("read")
  const [check, setCheck] = createSignal(false)
  const [secret, setSecret] = createSignal<{ id: string; value: string } | null>(null)
  const [confirming, setConfirming] = createSignal("")
  const [failure, setFailure] = createSignal("")
  const [pending, setPending] = createSignal(false)
  const runAction = createPendingAction(setPending, setFailure)
  const [status, setStatus] = createSignal("")
  let body!: HTMLDivElement
  let nameField: HTMLInputElement | undefined
  const keys = () => [...created(), ...(props.keys ?? [])]
  const isRevoked = (key: ApiKey) => !!key.revoked || revoked().includes(key.id)
  const current = () => keys().map((key) => ({ ...key, revoked: isRevoked(key) }))
  const nameError = () => (check() ? keyNameProblem(name(), current()) : undefined)
  const focusLater = (selector: string) =>
    requestAnimationFrame(() => body.querySelector<HTMLElement>(selector)?.focus())

  function create() {
    const handle = props.onCreate
    if (!handle) return
    setCheck(true)
    if (keyNameProblem(name(), current())) return nameField?.focus()
    const request = { name: name().trim(), scope: scope() }
    return runAction(async () => {
      const value = await handle(request)
      if (typeof value !== "string" || !value.trim())
        throw new Error("The key provider returned an empty or invalid secret.")
      let number = created().length + 1
      while (keys().some((item) => item.id === `new-${number}`)) number++
      const key = keyFromSecret(request, value, `new-${number}`)
      // Commit the reveal and rows together; never clone a one-time secret.
      setCreated((old) => [key, ...old])
      setSecret({ id: key.id, value })
      setName("")
      setCheck(false)
      setStatus(`Created ${key.name}. Copy its secret now.`)
    })
  }
  function revoke(key: ApiKey) {
    const handle = props.onRevoke
    if (!handle) return
    return runAction(async () => {
      await handle(key)
      setRevoked((old) => [...old, key.id])
      setConfirming("")
      if (secret()?.id === key.id) setSecret(null)
      setStatus(`Revoked ${key.name}.`)
    })
  }

  return (
    <section data-slot="api-keys" aria-label="API keys">
      <header data-ak-head="">
        <h2>API keys</h2>
        <span>{current().filter((key) => !key.revoked).length} active</span>
      </header>
      <form data-ak-create="" novalidate onSubmit={(event) => event.preventDefault()}>
        <Field name="key-name" invalid={!!nameError()}>
          <FieldLabel>Key name</FieldLabel>
          <Input
            disabled={pending()}
            ref={nameField}
            autocomplete="off"
            placeholder="CI deploys"
            value={name()}
            onValueChange={(value) => setName(value)}
          />
          <Show when={nameError()}>{(error) => <FieldError match>{error()}</FieldError>}</Show>
        </Field>
        <div data-ak-scope="">
          <Select
            disabled={pending()}
            items={apiKeyScopes}
            value={scope()}
            onValueChange={(value) => {
              if (value) setScope(value as ApiKeyScope)
            }}
          >
            <SelectLabel>Permission</SelectLabel>
            <SelectTrigger />
            <SelectContent>
              <For each={apiKeyScopes}>{(option) => <SelectItem value={option.value}>{option.label}</SelectItem>}</For>
            </SelectContent>
          </Select>
        </div>
        <Button type="submit" disabled={pending() || !props.onCreate} onClick={create}>
          Create key
        </Button>
      </form>
      <div data-ak-body="" ref={body}>
        <Show when={secret()}>
          {(reveal) => (
            <div data-ak-item="reveal" data-ak-reveal="">
              <p>
                <strong>Copy your new key now.</strong> It won't be shown again.
              </p>
              <div data-ak-secret-row="">
                <code data-ak-secret="">{reveal().value}</code>
                <CopyButton text={reveal().value} label="Copy secret key" size="sm" />
              </div>
              <Button variant="outline" size="sm" onClick={() => setSecret(null)}>
                Done
              </Button>
            </div>
          )}
        </Show>
        <For each={keys()}>
          {(key) => (
            <div data-ak-item={`key:${key.id}`} data-ak-row="" data-revoked={isRevoked(key) ? "" : undefined}>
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
              <Show when={!isRevoked(key)} fallback={<span data-ak-revoked="">Revoked</span>}>
                <Show
                  when={confirming() === key.id}
                  fallback={
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={pending() || !props.onRevoke}
                      data-ak-revoke=""
                      aria-label={`Revoke ${key.name}`}
                      onClick={() => {
                        setConfirming(key.id)
                        focusLater(`[data-ak-item="key:${key.id}"] [data-ak-confirm] [data-variant="danger"]`)
                      }}
                    >
                      Revoke
                    </Button>
                  }
                >
                  <div data-ak-confirm="" role="group" aria-label={`Revoke ${key.name}?`}>
                    <Button
                      variant="danger"
                      size="sm"
                      disabled={pending() || !props.onRevoke}
                      aria-label={`Revoke ${key.name} now`}
                      onClick={() => revoke(key)}
                    >
                      Revoke
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={pending()}
                      aria-label={`Keep ${key.name}`}
                      onClick={() => {
                        setConfirming("")
                        focusLater(`[data-ak-item="key:${key.id}"] [data-ak-revoke]`)
                      }}
                    >
                      Keep
                    </Button>
                  </div>
                </Show>
              </Show>
            </div>
          )}
        </For>
      </div>
      <p data-ak-announce="" role="status">
        {status()}
      </p>
      <Show when={failure()}>{(message) => <p role="alert">{message()}</p>}</Show>
    </section>
  )
}
