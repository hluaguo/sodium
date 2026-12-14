import { ProjectIndex, type ProjectIndexItem } from "@/components/ui/project-index"

const print = (body: string, fill: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 360"><rect width="480" height="360" fill="${fill}"/>${body}</svg>`)}`
const spatial = print(
  `<g fill="none" stroke="#e9e9e9" stroke-width="1.5">
    ${Array.from({ length: 9 }, (_, i) => `<path d="M${66 + i * 10} ${90 + i * 12}l300 -54v160l-300 54z"/>`).join("")}
  </g>`,
  "#202020",
)
const reveal = print(
  `<g fill="#222">
    ${Array.from({ length: 8 }, (_, i) => `<rect x="${72 + i * 42}" y="${58 + i * 24}" width="38" height="${244 - i * 24}" rx="2"/>`).join("")}
  </g>`,
  "#e8e8e8",
)
const tactile = print(
  `<g stroke="#ddd" stroke-width="1.5" fill="#292929">
    ${Array.from({ length: 5 }, (_, i) => `<rect x="174" y="86" width="132" height="188" rx="8" transform="rotate(${i * 13 - 26} 240 275)"/>`).join("")}
  </g><circle cx="240" cy="158" r="32" fill="none" stroke="#ddd" stroke-width="1.5"/>`,
  "#202020",
)
const projects: ProjectIndexItem[] = [
  {
    id: "spatial",
    title: "Spatial gallery",
    detail: "Depth & navigation",
    href: "https://sodium-ui.dev/blocks/spatial-gallery",
    image: { src: spatial, alt: "A deep stack of outlined planes" },
  },
  {
    id: "reveal",
    title: "Scroll reveal",
    detail: "Scroll-driven transitions",
    href: "https://sodium-ui.dev/components/scroll-reveal",
    image: { src: reveal, alt: "A rising sequence of black strips" },
  },
  {
    id: "tactile",
    title: "Tactile carousel",
    detail: "Pointer gestures",
    href: "https://sodium-ui.dev/components/tactile-carousel",
    image: { src: tactile, alt: "A fan of five dark prints" },
  },
]

export function Example() {
  return (
    <div style={{ width: "min(100%, 40rem)" }}>
      <ProjectIndex label="Selected projects" projects={projects} />
    </div>
  )
}
