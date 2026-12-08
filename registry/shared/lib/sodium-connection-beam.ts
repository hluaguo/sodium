export type ConnectionNode = { id: string; label: string }
export type ConnectionDirection = "forward" | "reverse"
type Point = { x: number; y: number }
type Side = "source" | "target"

export type ConnectionRoute = {
  node: ConnectionNode
  side: Side
  from: Point
  to: Point
  d: string
}

export type ConnectionBeamProps = {
  sources: readonly ConnectionNode[]
  hub: ConnectionNode
  targets: readonly ConnectionNode[]
  label?: string
}

const width = 192
const height = 192
export const BEAM_VIEWBOX = `0 0 ${width} ${height}`

/** Evenly spaced x controls give the curve linear horizontal travel. */
export function connectionPath(from: Point, to: Point) {
  const third = (to.x - from.x) / 3
  return `M ${from.x} ${from.y} C ${from.x + third} ${from.y}, ${to.x - third} ${to.y}, ${to.x} ${to.y}`
}

export function layoutConnectionDiagram(
  sources: readonly ConnectionNode[],
  hub: ConnectionNode,
  targets: readonly ConnectionNode[],
) {
  const center = { x: width / 2, y: height / 2 }
  function column(side: Side, nodes: readonly ConnectionNode[]) {
    const routes = nodes.map((node, index): ConnectionRoute => {
      const port = {
        x: side === "source" ? 0 : width,
        y: (height * (index + 0.5)) / nodes.length,
      }
      const from = side === "source" ? port : center
      const to = side === "source" ? center : port
      return { node, side, from, to, d: connectionPath(from, to) }
    })
    return { side, routes }
  }

  const columns = [column("source", sources), column("target", targets)]
  return {
    hub: { ...hub, ...center },
    columns,
    routes: columns.flatMap((column) => column.routes),
    rows: Math.max(1, sources.length, targets.length),
  }
}
