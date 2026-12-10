import { FolioTurn } from "@/components/ui/folio-turn"

const print = (body: string, fill: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 320"><rect width="240" height="320" fill="${fill}"/>${body}</svg>`)}`
const cover = print(
  `<text x="24" y="42" fill="#eee" font-family="sans-serif" font-size="15" letter-spacing="1.8">FORM STUDIES</text>
  <text x="24" y="286" fill="#eee" font-family="sans-serif" font-size="15" letter-spacing="1.8">VOL / 04</text>
  <g fill="none" stroke="#dadada" stroke-width="1.5">
    ${Array.from({ length: 12 }, (_, i) => `<rect x="${40 + i * 3}" y="${88 + i * 6}" width="${160 - i * 6}" height="${144 - i * 12}" rx="${12 + i * 4}" transform="rotate(${i * 4} 120 160)"/>`).join("")}
  </g>`,
  "#191919",
)
const inside = print(
  `<g fill="none" stroke="#ddd" stroke-width="1.5">
    ${Array.from({ length: 12 }, (_, i) => `<ellipse cx="120" cy="160" rx="${20 + 6 * i}" ry="${42 + 5 * i}" transform="rotate(${i * 9} 120 160)"/>`).join("")}
  </g><text x="24" y="286" fill="#ddd" font-family="sans-serif" font-size="12">04 / OBLIQUE</text>`,
  "#262626",
)
const page = print(
  `<text x="24" y="42" fill="#1a1a1a" font-family="sans-serif" font-size="14" letter-spacing="1.8">SECTION A</text>
  <g stroke="#222" stroke-width="1.5" fill="none">
    ${Array.from({ length: 12 }, (_, i) => `<path d="M32 ${100 + i * 12} 120 ${54 + i * 12} 208 ${100 + i * 12} 120 ${146 + i * 12}Z"/>`).join("")}
  </g><text x="24" y="286" fill="#1a1a1a" font-family="sans-serif" font-size="12">AXONOMETRIC / 01</text>`,
  "#e5e5e5",
)

export function Example() {
  return (
    <div style={{ width: "min(100%, 36rem)" }}>
      <FolioTurn
        label="Form studies"
        cover={{ src: cover, alt: "Volume 04 — Cover" }}
        inside={{ src: inside, alt: "Oblique form study" }}
        page={{ src: page, alt: "Section A — Axonometric" }}
      />
    </div>
  )
}
