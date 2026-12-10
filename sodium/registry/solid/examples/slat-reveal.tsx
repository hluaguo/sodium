import { SlatReveal } from "@/components/ui/slat-reveal"

const art = (body: string, background: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400"><rect width="640" height="400" fill="${background}"/>${body}</svg>`)}`
const orbit = art(
  Array.from(
    { length: 20 },
    (_, i) =>
      `<ellipse cx="320" cy="200" rx="${80 + i * 7}" ry="${24 + i * 3}" transform="rotate(${i * 9} 320 200)" stroke="#e9e9e9" stroke-width="1.5" fill="none"/>`,
  ).join(""),
  "#171717",
)
const wave = art(
  Array.from({ length: 19 }, (_, i) => {
    const y = 40 + i * 18
    return `<path d="M0 ${y} C140 ${y - 160} 250 ${y + 160} 320 ${y} S500 ${y - 160} 640 ${y}" fill="none" stroke="#171717" stroke-width="1.5"/>`
  }).join(""),
  "#e9e9e9",
)

export function Example() {
  return (
    <div style={{ width: "min(100%, 36rem)" }}>
      <SlatReveal
        label="Graphic studies"
        front={{ src: orbit, alt: "Orbital field" }}
        back={{ src: wave, alt: "Flow field" }}
        slats={8}
      />
    </div>
  )
}
