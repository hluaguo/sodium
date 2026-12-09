import { CodeBlock } from "@/components/ui/code-block"

const code = `import { defineConfig } from "vite"
import solid from "vite-plugin-solid"

// Serve the docs on a fixed port so the agent bridge can find them.
export default defineConfig({
  plugins: [solid()],
  server: { port: 5173, strictPort: true },
  build: { target: "es2022", sourcemap: true },
})`

function Example(props: { lineNumbers?: boolean; wrap?: boolean; filename?: boolean } = {}) {
  return (
    <div style={{ width: "min(100%, 32rem)", "min-width": "0" }}>
      <CodeBlock
        code={code}
        language="ts"
        filename={props.filename === false ? undefined : "vite.config.ts"}
        lineNumbers={props.lineNumbers ?? true}
        wrap={props.wrap}
        highlight="7-8"
      />
    </div>
  )
}

export { Example }
