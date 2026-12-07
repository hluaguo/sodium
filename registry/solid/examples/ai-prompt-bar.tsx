import { AiPromptBar, type PromptRequest } from "@/components/ui/ai-prompt-bar"

function previewReply(request: PromptRequest, signal: AbortSignal): Promise<string> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", abort)
      resolve(`${request.mode} preview: Review ${request.scope.join(", ") || "the request"} and prepare a concise response.`)
    }, 1800)
    function abort() {
      clearTimeout(timer)
      reject(new DOMException("Stopped", "AbortError"))
    }
    if (signal.aborted) abort()
    else signal.addEventListener("abort", abort, { once: true })
  })
}

export function Example() {
  return <AiPromptBar onSubmit={previewReply} />
}
