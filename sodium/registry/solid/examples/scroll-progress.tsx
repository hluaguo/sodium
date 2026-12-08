import { ScrollProgress, type ScrollProgressSection } from "@/components/ui/scroll-progress"

const sections: ScrollProgressSection[] = [
  {
    title: "Structure",
    paragraphs: [
      "Start with a small set of forms. Use alignment to establish relationships between each part of the composition.",
      "A consistent module gives even complex arrangements a shared rhythm. Leave room for the eye to rest between focal points.",
    ],
  },
  {
    title: "Rhythm",
    paragraphs: [
      "Repeat a pattern, then introduce a measured variation. The space between objects is as important as their outlines.",
      "A sequence of intervals makes a layout feel deliberate without relying on decoration.",
    ],
  },
  {
    title: "Contrast",
    paragraphs: [
      "Use differences in weight, scale and luminance to guide attention. Strong contrast makes the primary idea immediately legible.",
      "Keep secondary elements quieter so they support rather than compete with the main subject.",
    ],
  },
  {
    title: "Resolution",
    paragraphs: [
      "Review the entire composition at multiple scales. Remove details that do not contribute to meaning.",
      "The finished arrangement should feel coherent whether viewed close up or from a distance.",
    ],
  },
]
export function Example() {
  return <ScrollProgress label="Notes on composition" sections={sections} />
}
