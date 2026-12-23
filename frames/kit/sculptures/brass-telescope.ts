import { ground, set } from "../shared/studio.ts"
import { TAU, cover, isStaticImage, mix, type Motion, type FrameProps } from "../shared/frame.ts"
import { slide, type Pen as C } from "../shared/layout.ts"
import { fonts } from "../shared/fonts.ts"
import { T, product, label } from "../shared/product.ts"
const { cos, sin, PI, exp, hypot } = Math
const noise = (i: number) => {
  const n = sin(i * 76.318) * 13465
  return n - Math.floor(n)
}
function terrain() {
  const side = 960
  const rock = new Float32Array(side * side)
  for (let step = 128; step >= 1; step /= 2) {
    const f = new Float32Array(((1024 / step) * 1024) / step + 4096),
      pitch = 1024 / step
    for (let j = 0; j < f.length; j++) f[j] = noise(step * 213 + j) - 0.5
    for (let i = 0; i < rock.length; i++) {
      const x = (i % side) / step,
        y = Math.floor(i / side) / step,
        k = Math.floor(x) + Math.floor(y) * pitch,
        u = x % 1,
        v = y % 1
      rock[i] += mix(mix(f[k], f[k + 1], u), mix(f[k + pitch], f[k + pitch + 1], u), v) * step ** 0.66 * 0.74
    }
  }
  for (let j = 0; j < 2134; j++) {
    const x = j ? Math.floor(noise(j * 3) * side) : 492,
      y = j ? Math.floor(noise(j * 7) * side) : 453
    const r = j ? 3 + 68 * noise(31 * j) ** 9 : 236
    if (j && hypot(x - 492, y - 453) < 262 && r > 19) continue
    const size = Math.ceil(r * 1.66)
    for (let u = Math.max(0, x - size); u < Math.min(side, x + size); u++)
      for (let v = Math.max(0, y - size); v < Math.min(side, y + size); v++) {
        const i = v * side + u,
          theta = Math.atan2(v - y, u - x)
        const radius = hypot(u - x, v - y) / r
        const d =
          radius +
          slide(radius, 0.06, 0.63) * (0.021 * sin(13 * theta) + 0.012 * cos(32 * theta) + 0.017 * sin(theta * 6))
        if (d > 1.64) continue
        rock[i] +=
          r *
          (0.114 * exp(-((d - 1) ** 2) * 29) -
            0.213 * (1 - slide(d, 0.51, 0.99)) +
            0.104 * exp(-d * d * 34) * (1 + 0.42 * cos(theta * 3) * slide(radius, 0, 0.14)) +
            0.038 * exp(-((u - x - r * 0.1) ** 2 + (v - y + r * 0.045) ** 2) / (r * r * 0.009)) +
            0.007 * sin(d * 66) * exp(-((d - 0.83) ** 2) * 17))
      }
  }
  const tile = document.createElement("canvas")
  tile.width = tile.height = side
  const c = tile.getContext("2d")!,
    img = c.createImageData(side, side)
  for (let i = side; i < rock.length; i++) {
    const h = rock[i],
      dx = rock[i] - rock[i - 1],
      dy = rock[i] - rock[i - side]
    let light = 1
    for (let j = 2; j < 296 && j < i % side; j += 1 + Math.floor(j / 23)) {
      if (rock[i - j - Math.floor(0.37 * j) * side] > h + j * 0.435) {
        light = 0.16
        break
      }
    }
    const a = 16 + 190 * light * Math.max(0, (0.441 + dx + 0.37 * dy) / hypot(1, dx, dy)) ** 0.65 + noise(i) * 11
    img.data.set([a * 0.967, a * 1.03, a * 1.09 + 12, 255], i * 4)
  }
  c.putImageData(img, 0, 0)
  return tile
}
function writing(c: C, p: FrameProps) {
  c.clearRect(0, 0, 1600, 1600)
  c.save()
  c.translate(800, 800)
  c.fillStyle = p.paper
  c.textAlign = "center"
  c.textBaseline = "middle"
  for (const [text, size, dir] of [
    [p.title, 119, 1],
    [p.subtitle, 76, -1],
  ] as const) {
    c.save()
    const letters = Array.from(text.toUpperCase())
    c.font = (dir > 0 ? "630 " : "510 ") + size + "px " + (dir > 0 ? fonts.display : fonts.sans)
    const widths = letters.map((ch) => c.measureText(ch).width + size * 0.19)
    const span = widths.reduce((x, y) => x + y, 0)
    const r = 632,
      k = Math.min(1, 1340 / Math.max(span, 1))
    c.rotate((-dir * span * k) / r / 2)
    letters.forEach((ch, i) => {
      const a = (dir * widths[i] * k) / r / 2
      c.rotate(a)
      c.save()
      c.translate(0, -dir * r)
      c.scale(k, k)
      c.fillText(ch, 0, 0)
      c.restore()
      c.rotate(a)
    })
    c.restore()
  }
  c.restore()
}
const model = product(({ object, scene, camera, key, rim, fill }) => {
  const metal = (color: string, roughness = 0.31, metalness = 0.92) =>
    new T.MeshStandardMaterial({ color, roughness, metalness })
  const brass = metal("#c39050"),
    gold = metal("#ebbf77", 0.198),
    ebony = metal("#151c26", 0.325, 0.59),
    blue = metal("#164069", 0.22, 0.64),
    black = metal("#04070c", 0.54, 0.19)
  function part(parent: T.Object3D, x: number, y: number, z: number) {
    const g = new T.Group()
    parent.add(g)
    g.position.set(x, y, z)
    return g
  }
  function mount(g: T.Object3D, geo: T.BufferGeometry, mat: T.Material, x: number, y: number, z: number) {
    const m = new T.Mesh(geo, mat)
    g.add(m)
    m.position.set(x, y, z)
    return m
  }
  function drum(parent: T.Object3D, r: number, z: number, length: number, mat: T.Material) {
    return mount(parent, new T.CylinderGeometry(r, r, length, 144).rotateX(PI / 2), mat, 0, 0, z)
  }
  function ring(parent: T.Object3D, r: number, z: number, d: number, mat: T.Material) {
    return mount(parent, new T.TorusGeometry(r, d, 12, 136), mat, 0, 0, z)
  }
  function mill(parent: T.Object3D, r: number, z: number, length: number, n: number, d: number, mat: T.Material) {
    const group = part(parent, 0, 0, z)
    drum(group, r, 0, length, mat)
    const ridges = []
    for (let i = 0; i < n; i++)
      ridges.push(new T.BoxGeometry(((TAU * r) / n) * 0.46, d, length * 0.86).translate(0, r, 0).rotateZ((i * TAU) / n))
    mount(group, T.mergeGeometries(ridges), mat, 0, 0, 0)
    ring(group, r, length * 0.49, d * 0.28, gold)
    ring(group, r, -length * 0.49, d * 0.28, gold)
    return group
  }
  const tube = part(object, 0, 0, 0)
  drum(tube, 1.04, -0.94, 4.9, ebony)
  for (const z of [-3.32, -2.92, -1.61, -1.43, 0.48, 0.68, 1.37]) {
    drum(tube, 1.087, z, 0.118, brass)
    ring(tube, 1.082, z + 0.062, 0.019, gold)
  }
  const rack = part(tube, 0, 0, 0)
  drum(rack, 0.964, 1.44, 1.13, brass)
  for (let j = 0; j < 17; j++) ring(rack, 0.966, 1.28 + j * 0.038, 0.008, ebony)
  const bezel = mill(rack, 1.121, 1.984, 0.331, 168, 0.031, brass)
  drum(rack, 1.093, 2.164, 0.062, ebony)
  ring(rack, 1.065, 2.195, 0.024, gold)
  const print = label(1600, 1600, () => {})
  const maker = new T.MeshBasicMaterial({ map: print, transparent: true, depthWrite: false })
  mount(rack, new T.CircleGeometry(1.1, 144), maker, 0, 0, 2.201)
  ring(rack, 0.757, 2.209, 0.029, brass)
  for (let i = 0; i < 4; i++) {
    const a = (i % 2 ? PI : 0) + (i < 2 ? -0.173 : 0.173)
    const screw = part(rack, 0.905 * cos(a), 0.905 * sin(a), 2.209)
    drum(screw, 0.058, 0, 0.03, gold)
    mount(screw, new T.BoxGeometry(0.102, 0.012, 0.008), ebony, 0, 0, 0.016).rotation.z = i * 1.62
  }
  drum(rack, 0.694, 2.26, 0.18, brass)
  drum(rack, 0.551, 2.48, 0.35, ebony)
  ring(rack, 0.55, 2.56, 0.025, gold)
  const focus = mill(rack, 0.599, 2.691, 0.187, 134, 0.024, brass)
  drum(rack, 0.566, 2.82, 0.083, black)
  ring(rack, 0.48, 2.86, 0.041, gold)
  ring(rack, 0.404, 2.914, 0.005, brass)
  const lens = mount(rack, new T.SphereGeometry(0.456, 80, 32), blue, 0, 0, 2.865)
  lens.scale.z = 0.25
  ring(rack, 0.431, 2.875, 0.029, black)
  const finder = part(tube, 1.595, 0.792, 0)
  for (const z of [-0.16, 1.06]) {
    mount(tube, new T.RoundedBoxGeometry(0.868, 0.353, 0.293, 3, 0.064), brass, 1.106, 0.53, z).rotation.z = 0.431
    drum(finder, 0.666, z, 0.187, brass)
    ring(finder, 0.665, z + 0.086, 0.019, gold)
  }
  drum(finder, 0.603, 0.497, 3.506, ebony)
  drum(finder, 0.674, 2.108, 0.255, brass)
  const adjust = mill(finder, 0.718, 2.322, 0.247, 128, 0.029, ebony)
  drum(finder, 0.679, 2.445, 0.058, brass)
  ring(finder, 0.657, 2.478, 0.022, gold)
  drum(finder, 0.604, 2.476, 0.059, black)
  ring(finder, 0.593, 2.507, 0.01, gold)
  const map = label(960, 960, () => {}),
    glass = new T.MeshBasicMaterial({ map })
  mount(finder, new T.CircleGeometry(0.559, 144), glass, 0, 0, 2.511)
  const base = part(object, 0, -1.32, -0.13)
  const axle = part(base, 0, 0, 0)
  axle.rotation.y = PI / 2
  drum(axle, 0.595, 0, 2.42, ebony)
  for (const side of [-1, 1]) {
    mount(base, new T.RoundedBoxGeometry(0.27, 1.63, 0.791, 3, 0.069), ebony, 1.22 * side, -0.01, 0)
    drum(axle, 0.452, 1.42 * side, 0.328, brass)
    drum(axle, 0.375, 1.63 * side, 0.123, ebony)
  }
  const gear = mill(axle, 0.392, 1.756, 0.216, 36, 0.095, gold)
  drum(axle, 0.26, 1.887, 0.097, ebony)
  drum(axle, 0.136, 1.945, 0.082, gold)
  mount(base, new T.CylinderGeometry(0.61, 0.91, 2, 96), ebony, 0, -1.521, 0)
  const lunar = terrain()
  let last = "",
    source: CanvasImageSource | undefined,
    frame = -1
  key.color.set("#ffe5ae")
  rim.color.set("#7cafff")
  fill.color.set("#a4ccff")
  fill.groundColor.set("#6e504e")
  const point = new T.PointLight("#f9c371", 3, 6)
  scene.add(point)
  return (t, p) => {
    const extend = slide(t, -0.087, 0.332),
      slew = slide(t, -0.028, 0.45),
      push = slide(t, -0.078, 0.482)
    const dive = slide(t, 0.211, 0.71) - 0.935 * slide(t, 0.717, 0.994)
    const sharp = 0.83 * slide(t, 0.207, 0.422) + 0.17 * slide(t, 0.46, 0.632)
    const data = JSON.stringify([p.title, p.subtitle, p.paper])
    if (last !== data) {
      writing((print.image as HTMLCanvasElement).getContext("2d")!, p)
      last = data
      print.needsUpdate = true
    }
    const img = p.images?.[0] ?? lunar
    if (t !== frame || img !== source || (img !== lunar && !isStaticImage(img))) {
      source = img
      frame = t
      const c = (map.image as HTMLCanvasElement).getContext("2d")!
      c.save()
      c.fillStyle = "#081327"
      c.fillRect(0, 0, 960, 960)
      const alignment = slide(t, 0.137, 0.39)
      const offset = 1 - alignment
      const drift = 396 * offset - 64 * (1 - dive)
      if (alignment > 0) {
        c.save()
        c.globalAlpha = Math.sqrt(alignment)
        if (sharp < 1) c.filter = "blur(" + 22 * (1 - sharp) ** 1.28 + "px)"
        cover(c, img, -114 + drift, -114 + 167 * offset, 1188, 1188)
        c.restore()
      }
      const edge = c.createRadialGradient(
        480 + 190 * offset,
        480,
        208 * alignment,
        480 + 190 * offset,
        480,
        490 - 157 * offset,
      )
      edge.addColorStop(0, "#00235100")
      edge.addColorStop(0.77, "#00133342")
      edge.addColorStop(1, "#000619")
      c.fillStyle = edge
      c.fillRect(0, 0, 960, 960)
      c.save()
      c.translate(112 + 359 * push, 327 - 84 * push)
      c.rotate(0.54 - 0.46 * slew)
      c.scale(0.52, 1.15)
      const reflection = c.createRadialGradient(0, 0, 8, 0, 0, 641)
      reflection.addColorStop(0, "#a6daff")
      reflection.addColorStop(0.32, "#5593e6")
      reflection.addColorStop(0.75, "#183f8a9c")
      reflection.addColorStop(1, "#09144700")
      c.globalAlpha = 0.86 * offset + 0.075 * (1 - dive)
      c.fillStyle = reflection
      c.fillRect(-650, -650, 1300, 1300)
      c.restore()
      c.globalAlpha = alignment
      for (let j = 0; j < 4; j++) {
        c.translate(480, 480)
        c.rotate(PI / 2)
        c.translate(-480, -480)
        c.fillStyle = "#d1edffb3"
        c.fillRect(478, 0, 4, 170)
        c.fillRect(453, 93, 54, 3)
      }
      c.restore()
      map.needsUpdate = true
    }
    blue.color.set(p.accent)
    tube.rotation.x = 0.052 + 0.159 * slew
    rack.position.z = -0.556 * (1 - extend)
    focus.rotation.z = extend * 3 + sharp * 2
    adjust.rotation.z = -sharp * 2.3
    gear.rotation.z = extend * 4 + slew * 2
    bezel.rotation.z = extend * 1.78
    camera.position.set(
      mix(5.03 - 4.79 * push, 1.595, dive),
      mix(2.92 - 4.75 * push, -0.152, dive),
      mix(6.35 + 0.627 * push, 4.62, dive),
    )
    camera.lookAt(
      mix(0.406 + 0.195 * push, 1.535 + 0.135 * slide(t, 0.55, 0.806), dive),
      mix(-0.123 - 0.031 * push, 0.249, dive),
      mix(0.167 + 1.95 * push, 2.621, dive),
    )
    camera.fov = 32.5 + 2.51 * push - 7.75 * dive
    key.position.set(-3, 4, 3)
    key.intensity = 1.3
    rim.position.set(-3 + 7 * extend, 3, -2)
    rim.intensity = 3.2 + 3.7 * sin(PI * extend)
    fill.intensity = 0.47
    point.position.set(-2 + 5 * slide(t, 0.542, 0.935), 2.6, 4.47)
    scene.environmentIntensity = 0.55
    scene.environmentRotation.y = 1.82 + 0.95 * extend + t * 0.42
  }
})
const motion: Motion = {
  id: "brass-telescope",
  name: "Brass Telescope",
  layer: "Sculptures",
  duration: 4.82,
  poster: 0.694,
  model,
  description:
    "A brass drawtube extends beneath the observatory dome. Turn the knurled collar until the central peak of a lunar crater resolves in the finder.",
  tags: ["astronomy", "brass", "lens", "telescope", "night", "moon", "three.js", "GLB"],
  defaults: { title: "Selvane", subtitle: "Lunar observatory", ink: "#081632", paper: "#ffe4a1", accent: "#254f8a" },
  media: ["Observation target"],
  samples: [
    [0.018, "Extend the rack"],
    [0.175, "Catch the light"],
    [0.341, "Turn the wheel"],
    [0.515, "Find the rim"],
    [0.68, "Resolve the peak"],
    [0.981, "Read the collar"],
  ],
  cues: [
    { at: 0.003, sound: "motor", length: 1.85, gain: 0.24, pitch: -8 },
    ...Array.from({ length: 19 }, (_, i) => ({
      at: 0.012 + 0.017 * i,
      sound: "gear" as const,
      gain: 0.18,
      pitch: (i % 3) - 7,
    })),
    { at: 0.332, sound: "latch", gain: 0.47 },
    { at: 0.482, sound: "brush", gain: 0.32, length: 0.96 },
    { at: 0.632, sound: "switch", pitch: -5, gain: 0.41 },
    { at: 0.756, sound: "glass", gain: 0.26, pitch: -8, room: 0.6 },
  ],
  draw(c, t, p) {
    ground(c, "#b9c9cc")
    model.draw(c, t, p, { at: 0.02, zoom: 0.8, x: 860, y: 450 })
    set(c, p.title, 100, 118, 34, p.ink, { font: "fell" })
    set(c, p.subtitle, 100, 148, 23, p.ink, { font: "fell", italic: true })
  },
}
export default motion
