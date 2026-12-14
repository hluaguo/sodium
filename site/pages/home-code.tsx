import { Show } from "solid-js"
import { usageFor } from "../lib/catalog"
import { LoadFallback } from "../lib/code"
import { CopyButton } from "../lib/copy"
import { useApi } from "../lib/docs-cache"
import { framework, FrameworkSwitch } from "../lib/framework"
import { selectHomeText } from "../lib/home-feel"
import { modLabel } from "../lib/keys"
import { inviteStar } from "../lib/notify"

export default function HomeCode(props: { name: string }) {
  const api = useApi(() => props.name)
  let code: HTMLPreElement | undefined
  const snippet = () => {
    const item = api.data()
    return item && usageFor(item, framework())
  }
  return (
    <>
      <div class="workbench-code-tools">
        <FrameworkSwitch />
        <Show when={snippet()} keyed>
          {(text) => (
            <CopyButton
              label="Copy"
              text={() => text}
              onCopied={inviteStar}
              onFailure={() => selectHomeText(code)}
              failureLabel={`Press ${modLabel}C`}
            />
          )}
        </Show>
      </div>
      <Show when={api.data()} fallback={<LoadFallback failed={api.failed()} retry={api.retry} />}>
        <pre tabindex={0} ref={code}>
          {snippet()}
        </pre>
      </Show>
    </>
  )
}
