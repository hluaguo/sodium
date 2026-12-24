const files = import.meta.glob<string>("../stills/**/*.webp", {
  eager: true,
  query: "?url&no-inline",
  import: "default",
})
export const uiStill = (name: string) => files[`../stills/ui/${name}.webp`]
export const filmStill = (name: string) => files[`../stills/frames/${name}.webp`]

export function titlePictures(items: { name: string; title: string; href: string; group?: string }[], count: number) {
  return items
    .map(({ name, title, href, group }) => ({ src: group === "Frames" ? filmStill(name) : uiStill(name), title, href }))
    .filter((picture): picture is typeof picture & { src: string } => !!picture.src)
    .slice(0, count)
}
