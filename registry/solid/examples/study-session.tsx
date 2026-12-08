import { StudySession, type StudyCard } from "@/components/ui/study-session"

const cards: StudyCard[] = [
  {
    id: "mitochondria",
    topic: "Cell biology",
    interval: 4,
    prompt: "Which organelle makes most of a cell's ATP?",
    answer: "The mitochondrion",
    detail: "Through oxidative phosphorylation on its inner membrane.",
  },
  {
    id: "ribosome",
    topic: "Cell biology",
    prompt: "Where are proteins assembled from amino acids?",
    answer: "At the ribosome",
    detail: "Free in the cytoplasm or bound to the rough endoplasmic reticulum.",
  },
  {
    id: "osmosis",
    topic: "Transport",
    interval: 2,
    prompt: "What is osmosis?",
    answer: "Water moving across a membrane toward the higher solute concentration",
    detail: "It's passive: no energy is spent.",
  },
  {
    id: "atp-synthase",
    topic: "Energy",
    prompt: "What drives ATP synthase?",
    answer: "A proton gradient across the membrane",
  },
  {
    id: "lysosome",
    topic: "Cell biology",
    interval: 9,
    prompt: "Which organelle breaks down worn-out cell parts?",
    answer: "The lysosome",
    detail: "Its enzymes work best at an acidic pH of about 4.5.",
  },
  {
    id: "active-transport",
    topic: "Transport",
    prompt: "What separates active transport from diffusion?",
    answer: "It moves substances against their gradient, using energy",
  },
]

export function Example() {
  return (
    <div style={{ width: "min(100%, 36rem)", "min-width": 0 }}>
      <StudySession label="Cell biology" cards={cards} />
    </div>
  )
}
