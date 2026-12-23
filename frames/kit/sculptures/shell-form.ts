import { blend, ground, set } from "../shared/studio.ts"
import {  } from "../shared/fonts.ts"
import { clamp, mix, TAU, type Motion } from "../shared/frame.ts"
import { slide, surfaceRect as rect } from "../shared/layout.ts"
import { T, product, contact, label } from "../shared/product.ts"

const blades = 28
const stops = 42
const PI = Math.PI

/** Bend a veneered strip between two collars. The cross-section rotates
 * about its own long axis independently of the helix in the centerline. */
export function lamella(change: number, geo: T.BufferGeometry) {
  const pos = geo.getAttribute("position")
  for (let i = 0; i <= stops; i++) {
    const t = i / stops
    const swell = Math.sin(t * PI)
    const radius = 0.265 + Math.pow(swell, 0.71) * (0.501 + 0.705 * change + 0.1 * Math.sin(2 * t * PI)) + 0.046 * t
    const angle = -0.53 + (0.61 + 0.67 * change) * t + 0.19 * Math.sin(PI * t)
    const height = -0.65 + t * (2.12 - 0.416 * change)
    const twist = 0.22 + change * 0.5 + (0.374 + 0.06 * change) * Math.sin(PI * t)
    const span = 0.016 + 0.072 * Math.pow(swell, 0.56) + 0.018 * t
    for (let j = 0; j < 8; j++) {
      const x = [-1, 1, 1, 1, 1, -1, -1, -1][j] * span
      const y = [-1, -1, -1, 1, 1, 1, 1, -1][j] * 0.0175
      const d = radius + y * Math.cos(twist) + x * Math.sin(twist)
      const u = x * Math.cos(twist) - y * Math.sin(twist)
      pos.setXYZ(
        i * 8 + j,
        d * Math.cos(angle) - u * Math.sin(angle),
        height,
        d * Math.sin(angle) + u * Math.cos(angle),
      )
    }
  }
  pos.needsUpdate = true
  geo.computeVertexNormals()
  geo.computeBoundingSphere()
}

function strip() {
  const geometry = new T.BufferGeometry()
  const uv: number[] = [],
    indices: number[] = []
  for (let i = 0; i <= stops; i++) {
    for (let p = 0; p < 8; p++) uv.push(p % 2, i / stops)
  }
  for (let j = 0; j < 4; j++) {
    const offset = indices.length
    for (let i = 0; i < stops; i++) {
      const a = i * 8 + j * 2
      indices.push(a, a + 1, a + 8, a + 8, a + 1, a + 9)
    }
    geometry.addGroup(offset, indices.length - offset, j % 2)
  }
  geometry.setAttribute("position", new T.Float32BufferAttribute(new Float32Array((stops + 1) * 8 * 3), 3))
  geometry.setAttribute("uv", new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(indices)
  lamella(0, geometry)
  return geometry
}

function veneer(seed: number) {
  return label(168, 1024, (c, w, h) => {
    const grain = c.getImageData(0, 0, w, h)
    for (let i = 0; i < w * h; i++) {
      const y = ((i / w) | 0) / h
      const x = (i % w) / w + seed
      const v = TAU * (x + 0.047 * Math.sin(y * 8 + x) + 0.081 * Math.sin(y * 5) + 0.04 * Math.sin(y * 17 + x * 4))
      const figure = Math.cos(v * 2) + 0.62 * Math.sin(v * 6.42 + y * 12)
      const annual = Math.pow(Math.max(0, Math.cos(12 * v + figure)), 8)
      const fiber = Math.sin(v * 145 + y * 61) * Math.cos(v * 51 - y * 83)
      const t = figure * 7 - annual * 14 + Math.sin(v * 65) * 3 + fiber * 8 + Math.sin(i * 44.991) * 4
      grain.data.set([201 + t, 128 + t, 71 + 0.91 * t, 255], i * 4)
    }
    c.putImageData(grain, 0, 0)
  })
}

const opening = (t: number) => slide(t, 0.12, 0.592) - 0.26 * slide(t, 0.724, 0.939)
const radiance = (t: number) =>
  clamp(slide(t, 0.344, 0.563) + 0.042 * Math.sin(62 * t) * slide(t, 0.385, 0.44) * (1 - slide(t, 0.44, 0.49)))

const model = product(({ object, camera, scene, key, rim, fill }) => {
  object.name = "Umber · articulated lamp"
  const brass = new T.MeshStandardMaterial({ color: 0xd5a267, roughness: 0.277, metalness: 0.94 })
  const dark = new T.MeshStandardMaterial({ color: 0x35251b, metalness: 0.76, roughness: 0.38 })
  const porcelain = new T.MeshStandardMaterial({ color: 0xf3eedc, metalness: 0, roughness: 0.41 })
  const wood = new T.MeshStandardMaterial({ color: 0x775439, map: veneer(6), metalness: 0, roughness: 0.67 })
  const diffuser = new T.MeshPhysicalMaterial({
    color: 0xfff1d6,
    emissive: 0xffb45e,
    emissiveIntensity: 0,
    roughness: 0.31,
    clearcoat: 0.38,
  })
  const lathe = (name: string, points: number[][], material: T.Material) => {
    const mesh = new T.Mesh(
      new T.LatheGeometry(
        points.map(([x, y]) => new T.Vector2(x, y)),
        112,
      ),
      material,
    )
    mesh.name = name
    object.add(mesh)
    return mesh
  }
  const pad = contact(scene, 3.84, 2.98, 0.46)
  pad.position.y = -1.405
  contact(scene, 1.94, 1.69, 0.83).position.y = -1.401
  lathe(
    "Foot · felt",
    [
      [0, -1.4],
      [0.571, -1.4],
      [0.585, -1.37],
      [0, -1.35],
    ],
    dark,
  )
  lathe(
    "Spun brass rim",
    [
      [0.58, -1.387],
      [0.653, -1.371],
      [0.676, -1.355],
      [0.677, -1.336],
      [0.66, -1.32],
      [0.58, -1.317],
    ],
    brass,
  )
  lathe(
    "Turned hardwood base",
    [
      [0.57, -1.345],
      [0.662, -1.335],
      [0.663, -1.26],
      [0.656, -1.234],
      [0.6, -1.225],
      [0.29, -1.203],
      [0.24, -1.178],
      [0.184, -1.136],
      [0.153, -1.09],
      [0.137, -0.83],
      [0.163, -0.735],
      [0.24, -0.694],
      [0.281, -0.68],
      [0.281, -0.629],
      [0, -0.629],
    ],
    wood,
  )
  lathe(
    "Ferrule",
    [
      [0.115, -0.884],
      [0.141, -0.882],
      [0.15, -0.791],
      [0.206, -0.761],
      [0.241, -0.75],
      [0.248, -0.728],
      [0.191, -0.711],
      [0.112, -0.682],
    ],
    brass,
  )
  lathe(
    "Socket collar",
    [
      [0.2, -0.703],
      [0.3, -0.694],
      [0.315, -0.684],
      [0.314, -0.624],
      [0.306, -0.612],
      [0.275, -0.604],
      [0.234, -0.607],
      [0.214, -0.611],
      [0, -0.615],
    ],
    brass,
  )
  lathe(
    "Opal diffuser",
    [
      [0, -0.62],
      [0.21, -0.617],
      [0.213, -0.498],
      [0.222, -0.475],
      [0.245, -0.382],
      [0.428, -0.12],
      [0.475, 0.015],
      [0.495, 0.144],
      [0.49, 0.26],
      [0.44, 0.36],
      [0.38, 0.431],
      [0.275, 0.501],
      [0.16, 0.533],
      [0.06, 0.546],
      [0, 0.547],
    ],
    diffuser,
  )
  lathe(
    "Marble stem",
    [
      [0.074, 0.51],
      [0.074, 0.991],
      [0, 0.991],
    ],
    porcelain,
  )
  const cap = lathe(
    "Retracting crown",
    [
      [0.045, -0.145],
      [0.136, -0.13],
      [0.17, -0.074],
      [0.321, -0.055],
      [0.345, -0.043],
      [0.351, -0.026],
      [0.35, 0.024],
      [0.339, 0.039],
      [0.26, 0.051],
      [0.24, 0.067],
      [0.114, 0.066],
      [0.114, 0.107],
      [0.099, 0.119],
      [0, 0.119],
    ],
    brass,
  )
  const stalk = lathe(
    "Telescoping collar",
    [
      [0.068, -0.536],
      [0.101, -0.526],
      [0.1, -0.053],
    ],
    dark,
  )
  const edge = new T.MeshStandardMaterial({ color: 0x864622, roughness: 0.586, side: T.DoubleSide })
  const surfaces = Array.from(
    { length: 4 },
    (_, i) =>
      new T.MeshStandardMaterial({
        map: veneer(i * 0.2771),
        color: 0xffeedf,
        roughness: 0.49,
        side: T.DoubleSide,
      }),
  )
  const geometry = strip()
  for (let i = 0; i < blades; i++) {
    const piece = new T.Mesh(geometry, [surfaces[i % 4], edge])
    piece.rotation.y = (TAU * i) / blades
    piece.name = "Bent veneer " + (i + 1)
    object.add(piece)
  }
  const coin = label(384, 384, (c, w, h) => {
    rect(c, 0, 0, w, h, "#d6ac6e")
    c.save()
    c.translate(w / 2, h / 2)
    c.strokeStyle = "#8d5822"
    c.lineWidth = 8
    for (let j = 0; j < 14; j++) {
      c.rotate(Math.PI / 7)
      c.beginPath()
      c.ellipse(67, 0, 74, 23, 0.38, 0, TAU)
      c.stroke()
    }
    c.restore()
  })
  const seal = new T.Mesh(
    new T.CircleGeometry(0.099, 48),
    new T.MeshStandardMaterial({ map: coin, roughness: 0.31, metalness: 0.73 }),
  )
  seal.name = "Debossed insignia"
  seal.rotation.x = -Math.PI / 2
  seal.position.y = 0.12
  cap.add(seal)
  const illumination = new T.PointLight(0xffaa56, 0, 4, 1.79)
  illumination.position.set(0, 0.15, 0)
  scene.add(illumination)
  key.position.set(-4, 3.7, 3)
  rim.position.set(1.2, 2.1, -3)
  let last = -1
  return (t, p) => {
    const f = opening(t)
    const on = radiance(t)
    if (f !== last) {
      lamella(f, geometry)
      last = f
    }
    cap.position.y = stalk.position.y = 1.47 - 0.416 * f
    const twist = 0.73 + slide(t, 0, 0.4) * 1.03 + Math.min(t, 0.94) * 1.51 + 0.34 * slide(t, 0.541, 0.814)
    object.rotation.y = twist
    const pull = slide(t, 0.034, 0.32)
    const drift = slide(t, 0.311, 0.669)
    const end = slide(t, 0.708, 0.94)
    camera.position.set(
      1.4 * (1 - pull) - 0.51 * drift,
      mix(2.86, 0.84, pull) + drift * 0.72 - end * 0.76,
      2.24 + pull * 4.19 - 0.57 * drift + 0.52 * end,
    )
    camera.lookAt(-0.97 * end, 0.84 * (1 - pull) - 0.08 * drift + 0.078 * end, 0)
    scene.environmentIntensity = 0.46 - 0.373 * on
    key.intensity = 1.54 - 1.03 * on
    fill.intensity = 0.58 - 0.5 * on
    rim.intensity = 1.56 + on * 1.4
    rim.color.set(0xffd9bd).lerp(new T.Color(0xffb479), on)
    wood.color.set(p.ink).lerp(new T.Color(0x986143), 0.69)
    illumination.color.set(p.accent)
    illumination.intensity = on * 4.83
    diffuser.emissive.set(p.accent)
    diffuser.emissiveIntensity = on * 4.45
    for (const [i, material] of surfaces.entries()) {
      material.emissive.set(p.accent)
      material.emissiveIntensity = on * (0.024 + 0.009 * i)
    }
    pad.material.opacity = 0.35 + on * 0.39
  }
})

const piece: Motion = {
  id: "shell-form",
  name: "Shell Form",
  layer: "Sculptures",
  description:
    "A brass collar descends and twenty-eight strips of walnut bow out around an opal light. Turn the articulated lamp or export the open shell as a 3D model.",
  tags: ["three.js", "model", "3D", "lighting", "architecture", "parametricism", "furniture", "walnut", "GLB", "scandinavian"],
  defaults: { title: "Umber", subtitle: "Pleated light", paper: "#cfc8c0", accent: "#ffad52", ink: "#2a1b22" },
  duration: 6.8,
  poster: 0.95,
  model,
  samples: [
    [0.04, "Read the grain"],
    [0.265, "Lower the collar"],
    [0.384, "Touch the switch"],
    [0.562, "Open the shell"],
    [0.72, "Orbit the slats"],
    [0.922, "Set the light"],
  ],
  cues: [
    { at: 0.136, sound: "brush", length: 0.94, gain: 0.38, pan: -0.36, endPan: 0.33, pitch: -7, room: 0.43 },
    { at: 0.314, sound: "gear", gain: 0.16, room: 0.41, pitch: -5 },
    { at: 0.354, sound: "switch", gain: 0.56, pitch: -4, room: 0.38 },
    { at: 0.426, sound: "glass", gain: 0.105, length: 0.485, pitch: -10, room: 0.62 },
    { at: 0.574, sound: "latch", pitch: 6, gain: 0.27, room: 0.42 },
    { at: 0.799, sound: "brush", length: 0.82, gain: 0.12, pan: 0.4, endPan: -0.17, pitch: -6 },
  ],
  draw(c, t, p) {
    const on = radiance(t)
    ground(c, blend(p.paper, p.ink, on))
    c.globalAlpha = on
    const glow = c.createRadialGradient(1040, 470, 30, 1040, 470, 620)
    glow.addColorStop(0, p.accent + "70")
    glow.addColorStop(1, p.accent + "00")
    ground(c, glow)
    c.globalAlpha = 1
    model.draw(c, t, p, { at: 0.96, zoom: 0.62, x: 1040, y: 480 })
    set(c, p.title, 250, 474, 46, blend("#2a211c", "#f0dcc0", on), { font: "book" })
    set(c, p.subtitle, 251, 508, 24, blend("#2a211c", "#f0dcc0", on), { font: "book", italic: true })
  },
}
export default piece
