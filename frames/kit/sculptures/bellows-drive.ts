import { ground, set } from "../shared/studio.ts"
import { fonts } from "../shared/fonts.ts"
import { TAU, mix, type Motion } from "../shared/frame.ts"
import { circle, group, line, slide, surfaceRect as rect, title as print } from "../shared/layout.ts"
import { contact, label, product, T } from "../shared/product.ts"

function title(...args: Parameters<typeof print>) {
  const [c, text, x, y, size, fill, style = {}] = args
  c.save()
  c.font = (style.italic ? "italic " : "") + style.weight + " " + size + "px " + fonts[style.font ?? "sans"]
  c.letterSpacing = (style.tracking ?? 0) * size + "px"
  const k = Math.min(1, (style.max ?? 1600) / c.measureText(text).width)
  c.translate(x, y)
  c.scale(k, k)
  print(c, text, 0, 0, size, fill, { ...style, max: 1e5 })
  c.restore()
}
const notes = [
  { at: 0.092, key: 3, note: 60, span: 0.144 },
  { at: 0.323, key: 7, note: 67, span: 0.153 },
  { at: 0.567, key: 8, note: 69, span: 0.094 },
  { at: 0.677, key: 5, note: 64, span: 0.154 },
]
function bellows(t: number) {
  return (
    0.277 +
    0.775 * slide(t, 0.048, 0.326) -
    0.606 * slide(t, 0.347, 0.542) +
    0.752 * slide(t, 0.586, 0.751) -
    0.585 * slide(t, 0.751, 0.935)
  )
}
function pressed(t: number, index: number) {
  let depth = 0
  for (const { at, key, span } of notes)
    if (key === index) depth += slide(t, at - 0.02, at) * (1 - slide(t, at + span - 0.025, at + span))
  return depth
}

function pleat(index: number, rising: boolean) {
  const contour = (x: number, r: number) => {
    const y = 1.051 + r,
      z = 0.544 + r,
      s = 0.064 + r * 0.278
    return [
      [x, y - s, z],
      [x, y, z - s],
      [x, y, -z + s],
      [x, y - s, -z],
      [x, -y + s, -z],
      [x, -y, -z + s],
      [x, -y, z - s],
      [x, -y + s, z],
    ]
  }
  const v: number[] = [],
    uv: number[] = [],
    tint: number[] = [],
    triangles: number[] = []
  const g = new T.BufferGeometry()
  for (let face = 0; face < 8; face++) {
    const height = face % 2 ? 27 : 4
    const base = v.length / 3
    for (let col = 0; col <= 6; col++) {
      const u = col / 6
      const crest = rising ? u : 1 - u
      const x = (u - Number(rising)) * 0.5
      const ring = contour(x, 0.126 * crest)
      const a = ring[face],
        b = ring[(face + 1) % 8]
      for (let row = 0; row <= height; row++) {
        const f = row / height
        const y = mix(a[1], b[1], f)
        const z = mix(a[2], b[2], f)
        const seam = face % 2 ? 1 : 0.53 + 0.36 * Math.abs(2 * f - 1)
        const distance = (index + x) / 6.5
        const light = y - distance * 0.34
        const window = 0.54 + 0.54 * Math.exp(-((light - 0.48) ** 2) * 4) + 0.27 * Math.exp(-((light + 0.32) ** 2) * 28)
        const occlusion = (0.084 + 1.1 * crest ** 1.45) * (1 - 0.47 * Math.abs(distance) ** 5)
        const value = seam * window * occlusion * (0.99 - 0.17 * distance)
        v.push(x, y, z)
        uv.push(crest, (f * height) / 2)
        tint.push(value, value * (0.59 + 0.46 * crest), value * (0.76 + 0.24 * crest))
        if (row < height && col < 6) {
          const n = base + col * (height + 1) + row
          const next = n + height + 1
          triangles.push(n, n + 1, next, next, n + 1, next + 1)
        }
      }
    }
  }
  g.setIndex(triangles)
  g.setAttribute("position", new T.Float32BufferAttribute(v, 3))
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2))
  g.setAttribute("color", new T.Float32BufferAttribute(tint, 3))
  g.computeVertexNormals()
  return g
}

const model = product(({ object, camera, scene, key, rim, fill }) => {
  object.name = "Mantice · pocket accordion"
  const chrome = new T.MeshStandardMaterial({ color: 0xe3ddd3, metalness: 0.93, roughness: 0.225 })
  const brass = new T.MeshStandardMaterial({ color: 0xd5a258, metalness: 0.89, roughness: 0.258 })
  const enamel = new T.MeshPhysicalMaterial({
    color: 0x198674,
    metalness: 0.18,
    roughness: 0.314,
    clearcoat: 0.68,
    clearcoatRoughness: 0.18,
  })
  const black = new T.MeshPhysicalMaterial({ color: 0x16141a, metalness: 0.24, roughness: 0.25, clearcoat: 0.6 })
  const ivories = new T.MeshPhysicalMaterial({ color: 0xfff3d8, metalness: 0.033, roughness: 0.275, clearcoat: 0.69 })
  const weave = label(64, 64, (c, w, h) => {
    const pixels = c.createImageData(w, h)
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = 4 * (y * w + x)
        const yarn = ((x >> 2) + (y >> 2)) % 2 ? x : y
        const value = 205 + 34 * Math.sin((yarn * Math.PI) / 2) + 16 * Math.cos(x * 75 + y * 374)
        pixels.data.fill(value, i, i + 3)
        pixels.data[i + 3] = 255
      }
    c.putImageData(pixels, 0, 0)
  })
  weave.wrapS = weave.wrapT = T.RepeatWrapping
  const twill = { vertexColors: true, map: weave, roughness: 0.82, side: T.DoubleSide }
  const red = new T.MeshStandardMaterial({ ...twill, color: 0xf44732 })
  const ruby = new T.MeshStandardMaterial({ ...twill, color: 0xb42827 })
  const leather = new T.MeshStandardMaterial({ color: 0x613520, roughness: 0.71, side: T.DoubleSide })
  const trim = new T.MeshStandardMaterial({ color: 0x271b17, roughness: 0.466, metalness: 0.16 })
  const modelParts = (parent: T.Object3D, name: string, x = 0, y = 0, z = 0) => {
    const group = new T.Group()
    group.name = name
    group.position.set(x, y, z)
    parent.add(group)
    return group
  }
  const mesh = (
    group: T.Object3D,
    name: string,
    geometry: T.BufferGeometry,
    mat: T.Material | T.Material[],
    x: number,
    y: number,
    z: number,
  ) => {
    const m = new T.Mesh(geometry, mat)
    m.name = name
    m.position.set(x, y, z)
    group.add(m)
    return m
  }
  const boxes = new Map<string, T.BufferGeometry>()
  const box = (
    parent: T.Object3D,
    name: string,
    w: number,
    h: number,
    d: number,
    r: number,
    mat: T.Material,
    x: number,
    y: number,
    z: number,
  ) => {
    const id = [w, h, d, r].join(",")
    if (!boxes.has(id))
      boxes.set(id, r ? new T.RoundedBoxGeometry(w, h, d, r < 0.017 ? 1 : 2, r) : new T.BoxGeometry(w, h, d))
    return mesh(parent, name, boxes.get(id)!, mat, x, y, z)
  }
  const pins = new Map<string, T.CylinderGeometry>()
  function pin(
    group: T.Object3D,
    name: string,
    r: number,
    z: number,
    mat: T.Material,
    x: number,
    y: number,
    depth = 0.04,
  ) {
    const id = r + "," + depth
    if (!pins.has(id)) pins.set(id, new T.CylinderGeometry(r, r, depth, r > 0.035 ? 32 : 20))
    const m = mesh(group, name, pins.get(id)!, mat, x, y, z)
    m.rotation.x = Math.PI / 2
    return m
  }
  const piano = modelParts(object, "Treble")
  const bass = modelParts(object, "Bass")
  const air = modelParts(object, "Bellows")
  const count = 13
  const guards: T.Group[] = []
  const nickel = [0x8d7969, 0xb9a99a].map(
    (color) => new T.MeshStandardMaterial({ color, roughness: 0.3, metalness: 0.87, envMapIntensity: 0.78 }),
  )
  const tipGeo = new T.BoxGeometry(0.05, 2.182, 0.041)
  const topGeo = new T.BoxGeometry(0.05, 0.041, 1.15)
  for (let i = 0; i < count; i++) {
    const segment = modelParts(air, "Pleat " + (i + 1), i - count / 2 + 0.5)
    mesh(segment, "Outer fabric", pleat(i - 6, true), red, 0, 0, 0)
    mesh(segment, "Pleated gusset", pleat(i - 6, false), ruby, 0, 0, 0)
    for (const sign of [-1, 1]) {
      mesh(segment, "Leather tape", tipGeo, trim, 0, 0, 0.668 * sign)
      mesh(segment, "Leather crown", topGeo, trim, 0, 1.174 * sign, 0)
    }
    for (const y of [-1, 1]) {
      for (const z of [-1, 1]) {
        const mount = modelParts(segment, "Corner", 0, y * 1.119, 0.624 * z)
        const guard = box(mount, "Nickel corner", 0.035, 0.196, 0.065, 0.016, nickel[y > 0 ? 1 : 0], 0, 0, 0)
        guard.rotation.x = -0.75 * y * z
        guards.push(mount)
      }
    }
  }
  for (const sign of [-1, 1]) {
    const side = sign === -1 ? piano : bass
    box(side, "Fixed frame", 0.127, 2.39, 1.38, 0.047, black, 0.037 * sign, 0, 0)
    box(side, "Silver binding", 0.052, 2.399, 1.394, 0.024, chrome, 0.105 * sign, 0, 0)
    box(side, "Lacquer case", 1.172, 2.365, 1.341, 0.127, enamel, 0.693 * sign, 0, 0)
    for (const h of [-1, 1]) {
      const y = 1.092 * h
      box(side, "Foot", 0.448, 0.13, 0.85, 0.041, trim, sign * 0.691, y * 1.103, 0)
      for (const k of [0, 1]) {
        const x = sign * (0.214 + k * 0.891)
        pin(side, "Countersunk screw", 0.022, 0.658, chrome, x, y * 0.975, 0.02)
        box(side, "Slot", 0.025, 0.005, 0.004, 0.001, black, x, y * 0.975, 0.672)
      }
    }
  }
  const keyboard = modelParts(piano, "Keys", -0.8, 0, 0.683)
  box(keyboard, "Key bed", 0.855, 2.132, 0.094, 0.04, black, 0, 0, -0.018)
  const keyRows: T.Group[] = []
  for (let i = 0; i < 13; i++) {
    const y = 0.941 - i * 0.156
    const k = modelParts(keyboard, "Ivory " + (i + 1), 0.375, y, 0.054)
    keyRows.push(k)
    box(k, "Ivory bevel", 0.017, 0.12, 0.008, 0.004, chrome, -0.704, 0, 0.102)
    box(k, "Key", 0.718, 0.15, 0.125, 0.018, ivories, -0.361, 0, 0.041)
    if (i !== 12 && ![2, 6].includes(i % 7)) {
      box(keyboard, "Accidental", 0.421, 0.088, 0.138, 0.019, black, 0.164, y - 0.079, 0.163)
      box(keyboard, "Polished edge", 0.284, 0.008, 0.005, 0.002, trim, 0.123, y - 0.045, 0.234)
    }
  }
  for (let j = 0; j < 5; j++) {
    const x = -0.335 + j * 0.043
    box(piano, "Register vent", 0.026, 1.577 - Math.abs(j - 2) * 0.306, 0.02, 0.009, black, x, 0, 0.671)
  }
  const signboard = label(384, 2048, () => {})
  const vitreous = new T.MeshPhysicalMaterial({ map: signboard, roughness: 0.29, clearcoat: 0.64, metalness: 0.087 })
  box(bass, "Brass badge", 0.376, 1.836, 0.079, 0.037, brass, 0.37, 0, 0.686)
  mesh(bass, "Screen printed marquee", new T.PlaneGeometry(0.33, 1.778), vitreous, 0.37, 0, 0.727)
  const buttonPlate = modelParts(bass, "Chromatic buttons", 0.874, 0, 0.675)
  box(buttonPlate, "Inlaid pad", 0.557, 1.982, 0.058, 0.045, black, 0, 0, 0)
  const buttons: T.Mesh[] = []
  const pearl = new T.MeshStandardMaterial({ color: 0xeacca1, metalness: 0.12, roughness: 0.27 })
  const stem = new T.MeshStandardMaterial({ color: 0x7a7062, metalness: 0.95, roughness: 0.25 })
  const rubyKey = new T.MeshStandardMaterial({ color: 0xbb1808, metalness: 0.18, roughness: 0.225 })
  const lip = new T.TorusGeometry(0.063, 0.011, 8, 48)
  const cap = new T.SphereGeometry(0.055, 32, 12)
  const ferrule = new T.CylinderGeometry(0.049, 0.037, 0.013, 28)
  const shadows = label(512, 1800, (c) => {
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 9; i++) {
        const x = 256 + (j - 1) * 155 + 14,
          y = 900 - ((i - 4) * 0.205 + 0.056 * (j - 1)) * 905 + 37
        const g = c.createRadialGradient(x, y, 18, x, y, 98)
        g.addColorStop(0, "#000000")
        g.addColorStop(0.61, "#000000bf")
        g.addColorStop(1, "#00000000")
        rect(c, x - 99, y - 99, 198, 198, g)
      }
  })
  mesh(
    buttonPlate,
    "Recess shadows",
    new T.PlaneGeometry(0.556, 1.98),
    new T.MeshBasicMaterial({ map: shadows, transparent: true, depthWrite: false }),
    0,
    0,
    0.0295,
  )
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 9; i++) {
      const x = (j - 1) * 0.169,
        y = (i - 4) * 0.205 + 0.056 * (j - 1)
      mesh(buttonPlate, "Rolled brass collar", lip, brass, x, y, 0.036)
      pin(buttonPlate, "Recess", 0.062, 0.033, trim, x, y, 0.006)
      const button = pin(buttonPlate, "Button " + (1 + j * 9 + i), 0.031, 0.087, stem, x, y, 0.111)
      mesh(button, "Ferrule", ferrule, trim, 0, 0.032, 0)
      const crown = mesh(button, "Domed crown", cap, j === 1 && i === 4 ? rubyKey : pearl, 0, 0.061, 0)
      crown.scale.y = 0.507
      buttons.push(button)
    }

  const strap = modelParts(bass, "Padded hand strap")
  const sn = 29
  const skin: number[] = [],
    indices: number[] = [],
    uv: number[] = []
  const point = (v: number, z: number) =>
    new T.Vector3(1.228 + 0.342 * Math.pow(Math.sin(v * Math.PI), 0.75), 2.05 * (v - 0.5), z)
  for (let i = 0; i <= sn; i++) {
    const v = i / sn
    const p = point(v, -0.262),
      q = point(v, 0.262)
    skin.push(...p.toArray(), ...q.toArray())
    uv.push(0, v, 1, v)
    if (i) {
      const a = i * 2
      indices.push(a - 2, a - 1, a, a, a - 1, a + 1)
    }
  }
  const hide = new T.BufferGeometry()
  hide.setAttribute("position", new T.Float32BufferAttribute(skin, 3))
  hide.setAttribute("uv", new T.Float32BufferAttribute(uv, 2))
  hide.setIndex(indices)
  hide.computeVertexNormals()
  mesh(strap, "Leather", hide, leather, 0, 0, 0)
  for (const side of [-1, 1]) {
    const edge = Array.from({ length: sn + 1 }, (_, i) => point(i / sn, 0.237 * side))
    mesh(strap, "Piping", new T.TubeGeometry(new T.CatmullRomCurve3(edge), 48, 0.014, 6), brass, 0, 0, 0)
    const fitting = pin(strap, "Mushroom stud", 0.093, 0, brass, 1.29, 0.994 * side, 0.069)
    fitting.rotation.z = Math.PI / 2
  }
  const floor = contact(scene, 6.73, 2.98, 0.46)
  floor.position.set(0, -1.279, 0)
  const padA = contact(scene, 2.42, 1.87, 0.85)
  const padB = contact(scene, 2.53, 1.94, 0.87)
  key.position.set(-3.4, 4, 3.63)
  key.intensity = 1.78
  rim.position.set(3.6, 1.82, -2.95)
  rim.intensity = 2.53
  fill.intensity = 0.47
  scene.environmentIntensity = 0.811
  let last = ""
  return (t, p) => {
    const text = [p.title, p.ink, p.paper].join("|")
    if (text !== last) {
      last = text
      const c = (signboard.image as HTMLCanvasElement).getContext("2d")!
      rect(c, 0, 0, 384, 2048, p.ink)
      group(c, 192, 1024, 1, -Math.PI / 2, () => {
        title(c, p.title, 0, 91, 306, p.paper, {
          font: "serif",
          italic: true,
          weight: 620,
          align: "center",
          max: 1478,
          tracking: -0.071,
        })
        for (const sign of [-1, 1]) {
          line(c, -754, sign * 153, 754, sign * 153, "#dca45e", 7)
          circle(c, sign * 841, 0, 25, "#e3bb69")
        }
      })
      signboard.needsUpdate = true
    }
    enamel.color.set(p.accent)
    const stretch = bellows(t)
    piano.position.x = -stretch
    bass.position.x = stretch
    air.scale.x = (stretch * 2) / count
    for (const [i, guard] of guards.entries()) {
      guard.scale.x = 1 / air.scale.x
      guard.rotation.y = (Math.floor(i / 4) - 6) * 0.037 * stretch
    }
    const note = notes.map((n) => pressed(t, n.key))
    const bounce = note.reduce((a, b) => a + b, 0)
    piano.rotation.y = -0.066 * bounce
    bass.rotation.y = 0.033 * bounce
    keyRows.forEach((key, i) => (key.rotation.y = -0.107 * pressed(t, i)))
    for (let i = 0; i < buttons.length; i++) {
      const control = [20, 16, 13, 11].indexOf(i)
      buttons[i].position.z = 0.087 - (control >= 0 ? note[control] * 0.078 : 0)
    }
    padA.position.set(-stretch - 0.657, -1.271, 0)
    padB.position.set(stretch + 0.66, -1.271, 0)
    floor.scale.x = 0.665 + stretch * 0.36
    const leave = slide(t, 0.014, 0.263)
    const half = slide(t, 0.198, 0.565)
    const look = slide(t, 0.611, 0.766)
    const end = slide(t, 0.732, 0.974)
    camera.position.set(
      mix(-2.1, -2.83, leave) + 5.82 * half - 1.57 * look,
      0.967 + leave * 0.938 + half * 0.439 - 1.35 * look,
      2.32 + 4.151 * leave - 1.31 * half + 1.915 * look + 0.432 * end,
    )

    const press = slide(t, 0.351, 0.518) - slide(t, 0.584, 0.755)
    key.position.set(-3.4 - 2.9 * press, 4, 3.63 - 2.86 * press)
    rim.position.set(3.6, 1.82, -2.95 + 3.26 * press)
    rim.intensity = 2.53 - 0.74 * press
    scene.environmentIntensity = 0.811 - 0.44 * press
    fill.intensity = 0.47 - 0.28 * press
    camera.position.lerp(
      new T.Vector3(stretch + 1.494 + 0.19 * slide(t, 0.485, 0.658), 0.56 + 0.2 * slide(t, 0.46, 0.655), 2.03),
      press,
    )
    camera.lookAt(
      mix(-0.971 * (1 - leave) - 0.851 * end, stretch + 0.775, press),
      0.028 * Math.sin(TAU * t),
      0.16 * (1 - leave) + 0.77 * press,
    )
    camera.rotateZ(0.133 * (1 - leave) + 0.028 * bounce * Math.sin(t * 29))
    scene.environmentRotation.y = -0.53 * t
  }
})

const piece: Motion = {
  id: "bellows-drive",
  name: "Bellows Drive",
  layer: "Sculptures",
  model,
  description:
    "Thirteen cloth pleats breathe between two enamel cases. Each pressure change moves the keys and bass buttons, playing the four notes on this pocket accordion.",
  tags: ["three.js", "3D", "model", "GLB", "accordion", "instrument", "physics", "music", "reed", "mid-century", "mechanical", "enamel", "leather"],
  defaults: { title: "Mantice", subtitle: "Pocket accordion", paper: "#fff7d7", accent: "#138d7f", ink: "#201e1b" },
  duration: 6.48,
  poster: 0.975,
  samples: [
    [0.094, "Find the keys"],
    [0.192, "Draw the bellows"],
    [0.329, "Reverse the bellows"],
    [0.574, "Press the bass"],
    [0.756, "Open wide"],
    [0.937, "Damp the reeds"],
  ],
  cues: [
    ...notes.flatMap((n, i) => [
      { at: n.at, sound: "press" as const, pitch: i - 7, gain: 0.224, pan: -0.34, room: 0.28 },
      {
        at: n.at,
        sound: "reed" as const,
        note: n.note,
        length: n.span * 5.98,
        gain: 0.223,
        room: 0.38,
        pan: -0.18,
        endPan: 0.14,
      },
      {
        at: n.at + 0.014,
        sound: "brush" as const,
        length: n.span * 6.48,
        pitch: -6,
        gain: 0.153,
        pan: i % 2 ? 0.41 : -0.34,
        endPan: i % 2 ? -0.37 : 0.37,
      },
      { at: n.at + n.span, sound: "latch" as const, gain: 0.102, pitch: i * 3 - 5, pan: 0.43, room: 0.21 },
    ]),
  ],
  draw(c, t, p) {
    ground(c, "#e9c6bd")
    model.draw(c, t, p, { at: 0.9, zoom: 0.72, x: 800, y: 440 })
    set(c, p.title, 800, 806, 30, p.ink, { font: "geometric", weight: 600, align: "center" })
    set(c, p.subtitle, 800, 838, 22, p.ink, { font: "geometric", align: "center" })
  },
}
export default piece
