import { InteractiveAccordionGallery, type GalleryPanel } from "@/components/ui/interactive-accordion-gallery"

const panels: readonly GalleryPanel[] = [
  {
    title: "Fold",
    description: "A single plane, folded into a continuous angular form.",
    path: "M20 120 90 35 160 120 90 205ZM90 35v170M20 120h140M90 35l100 55-30 30M90 205l100-55-30-30",
  },
  {
    title: "Orbit",
    description: "Interlocking elliptical paths converge on a shared axis.",
    path: "M20 120a100 42 0 1 0 200 0 100 42 0 1 0-200 0M120 20a42 100 0 1 0 0 200 42 100 0 1 0 0-200M50 50l140 140M190 50 50 190",
  },
  {
    title: "Lattice",
    description: "Repeating cells establish a measured spatial rhythm.",
    path: "M30 30h180v180H30ZM30 75h180M30 120h180M30 165h180M75 30v180M120 30v180M165 30v180M30 30l180 180M210 30 30 210",
  },
  {
    title: "Aperture",
    description: "Nested frames draw the eye towards a single opening.",
    path: "M20 20h200v200H20ZM45 45h150v150H45ZM70 70h100v100H70ZM95 95h50v50H95ZM20 20l75 75M220 20l-75 75M20 220l75-75M220 220l-75-75",
  },
]

export function Example() {
  return <InteractiveAccordionGallery label="Studies in form" panels={panels} />
}
