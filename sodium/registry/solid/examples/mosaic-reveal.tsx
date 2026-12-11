import { createSignal } from "solid-js"
import { MosaicReveal } from "@/components/ui/mosaic-reveal"
import { Toggle } from "@/components/ui/toggle"

const landscape = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400">
  <defs>
    <linearGradient id="sky" x2="0" y2="1"><stop stop-color="#b6b6b6"/><stop offset="1" stop-color="#f5f5f5"/></linearGradient>
    <linearGradient id="water" x2="0" y2="1"><stop stop-color="#aaa"/><stop offset="1" stop-color="#e4e4e4"/></linearGradient>
    <linearGradient id="face" x2="0" y2="1"><stop stop-color="#333"/><stop offset="1" stop-color="#828282"/></linearGradient>
  </defs>
  <rect width="640" height="400" fill="url(#sky)"/>
  <circle cx="474" cy="100" r="57" fill="#eee"/>
  <path d="M0 219 86 156 155 185 221 102 305 180 353 150 428 205 495 146 640 222V278H0Z" fill="#999"/>
  <path d="M0 244 112 186 173 210 279 134 357 221 408 184 521 235 587 186 640 223V284H0Z" fill="#727272"/>
  <path d="M0 247 44 218 118 241 240 161 291 198 270 209 318 244 415 250 499 203 573 236 640 226V283H0Z" fill="url(#face)"/>
  <rect y="260" width="640" height="140" fill="url(#water)"/>
  ${Array.from({ length: 24 }, (_, i) => {
    const y = 267 + i * 5.6
    const x = 145 + ((i * 71) % 41) - i * 3
    return `<path d="M${x} ${y}h${Math.min(475, 160 + i * 12)}" stroke="#eee" stroke-width="${i % 3 === 0 ? 1.2 : 0.6}" opacity=".62"/>`
  }).join("")}
  <path d="M0 279H122L160 303 97 322 224 351 275 400H0Z" fill="#242424"/>
  <path d="m0 327 50 8 92 22 74 43H0Z" fill="#171717"/>
  <path d="m640 307-105 13-80 33-48 47h233Z" fill="#464646"/>
  <path d="m640 346-83 8-83 46h166Z" fill="#292929"/>
</svg>`)}`

export function Example() {
  const [revealed, setRevealed] = createSignal(false)
  return (
    <div style={{ display: "grid", gap: "1rem", "justify-items": "center", width: "min(100%, 32rem)" }}>
      <MosaicReveal
        src={landscape}
        alt="A monochrome mountain lake under a pale moon"
        status={revealed() ? "ready" : "loading"}
      />
      <Toggle variant="outline" pressed={revealed()} onPressedChange={(next) => setRevealed(next)}>
        Reveal image
      </Toggle>
    </div>
  )
}
