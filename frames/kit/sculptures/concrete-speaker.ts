import { ground, set } from "../shared/studio.ts"
import { slide } from "../shared/layout.ts"
import { fonts } from "../shared/fonts.ts"
import { type Cue, TAU, smooth, mix, piece } from "../shared/frame.ts"
import { T, product, label, contact } from "../shared/product.ts"
const solid = (color: number | string, roughness = 0.5, metalness = 0) =>
  new T.MeshStandardMaterial({ color, roughness, metalness })
function attach(
  parent: T.Object3D,
  name: string,
  g: T.BufferGeometry,
  m: T.Material | T.Material[],
  x = 0,
  y = 0,
  z = 0,
) {
  g.normalizeNormals()
  const mesh = new T.Mesh(g, m)
  mesh.name = name
  mesh.position.set(x, y, z)
  parent.add(mesh)
  return mesh
}
function part(parent: T.Object3D, name: string, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  g.name = name
  g.position.set(x, y, z)
  parent.add(g)
  return g
}
function spun(
  parent: T.Object3D,
  name: string,
  profile: number[][],
  material: T.Material,
  x = 0,
  y = 0,
  z = 0,
  n = 64,
) {
  return attach(
    parent,
    name,
    new T.LatheGeometry(
      profile.map(([r, h]) => new T.Vector2(r, h)),
      n,
    ),
    material,
    x,
    y,
    z,
  )
}
function unite(parent: T.Object3D, name: string, parts: T.BufferGeometry[], material: T.Material) {
  const geo = T.mergeGeometries(parts)
  for (const part of parts) part.dispose()
  return attach(parent, name, geo, material)
}

const beats = [0.213, 0.302, 0.368, 0.511, 0.601, 0.67, 0.722, 0.818]
const bass = [31, 38, 43, 31, 36, 43, 38, 31]
const hit = (t: number) =>
  beats.reduce((sum, at) => {
    const age = (t - at) * 6.87
    if (age < 0 || age > 0.47) return sum
    return sum + Math.cos(age * 83) * Math.exp(-age * 10.3)
  }, 0)
const reveal = (t: number) => slide(t, 0.214, 0.489)
function casting() {
  const grit = label(768, 768, (c, w, h) => {
    let seed = 3749
    const rand = () => {
      seed = (Math.imul(1664525, seed) + 1013904223) | 0
      return (seed >>> 0) / 4294967296
    }
    const noise = Float32Array.from({ length: 256 * 256 }, rand)
    const val = (x: number, y: number) => noise[(x & 255) + ((y & 255) << 8)]
    function texture(x: number, y: number) {
      const f = Math.floor(x),
        g = Math.floor(y),
        a = smooth(x - f),
        b = smooth(y - g)
      return mix(mix(val(f, g), val(f + 1, g), a), mix(val(f, g + 1), val(f + 1, g + 1), a), b) - 0.5
    }
    const field = c.createImageData(w, h)
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const light =
          179 +
          27 * texture(x / 121, y / 137) +
          13 * texture((x + 4 * texture(x / 77, y / 86)) / 19, y / 83) +
          22 * texture(x / 16, y / 9) +
          39 * texture(x / 4, y / 3) +
          42 * (rand() - 0.5)
        field.data.set([light + 5, light, light - 9, 255], 4 * (y * w + x))
      }
    c.putImageData(field, 0, 0)
    for (let i = 0; i < 5904; i++) {
      const x = rand() * w,
        y = rand() * h,
        r = 0.53 + rand() ** 7 * 3.8
      const angle = rand() * TAU
      const depth = 0.42 + rand() * 0.45
      c.globalAlpha = depth
      c.beginPath()
      for (let j = 0; j < 9; j++) {
        const a = angle + (j * TAU) / 9
        const size = r * (0.76 + 0.42 * rand())
        c.lineTo(x + size * Math.cos(a), y + size * Math.sin(a) * 0.73)
      }
      c.closePath()
      const pit = c.createLinearGradient(x - r * 0.63, y - r * 0.6, x + r * 0.63, y + r * 0.6)
      pit.addColorStop(0, "#423e34")
      pit.addColorStop(0.35, "#534d41")
      pit.addColorStop(0.69, "#b4a892")
      pit.addColorStop(0.92, "#fff9e9")
      c.fillStyle = pit
      c.fill()
    }
  })
  return new T.MeshStandardMaterial({ map: grit, bumpMap: grit, bumpScale: 0.024, roughness: 0.955 })
}
function diaphragm(group: T.Group, dark: T.Material, trim: T.Material) {
  const basket = part(group, "Cast iron baffle", 0, -0.279, 0.873)
  basket.rotation.x = Math.PI / 2
  spun(
    basket,
    "Flange",
    [
      [0, 0],
      [0.89, 0],
      [0.897, 0.014],
      [0.907, 0.049],
      [0.897, 0.066],
      [0.86, 0.086],
      [0.79, 0.083],
      [0.76, 0.072],
      [0.69, 0.036],
      [0, 0.034],
    ],
    trim,
    0,
    0,
    0,
    104,
  )
  const rubber = solid(0x242528, 0.346)
  const black = solid(0x060607, 0.57)
  const cone = part(basket, "Moving coil")
  spun(
    cone,
    "Paper cone",
    [
      [0, 0.064],
      [0.186, 0.067],
      [0.239, 0.075],
      [0.474, 0.125],
      [0.615, 0.151],
      [0.65, 0.164],
      [0.664, 0.162],
    ].reverse(),
    dark,
    0,
    0,
    0,
    96,
  )
  const ridges: T.BufferGeometry[] = []
  for (let j = 0; j < 21; j++) {
    const r = 0.28 + j * 0.0178
    ridges.push(new T.TorusGeometry(r, 0.006, 8, 96).rotateX(-Math.PI / 2).translate(0, 0.031 + r * 0.201, 0))
  }
  unite(cone, "Pressed ribs", ridges, solid(0x424448, 0.38))
  const surround = spun(
    basket,
    "Roll surround",
    [
      [0.63, 0.167],
      [0.652, 0.18],
      [0.667, 0.219],
      [0.695, 0.236],
      [0.724, 0.232],
      [0.746, 0.216],
      [0.761, 0.159],
      [0.765, 0.11],
      [0.774, 0.087],
      [0.792, 0.077],
    ].reverse(),
    rubber,
    0,
    0,
    0,
    96,
  )
  const weave = label(256, 256, (c, w, h) => {
    c.fillStyle = "#151617"
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 56; i++)
      for (let j = 0; j < 54; j++) {
        c.fillStyle = i % 2 ? "#444748" : "#303134"
        c.fillRect(i * 5, j * 5 + (i % 2) * 2, 3, 3)
      }
  })
  const cap = new T.MeshStandardMaterial({ map: weave, bumpMap: weave, bumpScale: 0.012, roughness: 0.34 })
  const dust = attach(cone, "Woven dust cap", new T.SphereGeometry(0.281, 56, 28), cap, 0, 0.089, 0)
  dust.scale.y = 0.55
  const gasket = attach(basket, "Rubber seal", new T.TorusGeometry(0.821, 0.005, 7, 94), black, 0, 0.088)
  gasket.rotation.x = Math.PI / 2
  const bolts: T.BufferGeometry[] = []
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) * TAU) / 8
    const x = 0.843 * Math.sin(a),
      z = 0.843 * Math.cos(a)
    bolts.push(new T.CylinderGeometry(0.031, 0.034, 0.035, 24).translate(x, 0.089, z))
    const bolt = attach(basket, "Allen key well", new T.CylinderGeometry(0.018, 0.017, 0.003, 6), black, x, 0.108, z)
    bolt.rotation.y = a
  }
  unite(basket, "Socket heads", bolts, solid(0x696e70, 0.325, 0.88))
  return (k: number) => {
    cone.position.y = k * 0.082
    surround.scale.y = 1 + k * 0.26
    surround.position.y = -k * 0.019
  }
}
const model = product(({ object, camera, scene, rim, key, fill }) => {
  object.name = "Cast concrete nearfield monitor"
  const cast = casting(),
    metal = solid(0x313536, 0.28, 0.79)
  const coal = solid(0x272826, 0.64)
  const rubber = solid(0x0c0c0c, 0.72)
  const front = 0.876
  const seam = solid(0x585144, 0.81)
  const recess = solid(0x312e28, 0.92)
  const wall = solid(0x8d8779, 0.91)
  attach(object, "Aggregate core", new T.RoundedBoxGeometry(2.06, 3.09, 1.57, 3, 0.024), cast)
  for (const x of [-0.817, 0.817])
    for (const z of [-0.553, 0.553])
      attach(object, "Isolation foot", new T.CylinderGeometry(0.171, 0.146, 0.079, 32), rubber, x, -1.544, z)
  for (let i = 0; i < 4; i++) {
    const face = part(object, "Formwork face")
    face.rotation.y = (i * Math.PI) / 2
    const w = i % 2 ? front : 1.1265,
      d = i % 2 ? 1.1265 : front
    const outline = new T.Shape()
    outline.moveTo(-w, -1.547)
    outline.lineTo(w, -1.547)
    outline.lineTo(w, 1.547)
    outline.lineTo(-w, 1.547)
    outline.closePath()
    for (const x of [w - 0.196, 0.196 - w])
      for (const y of [-1.355, 1.355]) {
        const hole = new T.Path()
        hole.absarc(x, y, 0.064, 0, TAU, true)
        outline.holes.push(hole)
        const plug = part(face, "Tie hole", x, y, d)
        plug.rotation.x = Math.PI / 2
        spun(
          plug,
          "Inset bevel",
          [
            [0.065, 0],
            [0.054, -0.009],
            [0.051, -0.026],
            [0.05, -0.065],
          ],
          wall,
          0,
          0,
          0,
          32,
        )
        attach(plug, "Blind end", new T.CylinderGeometry(0.051, 0.051, 0.004, 32), recess, 0, -0.061)
      }
    const slab = new T.ShapeGeometry(outline, 16)
    const { position, uv } = slab.attributes
    for (let k = 0; k < position.count; k++)
      uv.setXY(k, 0.5 + position.getX(k) / (2 * w), 0.5 + position.getY(k) / 3.094)
    attach(face, "Poured concrete", slab, cast, 0, 0, d)
    if (i % 2) attach(face, "Mould seam", new T.BoxGeometry(0.005, 3.055, 0.001), seam, 0.415, 0, d)
  }
  const topCast = cast.clone()
  topCast.map = label(768, 768, (c, w, h) => {
    c.drawImage(cast.map!.image as HTMLCanvasElement, 0, 0)
    const light = c.createLinearGradient(0, 0, w, h * 0.23)
    light.addColorStop(0, "#2c261f45")
    light.addColorStop(0.28, "#2c261f50")
    light.addColorStop(0.302, "#fffaed78")
    light.addColorStop(1, "#fffaed40")
    c.fillStyle = light
    c.fillRect(0, 0, w, h)
  })
  for (const y of [1.546, -1.546])
    attach(object, "End grain", new T.BoxGeometry(2.253, 0.002, front * 2), y > 0 ? topCast : cast, 0, y)
  const move = diaphragm(object, solid(0x34363a, 0.55), metal)
  const port = part(object, "Bass reflex slot", 0, -1.331, front)
  attach(port, "Lower ledge", new T.RoundedBoxGeometry(1.339, 0.188, 0.073, 3, 0.018), metal)
  attach(port, "Port", new T.RoundedBoxGeometry(1.295, 0.137, 0.018, 2, 0.008), rubber, 0, 0, 0.035)
  const ribs = Array.from({ length: 19 }, (_, i) =>
    new T.BoxGeometry(0.011, 0.141, 0.034).translate((i - 9) * 0.063, 0, 0.047),
  )
  unite(port, "Damping fins", ribs, coal)
  const top = part(object, "Horn and amplifier", 0, 0.98, front + 0.022)
  attach(top, "Upper bezel", new T.RoundedBoxGeometry(1.756, 0.622, 0.142, 3, 0.026), coal)
  attach(top, "Waveguide", new T.RoundedBoxGeometry(1.053, 0.513, 0.158, 4, 0.056), rubber, -0.308, 0.004, 0.024)
  for (let j = 0; j < 6; j++)
    attach(
      top,
      "Waveguide step",
      new T.RoundedBoxGeometry(0.992 - 0.101 * j, 0.45 - 0.045 * j, 0.014, 2, 0.006),
      j % 2 ? coal : rubber,
      -0.306,
      0.005,
      0.106 + 0.014 * j,
    )
  const tweeter = attach(top, "Silk dome", new T.SphereGeometry(0.129, 43, 21), metal, -0.307, 0.006, 0.158)
  tweeter.scale.z = 0.763
  const card = label(512, 448, () => {})
  const cardMaterial = new T.MeshStandardMaterial({ map: card, roughness: 0.48 })
  attach(top, "Amplifier plaque", new T.PlaneGeometry(0.544, 0.519), cardMaterial, 0.54, 0, 0.074)
  const light = solid(0xff4505, 0.31)
  const bolt = attach(
    top,
    "Latch switch",
    new T.RoundedBoxGeometry(0.139, 0.075, 0.06, 3, 0.012),
    coal,
    0.418,
    -0.15,
    0.095,
  )
  const diode = attach(top, "Signal light", new T.SphereGeometry(0.032, 24, 12), light, 0.711, -0.15, 0.086)
  diode.scale.z = 0.54
  attach(port, "Folded sill", new T.RoundedBoxGeometry(1.324, 0.029, 0.145, 2, 0.006), metal, 0, -0.074, 0.09)
  const motes = 710
  const chip = new T.IcosahedronGeometry(1, 0)
  const vertices = chip.attributes.position
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i),
      y = vertices.getY(i),
      z = vertices.getZ(i)
    const d = 0.89 + 0.31 * Math.sin(x * 6 + y * 31 + z * 25)
    vertices.setXYZ(i, x * d, y * d, z * d)
  }
  chip.computeVertexNormals()
  const chalk = solid(0xfff4de, 0.66)
  chalk.emissive.set(0xffddad)
  const dust = new T.InstancedMesh(chip, chalk, motes)
  dust.frustumCulled = false
  scene.add(dust)
  const seed = (j: number) => {
    const k = Math.sin(718.518 * j + 12.7) * 34237
    return k - Math.floor(k)
  }
  const grains = Array.from({ length: motes }, (_, j) => {
    dust.setColorAt(j, new T.Color().setScalar(0.15 + 0.85 * seed(j + 71)))
    const r = 0.0011 + 0.003 * seed(j + 12) + 0.008 * seed(j + 33) ** 12
    return {
      x: (seed(j) - 0.5) * 1.22,
      z: 0.95 + 0.073 * seed(j + 800),
      v: seed(j + 54),
      r,
      spin: seed(j + 3) * 12 - 6,
      flat: 0.23 + 0.84 * seed(j + 19),
    }
  })
  const m = new T.Object3D()
  const shade = contact(scene, 3.94, 2.49, 0.4)
  shade.position.set(0.34, -1.585, -0.23)
  const shadow = label(512, 448, (c) => {
    c.fillStyle = "#140f0b"
    c.filter = "blur(6px)"
    c.fillRect(60, 64, 391, 318)
    c.globalAlpha = 0.32
    c.filter = "blur(17px)"
    c.fillRect(95, 33, 384, 315)
  })
  attach(
    scene,
    "Cabinet shadow",
    new T.PlaneGeometry(2.91, 2.47),
    new T.MeshBasicMaterial({ map: shadow, transparent: true, depthWrite: false, opacity: 0.95 }),
    0.028,
    -1.584,
    -0.043,
  ).rotation.x = -Math.PI / 2
  const rake = new T.PointLight(0xd3e6ff, 3, 2.11)
  scene.add(rake)
  let previous = ""
  scene.environmentIntensity = 0.375
  fill.intensity = 0.25
  rim.intensity = 0.282
  return (t, p) => {
    const id = p.title + p.ink + p.accent
    if (id !== previous) {
      previous = id
      const c = card.image.getContext("2d")! as CanvasRenderingContext2D
      c.fillStyle = p.accent
      c.fillRect(0, 0, 512, 448)
      c.fillStyle = p.ink
      c.font = "920 153px " + fonts.display
      c.letterSpacing = "-8px"
      c.save()
      c.translate(25, 152)
      const size = Math.min(1, 459 / c.measureText(p.title).width)
      c.scale(size, size)
      c.fillText(p.title, 0, 0)
      c.restore()
      c.fillRect(29, 189, 449, 7)
      for (let j = 0; j <= 18; j++) c.fillRect(31 + 24 * j, 219, 5, j % 3 === 0 ? 37 : 19)
      card.needsUpdate = true
      light.emissive.set(p.accent)
    }
    const punch = hit(t)
    const on = slide(t, 0.139, 0.163)
    light.emissiveIntensity = on * (1.75 + 2.06 * Math.max(0, punch))
    bolt.rotation.x = 0.55 - 0.91 * on
    move(punch)
    const rise = slide(t, 0.024, 0.215),
      pan = reveal(t),
      shove = slide(t, 0.498, 0.601) - slide(t, 0.741, 0.899)
    const turn =
      0.966 - 1.23 * rise + 0.776 * pan + 0.097 * Math.sin(t * TAU) + shove * (0.13 - 0.36 * slide(t, 0.58, 0.765))
    const distance = 2.96 + 1.62 * rise + 2.91 * pan - 4.52 * shove
    camera.position.set(
      Math.sin(turn) * distance,
      2.411 - 0.79 * rise + 0.229 * pan - 2.87 * shove + 0.62 * slide(t, 0.749, 0.916),
      Math.cos(turn) * distance,
    )
    camera.lookAt(0.54 * (1 - rise), 0.81 - 0.865 * rise - 1.09 * shove + punch * 0.017, 0.255 * (1 - pan))
    key.position.set(-6.2 + 2.51 * pan, 4.45, 0.917 + 3.58 * rise)
    key.intensity = 2.282
    rake.position.set(-0.79 + 0.18 * Math.sin(t * 12), 0.23 - 0.88 * shove, 1.39)
    rake.intensity = 0.53 + 0.39 * on + 0.36 * punch
    scene.environmentRotation.y = 0.18 + turn
    let age = 1
    for (const at of beats) if (t >= at) age = t - at
    chalk.emissiveIntensity = 0.012 + 0.39 * shove
    for (let j = 0; j < motes; j++) {
      const { x, z, v, r, spin, flat } = grains[j]
      const u = Math.min(1, age / (0.032 + 0.019 * v))
      const arc = 4 * u * (1 - u)
      const height = (0.064 + 0.84 * v ** 1.7) * (0.94 - 0.63 * Math.abs(x)) * (0.19 + 0.81 * shove)
      m.position.set(x + 0.012 * spin * arc, -1.39 + r * flat + height * arc, z + (0.078 + 0.105 * v) * arc)
      m.rotation.set(spin * arc, Math.round(spin) * u * 2 * Math.PI, spin * arc * 0.4)
      m.scale.set(r * 1.4, r * flat, r * 0.69)
      m.updateMatrix()
      dust.setMatrixAt(j, m.matrix)
    }
    dust.instanceMatrix.needsUpdate = true
  }
})

const motion = piece({
  id: "concrete-speaker",
  name: "Concrete Speaker",
  layer: "Sculptures",
  model,
  description:
    "Power up a brutalist desktop monitor. Its cone pumps in time with eight bass notes, lifting grains of concrete from the port. Print the title on the amplifier badge.",
  tags: ["speaker", "bass", "Brutalism", "concrete", "industrial", "stereo", "three.js", "3D", "model", "GLB"],
  duration: 6.87,
  poster: 0.933,
  defaults: { title: "KELDR", subtitle: "Nearfield monitor", paper: "#cec9bb", ink: "#151412", accent: "#ff4c0b" },
  samples: [
    [0.019, "Rake the casting"],
    [0.165, "Throw the switch"],
    [0.321, "Flex the cone"],
    [0.601, "Feel the bass"],
    [0.696, "Lift the dust"],
    [0.933, "Settle on the cabinet"],
  ],
  cues: [
    { at: 0.011, sound: "brush", pitch: -17, gain: 0.33, length: 0.84, pan: 0.6, endPan: -0.44 },
    { at: 0.139, sound: "switch", pitch: -7, gain: 0.87 },
    { at: 0.15, sound: "latch", pitch: 9, gain: 0.51 },
    { at: 0.175, sound: "static", pitch: -18, gain: 0.29, length: 0.175 },
    ...beats.flatMap((at, i): Cue[] => [
      { at, sound: "kick", pitch: -3 + (i % 4), gain: 0.79, room: 0.08 },
      {
        at: at + 0.009,
        sound: "bass",
        note: bass[i],
        gain: 0.77,
        length: i === 7 ? 1.07 : i % 3 ? 0.364 : 0.528,
        pan: i % 2 ? 0.11 : -0.08,
      },
      { at: at + 0.022, sound: "dust", pitch: -7 + i * 0.46, gain: 0.29, pan: i % 2 ? 0.27 : -0.33, length: 0.221 },
    ]),
    { at: 0.496, sound: "snare", pitch: -7, length: 0.31, gain: 0.5, room: 0.261 },
    { at: 0.722, sound: "snare", pitch: -4, length: 0.264, gain: 0.42 },
    { at: 0.833, sound: "impact", pitch: -12, length: 0.84, gain: 0.45, room: 0.41 },
  ],
  draw(c, t, p) {
    ground(c, "#d8a02c")
    model.draw(c, t, p, { at: 0.933, zoom: 1.12, x: 800, y: 450 })
    set(c, p.title, 80, 846, 56, p.ink, { font: "display", weight: 900, track: -1.5 })
    set(c, p.subtitle, 1520, 846, 24, p.ink, { font: "display", weight: 600, align: "right" })
  },
})
export default motion
