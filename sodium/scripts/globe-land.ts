import { readFileSync, writeFileSync } from "node:fs"
type Ring = [number, number][]
if (!process.argv[2]) throw new Error("Pass the path to Natural Earth's ne_110m_land.geojson. See docs/components.md.")
const land: { features: { geometry: { type: string; coordinates: Ring[] } }[] } = JSON.parse(
  readFileSync(process.argv[2], "utf8"),
)
const rings = land.features.flatMap(({ geometry }) => {
  if (geometry.type !== "Polygon") throw new Error("Expected the 1:110m polygon dataset.")
  return geometry.coordinates
})

const rows = Array.from({ length: 180 }, (_, i) => {
  const lat = i - 89.5
  const width = Math.round(360 * Math.cos((lat * Math.PI) / 180))
  const edges: number[] = []
  for (const ring of rings) {
    for (let p = 1; p < ring.length; p++) {
      const [x, y] = ring[p - 1],
        [x2, y2] = ring[p]
      if (y > lat !== y2 > lat) edges.push(x + ((x2 - x) * (lat - y)) / (y2 - y))
    }
  }
  if (edges.length % 2) throw new Error("Open ring at latitude " + lat)
  edges.sort((a, b) => a - b)
  const spans: number[] = []
  for (const lng of edges) {
    const boundary = Math.round(((lng + 180) * width) / 360)
    if (spans.at(-1) === boundary) spans.pop()
    else spans.push(boundary)
  }
  return spans
})
writeFileSync(
  new URL("../registry/shared/lib/sodium-globe-land.ts", import.meta.url),
  "export const landRows: number[][] = [\n" + rows.map((row) => "  [" + row.join(", ") + "],").join("\n") + "\n]\n",
)
