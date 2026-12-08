import { ScrollScene, scrollSceneArtwork, type ScrollSceneStep } from "@/components/ui/scroll-scene"

const steps: ScrollSceneStep[] = [
  {
    id: "layers",
    title: "Layered structure",
    body: "A stack of planes gives an interface separation without adding another border.",
    meta: [
      { label: "Planes", value: "04" },
      { label: "Depth", value: "24px" },
    ],
    artwork: scrollSceneArtwork.stack({ sheets: 4 }),
  },
  {
    id: "orbit",
    title: "Orbital balance",
    body: "Concentric paths hold a single point in focus as the surrounding elements travel.",
    meta: [
      { label: "Rings", value: "04" },
      { label: "Axis", value: "Center" },
    ],
    artwork: scrollSceneArtwork.orbit({ rings: 4 }),
  },
  {
    id: "lattice",
    title: "Measured rhythm",
    body: "A repeated module gives a composition rhythm, with space between every element.",
    meta: [
      { label: "Grid", value: "4 × 6" },
      { label: "Unit", value: "4px" },
    ],
    artwork: scrollSceneArtwork.lattice({ rows: 4, columns: 6, seed: 17 }),
  },
  {
    id: "aperture",
    title: "Focused aperture",
    body: "Successive frames uncover the focal point without obscuring the surrounding context.",
    meta: [
      { label: "Frames", value: "05" },
      { label: "Focus", value: "01" },
    ],
    artwork: scrollSceneArtwork.aperture({ frames: 5 }),
  },
]
export function Example() {
  return (
    <div style={{ width: "min(100%, 46rem)" }}>
      <ScrollScene label="Principles of spatial composition" steps={steps} />
    </div>
  )
}
