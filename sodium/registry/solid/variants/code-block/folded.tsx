import { CodeBlock } from "@/components/ui/code-block"

const script = `#!/usr/bin/env bash
set -euo pipefail

# Build once, then deploy the static site.
pnpm install --frozen-lockfile
pnpm build
for target in staging production; do
  echo "Deploying to $target"
  pnpm wrangler deploy --env "$target"
done
echo "Done in $SECONDS seconds"`

function Example() {
  return (
    <div style={{ width: "min(100%, 32rem)", "min-width": "0" }}>
      <CodeBlock code={script} language="bash" label="Deploy script" collapsedLines={5} />
    </div>
  )
}

export { Example }
