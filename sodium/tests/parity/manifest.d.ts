declare module "virtual:parity-examples" {
  export const examples: { name: string; block: boolean; load: () => Promise<() => unknown> }[]
}
