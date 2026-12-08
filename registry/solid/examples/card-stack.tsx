import { CardStack, type CardStackItem } from "@/components/ui/card-stack"

const items: CardStackItem[] = [
  {
    id: "channel",
    reference: "C 80 × 40",
    title: "Steel channel",
    description: "Cold-formed steel with parallel flanges.",
    artwork: () => (
      <svg viewBox="0 0 220 120" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round">
        <path d="m45 56 76-36 53 12-76 36Z" fill="currentColor" fill-opacity=".08" />
        <path d="m50 63 48 11V68L45 56v40l53 12v-6L50 91Z" />
        <path d="m98 74 76-36v-6m-76 76 76-36v-6l-53-12m-71 37 71-33V54" />
        <path d="m98 102 76-36" />
      </svg>
    ),
  },
  {
    id: "angle",
    reference: "L 50 × 50",
    title: "Equal angle",
    description: "Two equal legs meet at a square heel.",
    artwork: () => (
      <svg viewBox="0 0 220 120" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round">
        <path d="m48 53 74-35 6 1-74 35Z" fill="currentColor" fill-opacity=".12" />
        <path d="m48 53 6 1v36l40 9v6L48 95Z" />
        <path d="m54 90 74-35 40 9-74 35Z" fill="currentColor" fill-opacity=".08" />
        <path d="M128 19v36m40 9v6l-74 35" />
      </svg>
    ),
  },
  {
    id: "tube",
    reference: "RHS 60 × 40",
    title: "Rectangular tube",
    description: "A hollow steel section with a uniform wall.",
    artwork: () => (
      <svg viewBox="0 0 220 120" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round">
        <path d="m44 55 74-35 58 13-74 35Z" fill="currentColor" fill-opacity=".08" />
        <path d="m102 68 74-35v38l-74 35Z" fill="currentColor" fill-opacity=".16" />
        <path d="m44 55 58 13v38L44 93Zm6 8v25l46 10V73Z" />
        <path d="m50 88 39-17" />
      </svg>
    ),
  },
  {
    id: "tee",
    reference: "T 60 × 60",
    title: "Tee section",
    description: "A central web supports the flat flange.",
    artwork: () => (
      <svg viewBox="0 0 220 120" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round">
        <path d="m43 54 76-36 57 13-76 36Z" fill="currentColor" fill-opacity=".08" />
        <path d="m43 54 57 13v6l-25-6v38l-7-2V65l-25-5Z" />
        <path d="m100 73 76-36v-6m-101 74 76-36V49" />
      </svg>
    ),
  },
]

export function Example() {
  return <CardStack label="Section studies" items={items} />
}
