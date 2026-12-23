import { ground, set } from "../shared/studio.ts"
import { slide as step } from "../shared/layout.ts"
import { fonts } from "../shared/fonts.ts"
import { clamp, cover, isStaticImage, mix, range, TAU, type FrameProps, type Motion } from "../shared/frame.ts"
import { T, contact, label, product } from "../shared/product.ts"

type Point = T.Vector3
type Surface = (u: number, v: number) => Point
type V = [number, number, number]
type C = CanvasRenderingContext2D
const { sin, cos, PI, sqrt, abs, pow } = Math
const wave = (u: number) => 0.5 - 0.5 * cos(PI * u)
const bell = (u: number, at: number, width: number) => Math.exp(-(((u - at) / width) ** 2))
const pt = (x: number, y: number, z: number) => new T.Vector3(x, y, z)
function section(root: T.Object3D, name: string) {
  const node = new T.Group()
  node.name = name
  root.add(node)
  return node
}
function add(parent: T.Object3D, name: string, geometry: T.BufferGeometry, mat: T.Material) {
  const mesh = new T.Mesh(geometry, mat)
  mesh.name = name
  parent.add(mesh)
  return mesh
}
function grid(n: number, m: number, fn: Surface, flip = false) {
  const g = new T.BufferGeometry()
  const positions: number[] = [],
    uv: number[] = [],
    indices: number[] = []
  for (let i = 0; i <= n; i++)
    for (let j = 0; j <= m; j++) {
      const u = i / n,
        v = j / m
      const p = fn(u, v)
      positions.push(p.x, p.y, p.z)
      uv.push(u, v)
      if (i === n || j === m) continue
      const a = i * (m + 1) + j,
        b = a + m + 1
      if (flip) indices.push(a, b + 1, b, a, a + 1, b + 1)
      else indices.push(a, b, b + 1, a, b + 1, a + 1)
    }
  g.setAttribute("position", new T.Float32BufferAttribute(positions, 3))
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}
function tube(points: Point[], radius: number, closed = false, n = 0) {
  const line = new T.CatmullRomCurve3(points, closed, "centripetal")
  return new T.TubeGeometry(line, n || Math.max(28, points.length * 2), radius, 9, closed)
}
function follow(path: (u: number) => Point, n: number) {
  return Array.from({ length: n + 1 }, (_, i) => path(i / n))
}
function weld(root: T.Object3D, name: string, g: T.BufferGeometry[], m: T.Material) {
  return add(root, name, T.mergeGeometries(g), m)
}
function grain(kind: "knit" | "suede" | "foam" | "weave") {
  const tex = label(512, 512, (c, w, h) => {
    const bytes = c.createImageData(w, h)
    let seed = 124
    const rnd = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) >>> 9) / 8388608
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const s = rnd()
        const v =
          kind === "knit"
            ? 170 + 52 * s
            : kind === "suede"
              ? 182 + 71 * s
              : kind === "weave"
                ? 66 + 41 * s
                : 231 + 24 * s
        bytes.data.set([v, v, v, 255], (y * w + x) * 4)
      }
    c.putImageData(bytes, 0, 0)
    if (kind === "knit") {
      for (let j = -1; j <= 22; j++)
        for (let i = -1; i <= 18; i++) {
          const x = i * 32 + (j % 2) * 16,
            y = j * 25.6
          c.beginPath()
          c.ellipse(x + 16, y, 5.66, 9.85, 0, 0, TAU)
          c.fillStyle = "#15171e91"
          c.fill()
          for (const side of [-1, 1]) {
            const curve = new Path2D()
            curve.moveTo(x + side * 11, y - 9)
            curve.quadraticCurveTo(x + side * 11, y + 4, x + side * 1, y + 16)
            c.strokeStyle = "#8e8c89"
            c.lineWidth = 10
            c.stroke(curve)
            c.strokeStyle = "#f5f6ef"
            c.lineWidth = 6.7
            c.stroke(curve)
          }
        }
    }
    if (kind === "foam" || kind === "suede") {
      for (let i = 0; i < 1746; i++) {
        c.fillStyle = i % 2 ? "#00000042" : "#ffffff5d"
        c.beginPath()
        c.arc(w * rnd(), h * rnd(), rnd() * 2, 0, TAU)
        c.fill()
      }
    }
    if (kind === "weave") {
      for (let i = 0; i < 16; i++)
        for (let j = 0; j < 16; j++) {
          const x = i * 32,
            y = j * 32
          const horizontal = (i + j) % 2 === 0
          const shadow = c.createLinearGradient(x, y, x + (horizontal ? 32 : 0), y + (horizontal ? 0 : 32))
          shadow.addColorStop(0, "#303949")
          shadow.addColorStop(0.51, "#adb0bb")
          shadow.addColorStop(1, "#43455a")
          c.fillStyle = shadow
          c.fillRect(x, y, 32, 32)
          c.fillStyle = "#101a3186"
          for (let k = 0; k < 8; k++)
            c.fillRect(
              x + (horizontal ? 0 : k * 4),
              y + (horizontal ? k * 4 : 0),
              horizontal ? 32 : 2,
              horizontal ? 2 : 32,
            )
        }
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.anisotropy = 8
  tex.repeat.set(kind === "knit" ? 5.33 : 6.11, kind === "knit" ? 2.05 : 2.47)
  return tex
}
function finishes() {
  const solid = (tone: number, roughness = 0.65, metalness = 0) =>
    new T.MeshStandardMaterial({ color: tone, roughness, metalness, side: T.DoubleSide })
  const textile = (tex: T.Texture, scale: number) => {
    const bump = tex.clone()
    bump.colorSpace = T.NoColorSpace
    return new T.MeshStandardMaterial({
      map: tex,
      bumpMap: bump,
      bumpScale: scale,
      roughness: 0.91,
      side: T.DoubleSide,
    })
  }
  const knit = grain("knit"),
    nap = grain("suede"),
    pores = grain("foam")
  const plate = textile(grain("weave"), 0.196)
  plate.map!.repeat.set(1.42, 0.62)
  plate.bumpMap!.repeat.set(1.42, 0.62)
  plate.bumpScale = 0.026
  plate.roughness = 0.419
  plate.metalness = 0.17
  plate.color.set(0x717f96)
  return {
    knit: textile(knit, 0.32),
    suede: textile(nap, 0.23),
    leather: textile(nap, 0.153),
    lining: textile(knit, 0.29),
    foam: textile(pores, 0.17),
    core: textile(pores, 0.14),
    plate,
    cord: solid(0xd9e7ed, 0.68),
    stitch: solid(0xfffbc6, 0.79),
    dark: solid(0x141c31, 0.52),
    rubber: solid(0x0a1323, 0.718),
    tint: solid(0xf4074a, 0.353),
    foil: solid(0xbac3c3, 0.31, 0.668),
    bright: solid(0xff5d58, 0.463),
    liner: solid(0x39405d, 0.81),
  }
}
type Stock = ReturnType<typeof finishes>

// Each layer follows one rocker, with separate toe spring and heel bevel.
// The last is asymmetric. Its medial side draws inward under the arch.
function floor(u: number) {
  return -1.084 + 0.417 * (1 - step(u, -0.04, 0.224)) + 0.191 * step(u, 0.843, 1) + 0.093 * bell(u, 0.596, 0.119)
}
function deck(u: number) {
  return -0.496 + 0.265 * (1 - step(u, -0.031, 0.183)) + 0.267 * step(u, 0.38, 0.813) + 0.103 * step(u, 0.912, 1)
}
const split = (u: number) =>
  mix(floor(u), deck(u), 0.485) + 0.063 * sin(PI * (u * 3.6 + 0.91)) + 0.039 * bell(u, 0.834, 0.09)
function outline(u: number) {
  const toe = sqrt(Math.max(0, 1 - (1 - clamp(u / 0.218)) ** 2))
  const heel = sqrt(Math.max(0, 1 - (1 - clamp((1 - u) / 0.184)) ** 2))
  return (
    (0.914 + 0.169 * bell(u, 0.296, 0.194) - 0.15 * bell(u, 0.61, 0.124) + 0.029 * bell(u, 0.832, 0.116)) * toe * heel
  )
}
const axis = (u: number) => -0.104 * bell(u, 0.229, 0.194) + 0.072 * bell(u, 0.621, 0.17)
const coordinate = (u: number) => -2.884 + 5.712 * u
function solePoint(
  u: number,
  h: number,
  side: number,
  lower: (u: number) => number,
  upper: (u: number) => number,
  scale: number,
) {
  const x = coordinate(u)
  const y = mix(lower(u), upper(u), h)
  const z = axis(u) + outline(u) * side
  return pt(x * scale, y, z * scale)
}
function layer(
  parent: T.Group,
  name: string,
  material: T.Material,
  lower: (u: number) => number,
  upper: (u: number) => number,
  scale: number,
  roll: number,
) {
  const group = section(parent, name)
  const edge = [
    [-0.864, 0],
    [0.867, 0],
    [0.931, 0.029],
    [0.982, 0.119],
    [1, 0.264],
    [1.002, 0.48],
    [0.998, 0.666],
    [0.986, 0.826],
    [0.967, 0.935],
    [0.93, 1],
    [-0.93, 1],
    [-0.967, 0.935],
    [-0.986, 0.826],
    [-0.998, 0.666],
    [-1.002, 0.48],
    [-1, 0.264],
    [-0.982, 0.119],
    [-0.931, 0.029],
    [-0.864, 0],
  ]
  const body = grid(114, edge.length - 1, (s, v) => {
    const u = wave(s)
    const [k, h] = edge[Math.round(v * (edge.length - 1))]
    const edgeFlex = 1 + roll * sin(PI * h) * (0.65 + 0.29 * sin(37 * u))
    return solePoint(u, h, k * edgeFlex, lower, upper, scale)
  })
  add(group, name + " body", body, material)
  return group
}
function bottom(root: T.Group, m: Stock) {
  const sole = layer(root, "Ground contact", m.rubber, floor, (u) => floor(u) + 0.103, 1, 0.006)
  // Independent blocks leave curved flex grooves across the forefoot.
  const black: T.BufferGeometry[] = [],
    color: T.BufferGeometry[] = []
  for (let i = 0; i < 17; i++) {
    const a = 0.013 + i * 0.0569,
      b = a + 0.045
    for (const side of [-1, 1]) {
      const profile = [
        [0.066, 0],
        [0.912, 0],
        [0.942, 0.036],
        [0.902, 0.058],
        [0.078, 0.058],
        [0.046, 0.036],
        [0.066, 0],
      ]
      const pad = grid(
        8,
        profile.length - 1,
        (s, v) => {
          const [z, h] = profile[Math.round(v * (profile.length - 1))]
          const u = mix(a, b, s) + z * (i < 9 ? 0.015 : -0.014) + 0.0026 * cos(7 * z)
          return pt(coordinate(u), floor(u) - h + 0.005, axis(u) + side * outline(u) * z)
        },
        side > 0,
      )
      if (i < 2 || (i === 4 && side > 0) || i >= 15) color.push(pad)
      else black.push(pad)
    }
  }
  weld(sole, "Chevron tread", black, m.dark)
  weld(sole, "Forefoot and heel bite", color, m.tint)
  const core = layer(root, "Rebound cradle", m.core, (u) => floor(u) + 0.092, split, 1.012, 0.014)
  const carbon = layer(root, "Woven carbon blade", m.plate, split, (u) => split(u) + 0.065, 0.987, 0.007)
  const blade = (carbon.children[0] as T.Mesh).geometry
  const uv = blade.getAttribute("uv"),
    position = blade.getAttribute("position")
  for (let i = 0; i < uv.count; i++) uv.setXY(i, position.getX(i) / 5.7, position.getZ(i) / 2.4)
  for (const side of [-1, 1]) {
    add(
      carbon,
      "Polished edge",
      tube(
        follow((u) => solePoint(wave(u), 0.49, side * 1.01, split, (v) => split(v) + 0.065, 0.987), 102),
        0.012,
      ),
      m.foil,
    )
  }
  const foam = layer(root, "Pebbled foam bed", m.foam, (u) => split(u) + 0.057, deck, 1.003, 0.029)
  for (const side of [-1, 1]) {
    const groove = grid(
      86,
      5,
      (s, v) => {
        const u = 0.068 + 0.889 * s
        const h = 0.342 + 0.077 * sin(4 * PI * u) + v * (0.041 + 0.118 * step(u, 0.483, 0.838))
        return solePoint(u, h, side * 1.016, (u) => floor(u) + 0.092, split, 1.013)
      },
      side < 0,
    )
    add(core, "Compression line", groove, m.dark)
    const flank = grid(
      66,
      4,
      (s, v) => {
        const u = 0.632 + s * 0.334
        const rise = sin(s * PI)
        const h = 0.547 + v * rise * 0.222 - 0.137 * sin(PI * s)
        return solePoint(u, h, side * 1.033, (u) => split(u) + 0.057, deck, 1.003)
      },
      side < 0,
    )
    add(foam, "Reflective heel fin", flank, m.foil)
  }
  return { sole, core, carbon, foam }
}
function roof(u: number) {
  const body = 0.111 + 0.122 * step(u, 0.088, 0.367) + 0.987 * step(u, 0.309, 0.705)
  return body + 0.056 * bell(u, 0.675, 0.067) + 0.055 * step(u, 0.829, 1)
}
const throat = (u: number) => 0.794 * sqrt(Math.max(0, 1 - ((u - 0.801) / 0.174) ** 2))
const base = (u: number) => deck(0.021 + 0.945 * u) - 0.012
// Height and width of a cross section are independent. The sides can
// meet around the toe and heel while leaving a genuine open collar.
function cross(u: number, a: number, offset = 0) {
  const k = pow(Math.max(0, cos(a)), 0.794)
  const cap = outline(u)
  const z = axis(u) + sin(a) * (0.91 * cap * (1 + 0.096 * sin(PI * k)) + offset)
  const toe = sqrt(clamp(u / 0.081))
  const y = base(u) + (roof(u) - base(u)) * k * toe + offset * cos(a)
  const x = -2.741 + 5.27 * u - 0.112 * k * step(u, 0.795, 1) - 0.052 * bell(u, 0.064, 0.07) * sin(PI * k)
  return pt(x, y, z)
}
function flank(u: number, v: number, side: number, lift = 0) {
  const angle = mix(PI / 2, throat(u), v)
  return cross(u, side * angle, lift)
}
function seam(lines: T.BufferGeometry[], point: (u: number) => Point, count: number, r: number) {
  const axis = pt(0, 1, 0)
  for (let i = 0; i < count; i++) {
    const a = point(i / count),
      b = point((i + 0.648) / count)
    const d = b.clone().sub(a)
    if (d.length() < 0.004) continue
    const stick = new T.CylinderGeometry(r, r, d.length(), 6, 1)
    stick.applyQuaternion(new T.Quaternion().setFromUnitVectors(axis, d.normalize()))
    stick.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2)
    lines.push(stick)
  }
}
function upper(root: T.Group, m: Stock) {
  const upper = section(root, "Engineered mesh upper")
  const thread: T.BufferGeometry[] = []
  for (const side of [-1, 1]) {
    const panel = (
      name: string,
      material: T.Material,
      left: number,
      right: number,
      lo: (u: number) => number,
      hi: (u: number) => number,
      lift: number,
      n = 61,
    ) => {
      const geo = grid(
        n,
        13,
        (s, v) => {
          const u = mix(left, right, wave(s))
          return flank(u, mix(lo(u), hi(u), v), side, lift)
        },
        side < 0,
      )
      add(upper, name, geo, material)
    }
    panel(
      "Breathable vamp",
      m.knit,
      0,
      1,
      () => 0,
      () => 1,
      0,
      171,
    )
    const cap = (u: number) => 0.072 + 0.926 * (1 - step(u, 0.041, 0.24)) + 0.142 * bell(u, 0.229, 0.056)
    panel("Suede toe guard", m.suede, 0, 0.354, () => 0, cap, 0.016)
    seam(thread, (u) => flank(0.025 + u * 0.306, cap(0.025 + u * 0.306) - 0.046, side, 0.026), 31, 0.007)
    const heel = (u: number) => 0.174 + 0.604 * step(u, 0.658, 0.956) + 0.042 * sin(20 * u)
    panel("Heel counter", m.leather, 0.588, 1, () => 0, heel, 0.024)
    seam(thread, (u) => flank(0.61 + 0.381 * u, heel(0.61 + 0.381 * u) - 0.042, side, 0.036), 36, 0.007)
    const stripe = (u: number) => 0.161 + 0.479 * step(u, 0.691, 0.991)
    panel("Flared heel clip", m.tint, 0.668, 0.998, (u) => 0.026 + 0.113 * step(u, 0.616, 0.932), stripe, 0.041)
    panel(
      "Reflective piping",
      m.foil,
      0.708,
      0.984,
      (u) => stripe(u) - 0.052,
      (u) => stripe(u) - 0.028,
      0.051,
    )
    panel(
      "Ankle cuff",
      m.lining,
      0.619,
      1,
      (u) => 0.801 - 0.102 * sin(11.3 * u),
      () => 1,
      0.018,
    )
    const low = (u: number) => 0.516 + 0.069 * sin(u * 13.8)
    panel("Stitched eyestay", m.leather, 0.305, 0.65, low, (u) => 0.88 + 0.05 * sin(u * 12), 0.039)
    seam(thread, (u) => flank(0.311 + 0.356 * u, low(0.311 + 0.356 * u) + 0.043, side, 0.052), 34, 0.007)
    const facet = (name: string, points: [number, number][], mat: T.Material) => {
      const [a, b, d] = points
      add(
        upper,
        name,
        grid(22, 12, (u, v) => {
          const s = mix(a[0], mix(b[0], d[0], v), u)
          const h = mix(a[1], mix(b[1], d[1], v), u)
          return flank(s, h, side, 0.059)
        }, side < 0),
        mat,
      )
    }
    facet("Kite nose", [[0.326, 0.161], [0.471, 0.405], [0.537, 0.265]], m.tint)
    facet("Kite fold", [[0.326, 0.161], [0.537, 0.265], [0.486, 0.066]], m.dark)
    facet("Kite wing", [[0.557, 0.272], [0.488, 0.411], [0.667, 0.495]], m.tint)
    facet("Kite reflector", [[0.557, 0.272], [0.667, 0.495], [0.505, 0.074]], m.foil)
    const edge = follow((s) => flank(0.627 + 0.348 * wave(s), 1, side, 0.036), 38)
    add(upper, "Rolled collar", tube(edge, 0.082), m.lining)
    const lining = grid(
      65,
      9,
      (s, v) => {
        const u = 0.627 + 0.348 * wave(s)
        const top = flank(u, 1, side, -0.02)
        const x = top.x + (1 - v) * (1.434 - top.x) * 0.061
        return pt(x, mix(base(u) + 0.14, top.y, v), axis(u) + (top.z - axis(u)) * (0.945 - 0.078 * sin(v * PI)))
      },
      side > 0,
    )
    add(upper, "Heel lining", lining, m.lining)
  }
  add(
    upper,
    "Sock liner",
    grid(64, 9, (s, v) => {
      const u = 0.627 + 0.348 * wave(s)
      const p = flank(u, 1, 1, -0.02)
      return pt(p.x + (1.434 - p.x) * 0.061, base(u) + 0.14, axis(u) + (p.z - axis(u)) * 0.945 * (1 - 2 * v))
    }),
    m.liner,
  )
  add(
    upper,
    "Lasting board",
    grid(88, 9, (u, v) => flank(u, 0, -1).lerp(flank(u, 0, 1), v)),
    m.leather,
  )
  weld(upper, "Lockstitch", thread, m.stitch)
  return upper
}
function print(c: C, value: string, x: number, y: number, size: number, width: number, ink: string, spacing: number) {
  c.save()
  c.font = "840 " + size + "px " + fonts.display
  c.fillStyle = ink
  c.letterSpacing = spacing + "px"
  c.textAlign = "center"
  c.textBaseline = "middle"
  const k = Math.min(1, width / c.measureText(value).width)
  c.translate(x + 0.5 * spacing, y)
  c.scale(k, k)
  c.fillText(value, 0, 0)
  c.restore()
}
function tonguePoint(u: number, v: number, lift = 0) {
  const q = cross(u, v * 0.349, 0.049 + lift)
  q.y += 0.088 * step(u, 0.575, 0.712)
  return q
}
function branding(root: T.Group, m: Stock) {
  const labelGroup = section(root, "Tongue and branding")
  add(
    labelGroup,
    "Padded tongue",
    grid(56, 23, (u, v) => tonguePoint(0.308 + 0.401 * u, (1 - 2 * v) * 1.157)),
    m.lining,
  )
  for (const side of [-1, 1]) {
    const edge = follow((t) => tonguePoint(0.314 + t * 0.395, side * 1.116, 0.001), 42)
    add(labelGroup, "Tongue piping", tube(edge, 0.026), m.leather)
  }
  const rim = follow((t) => tonguePoint(0.709, 1.134 - 2.268 * t, 0.001), 17)
  add(labelGroup, "Tongue binding", tube(rim, 0.035), m.leather)
  const patch = label(512, 312, () => {})
  const face = new T.MeshStandardMaterial({ map: patch, side: T.DoubleSide, roughness: 0.702 })
  add(
    labelGroup,
    "Woven tongue patch",
    grid(14, 18, (u, v) => tonguePoint(0.631 + 0.069 * v, (u * 2 - 1) * 0.856, 0.011)),
    face,
  )
  const pull: Surface = (u, v) => {
    const a = u * PI
    return pt(
      2.291 + 0.368 * sin(a) + 0.138 * u,
      0.853 + 0.287 * cos(a) + 0.139 * sin(a),
      axis(0.978) + 0.219 * (v - 0.5),
    )
  }
  add(labelGroup, "Heel pull loop", grid(26, 4, pull), m.tint)
  for (const edge of [0, 1])
    add(
      labelGroup,
      "Loop welt",
      tube(
        follow((s) => pull(s, edge), 31),
        0.014,
      ),
      m.leather,
    )
  const tape = label(768, 136, () => {})
  const badge = new T.MeshStandardMaterial({ map: tape, roughness: 0.687, side: T.DoubleSide })
  for (const side of [-1, 1]) {
    add(
      labelGroup,
      "Model number",
      grid(
        24,
        8,
        (u, v) => {
          const a = 0.71 + 0.219 * (side > 0 ? u : 1 - u)
          return flank(a, 0.011 + 0.164 * v + 0.077 * step(a, 0.616, 0.932), side, 0.056)
        },
        side < 0,
      ),
      badge,
    )
  }
  return (p: FrameProps) => {
    const c = (patch.image as HTMLCanvasElement).getContext("2d")!
    c.save()
    c.fillStyle = p.accent
    c.fillRect(0, 0, 512, 312)
    if (p.images?.[0]) cover(c, p.images[0], 0, 0, 512, 312)
    else {
      print(c, p.title.toUpperCase(), 256, 112, 138, 442, p.paper, -4)
      print(c, p.subtitle.toUpperCase(), 256, 232, 66, 389, p.ink, 2)
    }
    c.restore()
    patch.needsUpdate = true
    const tab = (tape.image as HTMLCanvasElement).getContext("2d")!
    tab.fillStyle = p.ink
    tab.fillRect(0, 0, 768, 136)
    print(tab, p.title.toUpperCase(), 384, 74, 149, 615, p.paper, 8)
    tape.needsUpdate = true
  }
}
function laces(parent: T.Group, m: Stock) {
  const ties = section(parent, "Lace harness")
  const knotted = section(parent, "Tied ends")
  const at = (i: number) => 0.34 + 0.0463 * i
  const row = (u: number) => 0.684 + 0.026 * cos(11 * u)
  const eyes: T.BufferGeometry[] = [],
    dark: T.BufferGeometry[] = [],
    braid: T.BufferGeometry[] = [],
    cord: T.BufferGeometry[] = []
  function eye(u: number, sign: number) {
    return flank(u, row(u), sign, 0.063)
  }
  function thread(u: number, side: number) {
    const p = eye(u, side)
    const n = p
      .clone()
      .sub(flank(u, row(u), side, 0))
      .normalize()
    return [p.clone().addScaledVector(n, -0.052), p, p.clone().addScaledVector(n, 0.045)]
  }
  const shadows: T.BufferGeometry[] = []
  for (let j = 0; j < 7; j++) {
    for (const side of [-1, 1]) {
      const u = at(j),
        p = eye(u, side)
      const surface = flank(u, row(u), side, 0)
      const normal = p.clone().sub(surface).normalize()
      const aim = new T.Quaternion().setFromUnitVectors(pt(0, 0, 1), normal)
      const outer = new T.TorusGeometry(0.055, 0.015, 8, 26)
      outer.applyQuaternion(aim)
      outer.translate(p.x, p.y, p.z)
      eyes.push(outer)
      dark.push(new T.CircleGeometry(0.051, 24).applyQuaternion(aim).translate(p.x, p.y, p.z))
      if (j === 6) continue
      const run = follow((t) => {
        const value = mix(u, at(j + 1), t)
        const v = 1 - (1 - row(value)) * abs(1 - t * 2)
        const q = flank(value, v, side * (t < 0.5 ? 1 : -1), 0.064)
        q.y += sin(PI * t) * (0.022 + (side < 0 ? 0.079 : 0) + 0.084 * step(value, 0.542, 0.68))
        return q
      }, 22)
      const path = [...thread(u, side), ...run.slice(2, -2), ...thread(at(j + 1), -side).reverse()]
      braid.push(tube(path, 0.034, false, 52))
      shadows.push(
        tube(
          run.map((q) => q.clone().add(pt(0.027, -0.038, -0.018))),
          0.042,
          false,
          24,
        ),
      )
    }
  }
  const bridge = follow((t) => {
    const v = 1 - abs(1 - 2 * t) * (1 - row(at(0)))
    const q = flank(at(0), v, t < 0.5 ? 1 : -1, 0.062)
    q.y += 0.051 * sin(PI * t)
    return q
  }, 24)
  braid.push(tube([...thread(at(0), 1), ...bridge.slice(2, -2), ...thread(at(0), -1).reverse()], 0.033, false, 32))
  weld(ties, "Metal eyelets", eyes, m.foil)
  weld(ties, "Eyelet linings", dark, m.dark)
  weld(ties, "Cross laces", braid, m.cord)
  const knot = pt(0.5, 1.275, 0.033)
  for (const side of [-1, 1]) {
    cord.push(tube([...thread(at(6), side), pt(0.535, 1.214, side * 0.326), knot], 0.04, false, 32))
    cord.push(
      tube(
        [
          knot,
          pt(0.423, 1.349, 0.239 * side),
          pt(0.469, 1.314, 0.592 * side),
          pt(0.626, 1.21, 0.806 * side),
          pt(0.794, 1.198, 0.681 * side),
          pt(0.762, 1.303, 0.428 * side),
          pt(0.665, 1.325, 0.189 * side),
          knot,
        ],
        0.038,
        false,
        32,
      ),
    )
    const loose = [
      knot,
      pt(0.486, 1.279, 0.198 * side),
      pt(0.297, 1.188, 0.448 * side),
      pt(0.224, 1.013, 0.672 * side),
      pt(-0.014, 0.737, 0.786 * side),
      pt(-0.1, 0.576, 0.803 * side),
    ]
    cord.push(tube(loose, 0.037, false, 32))
    add(knotted, "Aglet", tube([loose[5], pt(-0.153, 0.433, 0.816 * side)], 0.04, false, 10), m.bright)
  }
  for (const side of [-1, 1]) {
    shadows.push(
      tube(
        follow((t) => tonguePoint(0.603 + 0.054 * t, side * t, 0.004), 14),
        0.045,
      ),
    )
    shadows.push(
      tube(
        follow((t) => tonguePoint(0.612 - 0.034 * t, side * t, 0.005), 14),
        0.043,
      ),
    )
  }
  weld(
    ties,
    "Lace occlusion",
    shadows,
    new T.MeshBasicMaterial({ color: 0x020315, transparent: true, opacity: 0.48, depthWrite: false }),
  )
  weld(knotted, "Bow", cord, m.cord)
  add(
    knotted,
    "Knot",
    new T.SphereGeometry(0.092, 18, 12).scale(1.18, 0.83, 1.24).translate(knot.x, knot.y, knot.z),
    m.cord,
  )
}
const moves: [number, V, V, number][] = [
  [0, [-3.743, 2.009, 4.159], [-0.743, 0.228, 0.42], 0.067],
  [0.155, [-1.332, 4.92, 2.407], [0.179, 0.787, 0.051], -0.113],
  [0.263, [-1.719, 2.253, 7.27], [0, 0.14, 0.079], 0.093],
  [0.461, [-0.74, 1.41, 9.84], [0, 0.092, 0], 0.043],
  [0.597, [1.284, -1.38, 9.68], [0, 0.015, 0], 0.021],
  [0.722, [0.65, -3.37, 11.86], [0, -0.39, 0.061], 0.028],
  [0.783, [-1.03, -1.75, 9.73], [0, 0.008, 0], -0.02],
  [0.845, [-2.743, 1.632, 7.21], [-0.022, 0.127, 0], 0.056],
  [1, [-0.474, 1.674, 6.49], [0.012, 0.135, 0], 0.027],
]
function pose(camera: T.PerspectiveCamera, t: number) {
  let i = 0
  while (i < moves.length - 2 && t > moves[i + 1][0]) i++
  const a = moves[i],
    b = moves[i + 1],
    u = step(t, a[0], b[0])
  const between = (a: V, b: V) => new T.Vector3(...a).lerp(new T.Vector3(...b), u)
  camera.position.copy(between(a[1], b[1]))
  camera.lookAt(between(a[2], b[2]))
  camera.rotateZ(mix(a[3], b[3], u))
}
const model = product(({ object, scene, camera, key, rim, fill }) => {
  object.name = "Kite · split sole trainer"
  const surface = finishes()
  const { sole, core, carbon, foam } = bottom(object, surface)
  const shell = upper(object, surface)
  const logo = branding(shell, surface)
  laces(shell, surface)
  const edge = new T.PointLight(0xccecff, 0, 3.42)
  const bounce = new T.DirectionalLight(0xcbdfff, 0)
  bounce.position.set(-3, -5, 2)
  scene.add(edge, bounce)
  const shadow = contact(scene, 8.381, 3.643, 0.549)
  shadow.position.y = -1.171
  const pad = contact(scene, 6.602, 2.461, 0.798)
  pad.position.y = -1.161
  key.position.set(-2.44, 4.311, 3.885)
  key.intensity = 1.738
  rim.position.set(3.29, 2.672, -2.55)
  rim.intensity = 2.91
  fill.intensity = 0.476
  scene.environmentIntensity = 0.492
  let signature = "",
    badge: CanvasImageSource | undefined
  return (t, p) => {
    const next = JSON.stringify([p.ink, p.paper, p.accent, p.title, p.subtitle])
    if (signature !== next || badge !== p.images?.[0] || (badge && !isStaticImage(badge))) {
      signature = next
      badge = p.images?.[0]
      surface.knit.color.set(p.paper)
      surface.suede.color.set(p.paper).multiplyScalar(0.671)
      surface.foam.color.set(p.paper)
      surface.cord.color.set(p.paper)
      surface.leather.color.set(p.ink)
      surface.lining.color.set(p.ink)
      surface.dark.color.set(p.ink)
      surface.core.color.set(p.accent)
      surface.tint.color.set(p.accent)
      logo(p)
    }
    // Every opening follows the previous one. Accumulate the four clearances
    // from the road upward, so the thin carbon plate never crosses the foam.
    const gap = (i: number) =>
      step(t, 0.205 + i * 0.044, 0.363 + i * 0.044) - step(t, 0.724 + i * 0.013, 0.811 + i * 0.015)
    const turn = step(t, 0.593, 0.715) - step(t, 0.717, 0.788)
    const a = (0.491 + 0.485 * turn) * gap(0),
      b = (0.536 + 0.133 * turn) * gap(1),
      c = (0.631 + 0.173 * turn) * gap(2),
      d = (0.518 + 0.247 * turn) * gap(3)
    const spring = sin(PI * range(t, 0.856, 0.938))
    const lift = step(t, 0.184, 0.364) - step(t, 0.754, 0.884)
    const base = -0.524 * (a + b + c + d)
    sole.position.y = base
    sole.rotation.x = -0.68 * turn
    sole.position.y -= 1 - cos(sole.rotation.x)
    sole.position.z = sin(sole.rotation.x)
    sole.scale.y = 1 - 0.29 * spring
    sole.position.y -= 0.336 * spring
    core.position.y = base + a - 0.187 * spring
    core.scale.y = 1 - 0.123 * spring
    carbon.position.y = core.position.y + b + 0.06 * spring
    const sweep = step(t, 0.379, 0.724)
    carbon.rotation.x = (-0.292 + 0.159 * sweep) * gap(2)
    carbon.position.z = 0.62 * sin(carbon.rotation.x)
    const fan = 0.47 * gap(3)
    shell.position.x = -fan
    foam.position.x = -fan * 0.5
    core.position.x = fan * 0.5
    sole.position.x = fan
    edge.position.set(-2.81 + 5.61 * sweep, carbon.position.y - 0.22 - 0.81 * sweep, 1.183)
    edge.intensity = 3.1 * gap(2)
    bounce.intensity = 2.6 * turn
    surface.dark.roughness = 0.52 - 0.16 * turn
    foam.position.y = carbon.position.y + c - 0.058 * spring
    foam.scale.y = 1 - 0.143 * spring
    shell.position.y = foam.position.y + d + 0.026 * spring
    object.rotation.z = 0.042 * lift
    object.rotation.y = 0.081 * sin(t * TAU)
    pose(camera, t)
    scene.environmentRotation.y = t * 0.343
    shadow.material.opacity = 0.56 * (1 - lift)
    pad.material.opacity = 0.694 * (1 - lift)
  }
})
const motion: Motion = {
  id: "instant-sole",
  name: "Instant Sole",
  layer: "Sculptures",
  model,
  duration: 7.93,
  poster: 0.63,
  tags: ["three.js", "3D", "model", "GLB", "footwear", "running shoe", "training", "streetwear", "knit", "exploded view"],
  description:
    "Trace the lace harness, separate the foam, carbon blade and segmented tread in flight, then compress the whole stack on landing.",
  defaults: { title: "Kite", subtitle: "S–01", ink: "#151835", paper: "#fff7e4", accent: "#ff244f" },
  media: ["Tongue patch"],
  samples: [
    [0.052, "Feel the knit"],
    [0.155, "Follow the lacing"],
    [0.259, "Lift the upper"],
    [0.486, "Separate the stack"],
    [0.72, "Turn to the tread"],
    [0.895, "Land on foam"],
  ],
  cues: [
    { at: 0.013, sound: "brush", pitch: -6, gain: 0.29, pan: -0.52, endPan: 0.28, length: 0.931 },
    { at: 0.155, sound: "fold", pitch: 2, gain: 0.35, pan: 0.16 },
    { at: 0.224, sound: "impact", gain: 0.44, pitch: -8, room: 0.183 },
    { at: 0.246, sound: "sweep", pitch: -12, length: 1.421, gain: 0.34, pan: -0.34, endPan: 0.25 },
    ...Array.from({ length: 4 }, (_, i) => ({
      at: 0.284 + i * 0.044,
      sound: "pop" as const,
      pitch: 2 * i - 8,
      gain: 0.241 + i * 0.04,
      pan: (i % 2 ? 1 : -1) * 0.23,
    })),
    { at: 0.602, sound: "brush", pitch: 3, length: 0.861, pan: 0.42, endPan: -0.411, gain: 0.32 },
    { at: 0.693, sound: "sweep", pitch: -6, gain: 0.38, length: 1.223 },
    { at: 0.856, sound: "impact", pitch: -5, gain: 0.77, room: 0.32 },
    { at: 0.868, sound: "fold", pitch: -6, gain: 0.59 },
    { at: 0.884, sound: "dust", pitch: 4, length: 0.691, gain: 0.301 },
  ],
  draw(c, t, p) {
    ground(c, "#cfc6e6")
    model.draw(c, t, p, { at: 0.486, zoom: 0.86, x: 800, y: 440 })
    set(c, p.title + " " + p.subtitle, 800, 846, 23, p.ink, { font: "quiet", weight: 500, align: "center" })
  },
}
export default motion
