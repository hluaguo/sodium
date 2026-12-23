const files = import.meta.glob<string>("../../frames/kit/library/posters/*.webp", {
  eager: true,
  query: "?url&no-inline",
  import: "default",
})
export const posterOf = (name: string) => files[`../../frames/kit/library/posters/${name}.webp`]
