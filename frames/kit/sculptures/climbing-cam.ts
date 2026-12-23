import { ground, set } from "../shared/studio.ts"
import { TAU, type Motion } from "../shared/frame.ts"
import { T, label, product } from "../shared/product.ts"
import { fonts } from "../shared/fonts.ts"
import { slide, type Pen } from "../shared/layout.ts"

const { cos, sin, exp, PI } = Math
const hash = (n: number) => (((sin(n * 54.23 + 6.4) * 8591.2) % 1) + 1) % 1
function pose(t: number) {
  const squeeze = slide(t, 0.06, 0.261)
  const rise = slide(t, 0.259, 0.53)
  const left = slide(t, 0.509, 0.624),
    right = slide(t, 0.554, 0.689)
  const tug = slide(t, 0.701, 0.792)
  return {
    squeeze,
    rise,
    left,
    right,
    tug,
    y: 0.14 + 0.22 * squeeze + 0.37 * rise - 0.43 * tug,
    x: -0.109 * (left - right),
  }
}
function alloy(col: string, rough = 0.29, metalness = 0.82) {
  return new T.MeshStandardMaterial({ color: col, metalness, roughness: rough })
}
function add(parent: T.Object3D, g: T.BufferGeometry, m: T.Material, x = 0, y = 0, z = 0) {
  const obj = new T.Mesh(g, m)
  obj.position.set(x, y, z)
  parent.add(obj)
  return obj
}
function plate(w: number, h: number, d: number, r: number) {
  return new T.RoundedBoxGeometry(w, h, d, 3, r)
}
function cap(r: number, h: number, n = 64) {
  return new T.CylinderGeometry(r, r, h, n).rotateX(PI / 2)
}
function lobe() {
  const outline = new T.Shape()
  outline.moveTo(-0.13, 0.42)
  for (let j = 0; j <= 144; j++) {
    const a = 1.12 - (1.83 * j) / 144
    const r = 3.054 * exp(-0.254 * a) - (j % 4 === 2 ? 0.083 : 0)
    outline.lineTo(r * cos(a), r * sin(a))
  }
  outline.lineTo(0.05, -0.46)
  outline.quadraticCurveTo(-0.87, -0.12, -0.13, 0.42)
  for (let i = 0; i < 4; i++) {
    const a = 0.834 - 0.418 * i
    const r = 1.57 + 0.244 * i
    const hole = new T.Path()
    hole.absellipse(r * cos(a), r * sin(a), 0.49 + i * 0.125, 0.189 + 0.049 * i, 0, TAU, false, a)
    outline.holes.push(hole)
  }
  return new T.ExtrudeGeometry(outline, {
    depth: 0.25,
    bevelThickness: 0.029,
    bevelSize: 0.026,
    bevelSegments: 3,
    curveSegments: 18,
  })
}
function etch(c: Pen, s: string, w: number, h: number, color: string) {
  c.font = "900 " + h * 0.78 + "px " + fonts.display
  c.letterSpacing = h * 0.025 + "px"
  const k = Math.min(1, (w * 0.92) / c.measureText(s).width)
  c.textAlign = "center"
  c.textBaseline = "middle"
  c.translate(w / 2, h * 0.53)
  c.scale(k, k)
  c.fillStyle = color
  c.fillText(s, 0, 0)
}
const model = product(({ object, camera, key, fill, rim, scene }) => {
  camera.near = 60
  camera.far = 110
  camera.fov = 6
  key.position.set(6, 9, 4)
  key.color.set("#fff3cd")
  key.intensity = 4
  fill.color.set("#d2e7ff")
  fill.groundColor.set("#a2431a")
  fill.intensity = 1.02
  rim.color.set("#ff9751")
  rim.position.set(-6, 3, -1)
  rim.intensity = 4.2
  scene.environmentIntensity = 0.72
  const metal = alloy("#c6cacc"),
    dark = alloy("#293037"),
    teal = alloy("#10c7b6", 0.32, 0.61),
    black = alloy("#0a141c", 0.5, 0.2)
  const shell = lobe()
  const sheen = label(1024, 1024, (c, w, h) => {
    const g = c.createConicGradient(-1.73, 0, 512)
    ;["#779196", "#263f43", "#b6d9d2", "#26414c", "#fbfffd", "#467675", "#eafff9", "#455c62", "#779196"].forEach(
      (col, i) => g.addColorStop(i / 8, col),
    )
    c.fillStyle = g
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 1340; i++) {
      c.strokeStyle = i % 2 ? "#061b2328" : "#ffffff27"
      c.beginPath()
      c.arc(0, 512, hash(i) * 1000, -PI / 2, PI / 2)
      c.stroke()
    }
  })
  const pos = shell.getAttribute("position")
  const uv = shell.getAttribute("uv")
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / 4, 0.5 + pos.getY(i) / 6)
  teal.map = sheen
  teal.metalness = 0.35
  teal.roughness = 0.27

  const wing = [-1, 1].map((s) => {
    const g = new T.Group()
    g.position.x = s * 0.77
    g.scale.x = s
    object.add(g)
    add(g, shell, teal, 0, 0, -0.08)
    add(g, shell, dark, 0, 0, -0.68)
    const socket = add(g, cap(0.19, 0.13), dark, 1.03, -0.53, 0.175)
    socket.rotation.y = 0.08
    for (let i = 0; i < 4; i++) {
      const a = 0.835 - i * 0.418
      const r = 1.57 + 0.244 * i
      const edge = new T.TorusGeometry(1, 0.032, 6, 48)
      edge.scale(0.525 + i * 0.125, 0.221 + 0.049 * i, 0.57)
      add(g, edge, metal, r * cos(a), r * sin(a), 0.197).rotation.z = a
    }
    add(g, cap(0.138, 0.96), metal, 1.03, -0.53, -0.2)
    add(g, cap(0.075, 0.055), black, 1.03, -0.53, 0.292)
    const wire = add(object, new T.CylinderGeometry(0.027, 0.027, 1, 10), metal)
    return { g, wire, s }
  })
  add(object, plate(0.35, 7, 0.35, 0.165), metal, 0, -3.49, -0.35)
  for (let i = 0; i < 36; i++) add(object, cap(0.218, 0.072).rotateX(PI / 2), dark, 0, -0.9 - 0.093 * i, -0.35)
  add(object, plate(2.52, 1.05, 0.42, 0.2), dark, 0, 0, 0.315)
  for (const s of [-1, 1]) {
    for (const [r, d, z, m] of [
      [0.49, 0.22, 0.51, dark],
      [0.423, 0.18, 0.633, metal],
      [0.343, 0.12, 0.702, black],
      [0.297, 0.12, 0.74, metal],
      [0.15, 0.03, 0.821, dark],
    ] as const) {
      add(object, cap(r, d, r === 0.15 ? 6 : 64), m, s * 0.77, 0, z)
    }
    add(object, new T.TorusGeometry(0.36, 0.024, 8, 64), teal, s * 0.77, 0, 0.767)
  }
  add(object, plate(0.67, 0.74, 0.18, 0.085), black, 0, 0, 0.558)
  const trigger = new T.Group()
  object.add(trigger)
  add(trigger, plate(3.35, 0.78, 0.52, 0.19), black, 0, 0, 0.04)
  add(trigger, plate(2.66, 0.662, 0.105, 0.05), dark, 0, 0, 0.303)
  for (const s of [-1, 1])
    for (let i = 0; i < 5; i++) add(trigger, plate(0.046, 0.61, 0.5, 0.023), teal, s * (1.34 + i * 0.056), 0, 0.083)
  const lettering = new T.MeshBasicMaterial({ transparent: true })
  const number = new T.MeshBasicMaterial({ transparent: true })
  add(trigger, new T.PlaneGeometry(2.54, 0.62), lettering, 0, 0, 0.379)
  add(object, new T.PlaneGeometry(0.618, 0.39), number, 0, 0, 0.684)
  let prev = ""
  return (t, p) => {
    const { squeeze, rise, left, right, tug, x, y } = pose(t)
    const code = JSON.stringify([p.title, p.subtitle, p.paper, p.accent, p.ink])
    if (code !== prev) {
      teal.color.set(p.accent)
      black.color.set(p.ink)
      number.map?.dispose()
      lettering.map?.dispose()
      lettering.map = label(760, 186, (c, w, h) => etch(c, p.title, w, h, p.paper))
      number.map = label(310, 195, (c, w, h) => etch(c, p.subtitle, w, h, p.paper))
      number.needsUpdate = lettering.needsUpdate = true
      prev = code
    }
    camera.position.set(0, 14, 85.5)
    camera.lookAt(0, 0, 0)
    object.position.set(x, y, 0)
    object.rotation.z = 0.143 * (squeeze - rise)
    trigger.position.y = -2.55 - 1.12 * squeeze + (1.22 * (left + right)) / 2 - 0.43 * tug
    trigger.rotation.z = 0.072 * (1 - tug)
    for (const { g, s, wire } of wing) {
      const a = -0.36 - 0.616 * squeeze + (s < 0 ? left : right) * 0.993 + 0.074 * tug
      g.rotation.z = s * a
      const u = s * (0.77 + 1.03 * cos(a) + 0.53 * sin(a))
      const v = 1.03 * sin(a) - 0.53 * cos(a)
      const dx = u - s * 1.24,
        dy = v - trigger.position.y
      wire.position.set(u - dx / 2, v - dy / 2, 0.229)
      wire.scale.y = Math.hypot(dx, dy)
      wire.rotation.z = -Math.atan2(dx, dy)
    }
  }
})
const motion: Motion = {
  id: "climbing-cam",
  name: "Climbing Cam",
  layer: "Sculptures",
  duration: 5.72,
  poster: 0.865,
  model,
  tags: ["mechanism", "hardware", "climbing", "spring", "outdoors", "machined"],
  description:
    "Retract two machined cams, slip them into a sandstone crack and watch the teeth bite as the stem comes under load.",
  defaults: { title: "VERTEX", subtitle: "0.75", ink: "#11202a", paper: "#fff4da", accent: "#00c4ae" },
  samples: [
    [0.021, "Inspect the teeth"],
    [0.247, "Draw the trigger"],
    [0.465, "Slide into place"],
    [0.623, "Bite left"],
    [0.702, "Seat the other cam"],
    [0.91, "Load the stem"],
  ],
  cues: [
    { at: 0.062, sound: "gear", length: 1.05, pitch: -7 },
    { at: 0.265, sound: "sweep", length: 1.2, gain: 0.26 },
    { at: 0.624, sound: "latch", pan: -0.5 },
    { at: 0.689, sound: "latch", pan: 0.5 },
    { at: 0.754, sound: "dust", gain: 0.37 },
    { at: 0.792, sound: "impact", pitch: -12 },
  ],
  draw(c, t, p) {
    ground(c, "#e6dccb")
    model.draw(c, t, p, { at: 0.91, zoom: 0.5, x: 800, y: 430 })
    set(c, p.title, 1512, 838, 22, p.ink, { font: "mono", weight: 500, align: "right" })
    set(c, "Size " + p.subtitle, 88, 838, 22, p.ink, { font: "mono", weight: 500 })
  },
}
export default motion
