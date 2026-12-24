declare module "virtual:sodium-docs" {
  const index: Record<string, () => Promise<{ default: import("./lib/docs-cache").ApiDocs }>>
  export default index
}

declare module "virtual:sodium-docs/examples" {
  type Example = {
    title: string
    template?: boolean
    viewport?: "desktop"
    load: () => Promise<{
      Example: (props: { headingLevel?: 1 | 2 | 3; shareBase?: string }) => import("@solidjs/web").JSX.Element
    }>
  }
  const examples: Record<string, Example>
  export default examples
}

declare module "virtual:sodium-films" {
  const films: Record<string, () => Promise<import("../frames/kit/shared/frame").Motion>>
  export default films
}
declare module "virtual:sodium-library" {
  const index: import("./lib/library-index").LibraryIndex
  export default index
}

declare module "*/frames/kit/scripts/frames.mjs" {
  export function entries(): Promise<import("../frames/kit/registry").Entry[]>
}

declare module "*/frames/kit/scripts/release.mjs" {
  export function download(): Map<string, Buffer>
}
