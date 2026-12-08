import { TactileCarousel, type TactileCarouselItem } from "@/components/ui/tactile-carousel"

const items: TactileCarouselItem[] = [
  {
    id: "arc",
    title: "Arc",
    description: "Measured curves",
    artwork: () => (
      <svg viewBox="0 0 160 160" fill="none">
        <path
          d="M28 132V76a52 52 0 0 1 104 0v56M48 132V76a32 32 0 0 1 64 0v56M24 132h112"
          stroke="currentColor"
          stroke-width="1.5"
        />
      </svg>
    ),
  },
  {
    id: "orbit",
    title: "Orbit",
    description: "Intersecting paths",
    artwork: () => (
      <svg viewBox="0 0 160 160" fill="none">
        <circle cx="80" cy="80" r="54" stroke="currentColor" stroke-width="1.5" />
        <ellipse
          cx="80"
          cy="80"
          rx="70"
          ry="23"
          transform="rotate(-35 80 80)"
          stroke="currentColor"
          stroke-width="1.5"
        />
        <circle cx="80" cy="80" r="16" fill="currentColor" />
      </svg>
    ),
  },
  {
    id: "fold",
    title: "Fold",
    description: "A plane in tension",
    artwork: () => (
      <svg viewBox="0 0 160 160" fill="none">
        <path
          d="M24 52 80 20l56 32v64l-56 28-56-28Z M24 52l56 34 56-34M80 86v58M80 20v66"
          stroke="currentColor"
          stroke-width="1.5"
        />
        <path d="M80 86l56-34v64l-56 28Z" fill="currentColor" fill-opacity=".32" />
      </svg>
    ),
  },
  {
    id: "axis",
    title: "Axis",
    description: "Balance around a point",
    artwork: () => (
      <svg viewBox="0 0 160 160" fill="none">
        <path d="M24 80h112M80 24v112M40 40l80 80M120 40l-80 80" stroke="currentColor" stroke-width="1.5" />
        <rect
          x="54"
          y="54"
          width="52"
          height="52"
          transform="rotate(45 80 80)"
          stroke="currentColor"
          stroke-width="1.5"
        />
      </svg>
    ),
  },
  {
    id: "step",
    title: "Step",
    description: "Rhythm in increments",
    artwork: () => (
      <svg viewBox="0 0 160 160" fill="none">
        <path d="M24 132h28v-28h28V76h28V48h28M24 144h112V16" stroke="currentColor" stroke-width="1.5" />
        <path d="M52 132h84V48h-28v28H80v28H52Z" fill="currentColor" fill-opacity=".24" />
      </svg>
    ),
  },
]

export function Example() {
  return <TactileCarousel items={items} />
}
