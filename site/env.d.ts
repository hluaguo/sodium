declare module "virtual:sodium-docs" {
  const index: Record<string, () => Promise<{ default: unknown }>>
  export default index
}

declare module "virtual:sodium-docs/examples" {
  type Example = {
    title: string
    template?: boolean
    load: () => Promise<{ Example: () => import("@solidjs/web").JSX.Element }>
  }
  const examples: Record<string, Example>
  export default examples
}
