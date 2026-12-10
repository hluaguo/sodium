// Tessel shelf joinery in centimetres. +Y is up, +Z is the front of the cabinet.
type Point = [number, number, number]
type Surface = "finish" | "steel" | "rubber"
type DoorHinge = { bay: number; pivot: Point }
type Board = {
  origin: Point
  size: Point
  surface: Surface
  grain: "length" | "height"
  hinge?: DoorHinge
}
export type ShelfOptions = { width: number; finish: string; base: string; doors: boolean; back: boolean }

export function shelfBoards({ width, base, doors, back }: ShelfOptions): Board[] {
  const boards: Board[] = []
  const add = (
    origin: Point,
    size: Point,
    surface: Surface = "finish",
    grain: Board["grain"] = "length",
    hinge?: DoorHinge,
  ) => boards.push({ origin, size, surface, grain, hinge })
  const left = -width / 2
  const lift = base === "wall" ? 25 : base === "legs" ? 14 : 6
  const depth = 35
  const height = 64
  const ply = 1.9
  const reveal = 0.15
  const doorThickness = 1.6
  const bays = width / 40
  const opening = (width - (bays + 1) * ply) / bays

  if (base === "legs") {
    for (const z of [3, 29]) {
      for (const x of [left + 4, -left - 6]) {
        add([x, 0, z], [2, 0.8, 2], "rubber")
        add([x, 0.8, z], [2, lift - 0.8, 2], "steel")
      }
      add([left + 4, lift - 2, z], [width - 8, 2, 2], "steel")
    }
  } else if (base === "plinth") {
    add([left + 2, 0, 2], [width - 4, lift, depth - 5])
  } else {
    add([left + 4, lift + height - 7, -2], [width - 8, 4, 2], "steel")
  }
  add([left, lift, 0], [width, ply, depth])
  if (back) add([left + 0.4, lift + ply, 0], [width - 0.8, height - 2 * ply, 0.6], "finish", "height")
  // Assemble back to front, left to right for the three-quarter product view.
  for (let bay = 0; bay <= bays; bay++) {
    const x = left + bay * (opening + ply)
    add([x, lift + ply, 0], [ply, height - 2 * ply, depth], "finish", "height")
    if (bay === bays) break
    add([x + ply, lift + height / 2, 0.65], [opening, ply, depth - 0.65])
    if (doors) {
      const jambX = x + ply
      const sill = lift + ply
      const openingHeight = height / 2 - ply
      const doorX = jambX + reveal
      const doorY = sill + reveal
      const leaf = opening - 2 * reveal
      const stopDepth = depth - doorThickness - 1
      // Rebated stops sit directly behind the closed edges. The narrow running
      // clearance reads as a join even on a cabinet with an open back.
      add([jambX, sill, stopDepth], [opening, 0.85, 1])
      add([jambX, sill + 0.85, stopDepth], [0.85, openingHeight - 1.7, 1], "finish", "height")
      add([jambX + opening - 0.85, sill + 0.85, stopDepth], [0.85, openingHeight - 1.7, 1], "finish", "height")
      add([jambX, sill + openingHeight - 0.85, stopDepth], [opening, 0.85, 1])
      const hinge: DoorHinge = { bay, pivot: [doorX + leaf, doorY, depth] }
      for (const offset of [3.5, openingHeight - 6]) {
        add([doorX + leaf - 0.3, sill + offset, depth - 1.6], [0.3 + reveal, 2.5, 1.6], "steel")
      }
      add(
        [doorX, doorY, depth - doorThickness],
        [leaf, openingHeight - 2 * reveal, doorThickness],
        "finish",
        "height",
        hinge,
      )
      add([doorX + 2, lift + height / 2 - 11, depth], [0.75, 6.5, 1.2], "steel", "height", hinge)
    }
  }
  add([left, lift + height - ply, 0], [width, ply, depth])
  return boards
}

const finishes: Record<string, [number, number, number]> = {
  chalk: [222, 219, 208],
  oak: [193, 152, 103],
  walnut: [128, 85, 60],
  graphite: [69, 70, 71],
  steel: [59, 60, 61],
  rubber: [38, 38, 37],
}
const veneers = new Map<string, HTMLCanvasElement>()

/** A peeled veneer sheet. Growth rings cross an undulating cut, with fine longitudinal pores. */
export function shelfTexture(finish: string) {
  const cached = veneers.get(finish)
  if (cached) return cached
  const sheet = document.createElement("canvas")
  sheet.width = 768
  sheet.height = 256
  const ctx = sheet.getContext("2d")!
  const pixels = ctx.createImageData(sheet.width, sheet.height)
  const rgb = finishes[finish] ?? finishes.oak!
  const wood = finish === "oak" || finish === "walnut"
  let seed = 13271
  for (let y = 0; y < sheet.height; y++) {
    for (let x = 0; x < sheet.width; x++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      const noise = seed / 4294967296
      let light = (noise - 0.5) * 0.018
      if (wood) {
        const bend = y + 3.1 * Math.sin(x / 115 + y / 62) + 1.8 * Math.sin(x / 71 - y / 18)
        const ring = Math.hypot((x - 355) / 7, bend + 15 * Math.sin(x / 230) - 75)
        const band = Math.sin(ring * 0.63 + Math.sin(ring * 0.19))
        const pore = Math.sin(bend * 1.73 + 0.7 * Math.sin(x / 33))
        light += 0.055 * band - 0.09 * Math.max(0, (band - 0.72) / 0.28) + 0.029 * pore + 0.04 * Math.sin(bend / 19)
      }
      const i = (y * sheet.width + x) * 4
      for (let c = 0; c < 3; c++) pixels.data[i + c] = rgb[c]! * (1 + light)
      pixels.data[i + 3] = 255
    }
  }
  ctx.putImageData(pixels, 0, 0)
  veneers.set(finish, sheet)
  return sheet
}

export function drawShelf(root: HTMLDivElement, options: ShelfOptions) {
  const canvas = root.querySelector("canvas")!
  const ctx = canvas.getContext("2d")
  if (!ctx) return
  const { width, finish, base } = options
  const rgb = finishes[finish] ?? finishes.oak!
  root.style.setProperty("--door-edge", `rgb(${rgb.map((c) => Math.round(c * 0.71)).join(" ")})`)
  const scale = 760 / (0.93 * width + 34)
  // Keep different widths comparable while framing the narrowest model generously.
  const zoom = Math.min(5.4, scale)
  const project = (x: number, y: number, z: number) => ({
    x: 420 + zoom * (0.93 * x - 0.37 * (z - 17.5)),
    y: 300 + zoom * (0.115 * x - 0.951 * (y - (base === "wall" ? 46 : 40)) + 0.286 * (z - 17.5)),
  })
  ctx.resetTransform()
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  const shadow = (x: number, z: number, rx: number, rz: number, opacity: number) => {
    const p = project(x, 0, z)
    ctx.save()
    ctx.transform(zoom * 0.93 * rx, zoom * 0.115 * rx, -zoom * 0.37 * rz, zoom * 0.286 * rz, p.x, p.y)
    const fade = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
    fade.addColorStop(0, `rgba(28,22,19,${opacity})`)
    fade.addColorStop(0.58, `rgba(28,22,19,${opacity * 0.55})`)
    fade.addColorStop(1, "rgba(28,22,19,0)")
    ctx.fillStyle = fade
    ctx.fillRect(-1, -1, 2, 2)
    ctx.restore()
  }
  shadow(2, 14, width * 0.72, 40, base === "wall" ? 0.13 : 0.26)
  if (base === "legs") {
    for (const x of [-width / 2 + 5, width / 2 - 5]) for (const z of [4, 30]) shadow(x, z, 6, 5, 0.32)
  }
  if (base === "plinth") shadow(0, 17, width * 0.59, 28, 0.32)

  const boards = shelfBoards(options)
  const top = boards.at(-1)
  for (const [index, board] of boards.entries()) {
    const [x, y, z] = board.origin
    const [w, h, d] = board.size
    if (board.hinge) {
      if (board.surface === "steel") continue
      const button = root.querySelector<HTMLElement>(`[data-tessel-door="${board.hinge.bay}"]`)
      const face = button?.querySelector("canvas")
      if (!button || !face) continue
      const start = project(x, y + h, z + d)
      button.style.left = `${(100 * start.x) / canvas.width}%`
      button.style.top = `${(100 * start.y) / canvas.height}%`
      button.style.width = `${(100 * zoom * w) / canvas.width}%`
      button.style.height = `${(100 * zoom * h) / canvas.height}%`
      button.style.setProperty("--door-thickness", `${(100 * d * zoom) / canvas.width}cqw`)
      // Paint in the door's own plane. Its DOM hinge supplies the camera projection and swing.
      face.width = Math.ceil(w * zoom)
      face.height = Math.ceil(h * zoom)
      const paint = face.getContext("2d")
      if (paint) {
        paint.scale(face.width / w, face.height / h)
        paint.save()
        paint.transform(0, 1, 1, 0, 0, 0)
        paint.drawImage(shelfTexture(finish), (index * 61) % 500, (index * 19) % 70, h * 4.5, w * 4.5, 0, 0, h, w)
        paint.restore()
        paint.fillStyle = "rgba(35,25,16,0.09)"
        paint.fillRect(0, 0, w, h)
        paint.fillStyle = "rgba(255,248,225,0.23)"
        paint.fillRect(0, 0, w, 0.16)
        paint.fillStyle = "#383633"
        paint.fillRect(2, 4.25, 0.75, 6.5)
        paint.fillStyle = "#96928a"
        paint.fillRect(2, 4.25, 0.18, 6.5)
      }
      continue
    }
    const texture = shelfTexture(board.surface === "finish" ? finish : board.surface)
    // Map the veneer into the plane of each visible face. Recesses darken toward the back.
    const face = (
      origin: Point,
      u: Point,
      v: Point,
      length: number,
      breadth: number,
      shade: number,
      recess: number,
    ) => {
      const a = project(...origin)
      const b = project(origin[0] + u[0], origin[1] + u[1], origin[2] + u[2])
      const c = project(origin[0] + v[0], origin[1] + v[1], origin[2] + v[2])
      ctx.save()
      ctx.transform((b.x - a.x) / length, (b.y - a.y) / length, (c.x - a.x) / breadth, (c.y - a.y) / breadth, a.x, a.y)
      const grainVertical = board.grain === "height" && v[1] !== 0
      const tw = Math.min(740, (grainVertical ? breadth : length) * 4.5)
      const th = Math.min(250, (grainVertical ? length : breadth) * 4.5)
      ctx.save()
      if (grainVertical) ctx.transform(0, 1, 1, 0, 0, 0)
      ctx.drawImage(
        texture,
        (index * 67) % (769 - tw),
        (index * 29) % (257 - th),
        tw,
        th,
        0,
        0,
        grainVertical ? breadth : length,
        grainVertical ? length : breadth,
      )
      ctx.restore()
      const lighting = u[2] ? ctx.createLinearGradient(0, 0, length, 0) : ctx.createLinearGradient(0, 0, 0, breadth)
      lighting.addColorStop(0, `rgba(26,20,16,${shade + recess})`)
      lighting.addColorStop(1, `rgba(26,20,16,${shade})`)
      ctx.fillStyle = lighting
      ctx.fillRect(0, 0, length, breadth)
      // The narrow catchlight follows the exposed, eased edge of the board.
      ctx.fillStyle = "rgba(255,249,232,0.19)"
      ctx.fillRect(0, 0, length, Math.min(0.13, breadth))
      ctx.restore()
    }
    const innerSide = board.surface === "finish" && w < 3 && x + w < width / 2 - 0.1
    const innerShelf = board.surface === "finish" && d > 30 && w > 3 && board !== top
    face([x + w, y + h, z], [0, 0, d], [0, -h, 0], d, h, 0.23, innerSide ? 0.35 : 0.06)
    face([x, y + h, z], [w, 0, 0], [0, 0, d], w, d, 0.015, innerShelf ? 0.36 : 0.04)
    face([x, y + h, z + d], [w, 0, 0], [0, -h, 0], w, h, 0.1, options.back && z < 1 && d < 1 ? 0.27 : 0.025)
  }
}
