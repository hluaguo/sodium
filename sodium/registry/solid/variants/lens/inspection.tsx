import { createSignal } from "solid-js"
import { Lens } from "@/components/ui/lens"
const artwork =
  "data:image/svg+xml," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400"><defs><pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="#dedede" stroke-width="0.7"/></pattern><pattern id="pins" width="16" height="12" patternUnits="userSpaceOnUse"><path d="M2 2h12v6H2z" fill="#aaa"/></pattern></defs><rect width="640" height="400" fill="#f4f4f4"/><rect width="640" height="400" fill="url(#grid)"/><g stroke="#555" stroke-width="1.5" fill="none"><path d="M40 80h100l40 40h60M40 100h88l40 40h72M40 120h76l40 40h84M400 120h64l40-40h96M400 140h76l40-40h84M400 160h88l40-40h72M40 280h124l60-60h16M400 220h24l60 60h116M40 300h136l60-60h4M400 240h12l60 60h128"/><rect x="240" y="100" width="160" height="160" rx="8" fill="#e0e0e0"/><rect x="256" y="116" width="128" height="32" fill="url(#pins)"/><rect x="256" y="212" width="128" height="32" fill="url(#pins)"/><circle cx="320" cy="180" r="20"/><path d="M280 180h80M320 160v40"/></g><g font-family="monospace" font-size="11" fill="#555"><text x="24" y="32">SIGNAL BOARD / REV 04</text><text x="260" y="174">U-04</text><text x="260" y="196">2.4GHz</text><text x="24" y="376">A01 · B02 · C03 · D04</text><text x="500" y="376">SCALE 1:1</text></g></svg>',
  )

export function Example() {
  const [position, setPosition] = createSignal({ x: 0.5, y: 0.5 })
  const [zoom, setZoom] = createSignal(2)
  return (
    <div style={{ display: "grid", gap: "0.5rem", width: "min(100%, 28rem, calc(100vw - 5.5rem))" }}>
      <Lens
        src={artwork}
        alt="Signal board detail"
        keyboardOnly
        label="Keyboard inspection lens"
        position={position()}
        onPositionChange={setPosition}
        zoom={zoom()}
        onZoomChange={setZoom}
      />
      <output data-sd-lens-readout="">
        {Math.round(position().x * 100)}% / {Math.round(position().y * 100)}% · {zoom()}×
      </output>
    </div>
  )
}
