declare module "virtual:sodium-docs" {
  const index: Record<string, () => Promise<{ default: unknown }>>
  export default index
}
