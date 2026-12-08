import { ScrollReveal, type ScrollRevealChapter } from "@/components/ui/scroll-reveal"

const chapters: ScrollRevealChapter[] = [
  {
    id: "volume",
    index: "01",
    title: "Volume",
    layout: "masonry",
    items: [
      {
        id: "arc",
        title: "Arc in space",
        category: "01",
        ratio: "wide",
        span: 2,
        preview: () => (
          <svg viewBox="0 0 360 154" fill="none">
            <path d="M102 134V94a78 78 0 0 1 156 0v40" stroke="currentColor" stroke-width="1.5" />
            <path d="M126 134V94a54 54 0 0 1 108 0v40" stroke="currentColor" stroke-width="24" />
            <path d="M150 134V94a30 30 0 0 1 60 0v40" fill="currentColor" fill-opacity=".16" />
            <path d="M64 134h232" stroke="currentColor" stroke-width="1.5" />
          </svg>
        ),
      },
      {
        id: "fold",
        title: "Fold",
        category: "02",
        ratio: "portrait",
        preview: () => (
          <svg viewBox="0 0 200 250" fill="none">
            <path d="m32 83 68-39 68 39v84l-68 39-68-39Z" stroke="currentColor" stroke-width="1.5" />
            <path d="m32 83 68 39 68-39v84l-68 39v-84" fill="currentColor" fill-opacity=".17" />
            <path d="m100 122 68-39v84l-68 39Z" fill="currentColor" />
            <path d="m32 83 68 39 68-39M100 44v162" stroke="currentColor" stroke-width="1.5" />
          </svg>
        ),
      },
      {
        id: "column",
        title: "Column",
        category: "03",
        ratio: "portrait",
        preview: () => (
          <svg viewBox="0 0 200 250" fill="none">
            <ellipse cx="100" cy="53" rx="50" ry="19" stroke="currentColor" stroke-width="1.5" />
            <path
              d="M50 53v143a50 19 0 0 0 100 0V53"
              stroke="currentColor"
              stroke-width="1.5"
              fill="currentColor"
              fill-opacity=".1"
            />
            <path d="M66 67v139m18-133v139m32-139v139m18-145v139" stroke="currentColor" stroke-width="1.5" />
          </svg>
        ),
      },
    ],
  },
  {
    id: "rhythm",
    index: "02",
    title: "Rhythm",
    layout: "grid",
    items: [
      {
        id: "wave",
        title: "Intervals",
        category: "04",
        preview: () => (
          <svg viewBox="0 0 260 160" fill="none">
            <path
              d="M24 130V86m35 44V45m35 85V18m35 112V18m35 112V45m35 85V86m35 44v-20"
              stroke="currentColor"
              stroke-width="14"
              stroke-linecap="round"
            />
          </svg>
        ),
      },
      {
        id: "orbit",
        title: "Oscillation",
        category: "05",
        preview: () => (
          <svg viewBox="0 0 260 160" fill="none">
            <circle cx="130" cy="80" r="48" stroke="currentColor" stroke-width="1.5" />
            <ellipse
              cx="130"
              cy="80"
              rx="92"
              ry="25"
              transform="rotate(-25 130 80)"
              stroke="currentColor"
              stroke-width="1.5"
            />
            <ellipse
              cx="130"
              cy="80"
              rx="92"
              ry="25"
              transform="rotate(25 130 80)"
              stroke="currentColor"
              stroke-width="1.5"
            />
            <circle cx="130" cy="80" r="18" fill="currentColor" />
            <circle cx="198" cy="50" r="6" fill="currentColor" />
          </svg>
        ),
      },
      {
        id: "stack",
        title: "Recurrence",
        category: "06",
        span: 2,
        ratio: "wide",
        preview: () => (
          <svg viewBox="0 0 360 154" fill="none">
            <path
              d="M30 108h300M54 89h252M78 70h204M102 51h156M126 32h108"
              stroke="currentColor"
              stroke-width="12"
              stroke-linecap="round"
            />
            <circle cx="180" cy="77" r="67" stroke="currentColor" stroke-width="1.5" stroke-dasharray="4 8" />
          </svg>
        ),
      },
    ],
  },
]
export function Example() {
  return (
    <div style={{ width: "min(100%, 44rem)" }}>
      <ScrollReveal label="Studies in motion" chapters={chapters} defaultEffect="tilt" />
    </div>
  )
}
