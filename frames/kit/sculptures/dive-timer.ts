import { blend, ground, set } from "../shared/studio.ts"
import { clamp, cover, isStaticImage, mix, range, smooth, TAU, type FrameProps, type Motion } from "../shared/frame.ts"
import { T, label, product } from "../shared/product.ts"

// Local +Z is the crystal normal. +Y points at 12, +X at the crown.
// Keeping one coordinate system for all assemblies also makes a frozen
// GLB useful on its own. Nothing here needs a WebGL context at import.
type Metal = T.MeshStandardMaterial
type C = CanvasRenderingContext2D
type V = [number, number, number]
const { sin, cos, PI, abs } = Math
const step = (t: number, a: number, b: number) => smooth(range(t, a, b))
const minute = TAU / 60
const stops = 28
const windStart = 0.255,
  windEnd = 0.356
const firstClick = 0.477,
  lastClick = 0.68

function part(parent: T.Object3D, name: string, x = 0, y = 0, z = 0) {
  const node = new T.Group()
  node.position.set(x, y, z)
  node.name = name
  parent.add(node)
  return node
}
function mesh(parent: T.Object3D, name: string, geo: T.BufferGeometry, mat: T.Material, x = 0, y = 0, z = 0) {
  const node = new T.Mesh(geo, mat)
  node.name = name
  node.position.set(x, y, z)
  parent.add(node)
  return node
}
function round(w: number, h: number, d: number, r: number) {
  return new T.RoundedBoxGeometry(w, h, d, 2, r)
}
function lathe(parent: T.Object3D, name: string, points: number[][], mat: T.Material, resolution = 144) {
  const g = new T.LatheGeometry(
    points.map(([r, z]) => new T.Vector2(r, z)),
    resolution,
  )
  g.rotateX(PI / 2)
  return mesh(parent, name, g, mat)
}
function barrel(r: number, height: number, sides = 64) {
  return new T.CylinderGeometry(r, r, height, sides).rotateX(PI / 2)
}
function hoop(parent: T.Object3D, name: string, r: number, thickness: number, z: number, material: T.Material) {
  return mesh(parent, name, new T.TorusGeometry(r, thickness, 12, r > 0.9 ? 152 : 56), material, 0, 0, z)
}
function joined(parts: T.BufferGeometry[]) {
  return T.mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)))
}
function bevel(points: number[][], depth: number, radius: number) {
  const shape = new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)))
  const g = new T.ExtrudeGeometry(shape, {
    depth,
    steps: 1,
    bevelSegments: 2,
    bevelSize: radius,
    bevelThickness: radius,
  })
  return g.translate(0, 0, -depth * 0.5)
}

// Mill the flutes into a single mesh instead of distributing a ring of
// separate boxes. The paired shoulders and tiny flat lands catch the light.
function fluted(r: number, height: number, count: number, depth: number) {
  const facets: number[] = []
  const uvs: number[] = []
  const teeth = [0, 0.12, 0.31, 0.7, 0.89, 1]
  const cut = [1, 1, 0, 0, 1, 1]
  const band = [
    [-0.5, 0.79, 0],
    [-0.41, 0.17, 0.86],
    [-0.325, 0, 1],
    [0.364, 0, 1],
    [0.459, 0.12, 0.73],
    [0.5, 0.84, 0],
  ]
  function point(i: number, j: number, k: number) {
    const u = (i + teeth[j]) / count
    const [y, lip, extent] = band[k]
    const radius = r - depth * (lip + extent * cut[j])
    facets.push(cos(u * TAU) * radius, sin(u * TAU) * radius, height * y)
    uvs.push(u, y + 0.5)
  }
  for (let i = 0; i < count; i++) {
    for (let j = 1; j < teeth.length; j++) {
      for (let k = 1; k < band.length; k++) {
        point(i, j - 1, k - 1)
        point(i, j, k - 1)
        point(i, j, k)
        point(i, j - 1, k - 1)
        point(i, j, k)
        point(i, j - 1, k)
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute("position", new T.Float32BufferAttribute(facets, 3))
  g.setAttribute("uv", new T.Float32BufferAttribute(uvs, 2))
  g.computeVertexNormals()
  return g
}
function alloy() {
  // A continuous fine grain breaks the soft-box reflections on each face.
  const strokes = label(512, 512, (c, w, h) => {
    const pixels = c.createImageData(w, h)
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const wave = sin(57.741 * x + sin(y * 0.039 + 4.91 * x)) * 0.44 + sin(163.78 * x + sin(y * 0.26)) * 0.16
        const gray = 167 + 61 * wave + 19 * cos(x * 45.21 + y * 8.74)
        pixels.data.set([gray, gray, gray, 255], 4 * (x + y * w))
      }
    c.putImageData(pixels, 0, 0)
  })
  strokes.colorSpace = T.NoColorSpace
  strokes.wrapS = strokes.wrapT = T.RepeatWrapping
  const solid = (color: number, roughness: number, metalness = 1) =>
    new T.MeshStandardMaterial({ color, roughness, metalness })
  const satin = new T.MeshStandardMaterial({
    color: 0x90a2bc,
    metalness: 0.975,
    roughness: 0.423,
    roughnessMap: strokes,
  })
  const pewter = new T.MeshStandardMaterial({
    color: 0x667891,
    metalness: 0.962,
    roughness: 0.468,
    roughnessMap: strokes,
  })
  const polished = solid(0xcdddef, 0.121)
  const rhodium = solid(0xe4f1ff, 0.164, 0.92)
  const graphite = solid(0x263342, 0.33, 0.86)
  const seal = solid(0x060a13, 0.56, 0.155)
  const dial = solid(0x092338, 0.34, 0.26)
  const lume = solid(0xe6fcf1, 0.332, 0.18)
  const lime = solid(0xe1ff4a, 0.34, 0.22)
  return { satin, pewter, polished, rhodium, graphite, seal, dial, lume, lime }
}
type Finishes = ReturnType<typeof alloy>

function type(c: C, value: string, y: number, size: number, width: number, color: string, spacing = 0, weight = 700) {
  c.save()
  c.fillStyle = color
  c.font = weight + " " + size + 'px "Geist Variable", Arial, sans-serif'
  c.textAlign = "center"
  c.textBaseline = "middle"
  c.letterSpacing = spacing + "px"
  c.fillText(value, spacing * 0.5, y, width)
  c.restore()
}
function circle(c: C, x: number, y: number, r: number, dye: string) {
  c.fillStyle = dye
  c.beginPath()
  c.arc(x, y, r, 0, TAU)
  c.fill()
}
function mark(c: C, r: number, dye: string) {
  c.save()
  c.scale(r / 100, r / 100)
  c.fillStyle = dye
  c.fill(
    new Path2D("M-98 -43L0 0L98 -43L98 -15L0 29L-98 -15ZM-98 2L0 45L98 2V30L0 76L-98 30ZM-43 -37L0 -78L43 -37L0 -17Z"),
  )
  c.restore()
}
function stamp(size: number, bg: string, fg: string) {
  return label(size, size, (c, w, h) => {
    c.fillStyle = bg
    c.fillRect(0, 0, w, h)
    c.translate(w / 2, h / 2)
    mark(c, w * 0.38, fg)
  })
}
function dialArt(c: C, p: FrameProps) {
  c.save()
  c.translate(1024, 1024)
  const sunburst = c.createRadialGradient(-96, -146, 26, 0, 0, 1024)
  sunburst.addColorStop(0, "#0f8ebe")
  sunburst.addColorStop(0.383, "#074e84")
  sunburst.addColorStop(0.84, p.ink)
  sunburst.addColorStop(1, "#030611")
  c.fillStyle = sunburst
  c.fillRect(-1024, -1024, 2048, 2048)
  c.save()
  for (let i = 0; i < 6201; i++) {
    const shine = 0.17 + 0.141 * cos((6 * i * TAU) / 6201) + 0.044 * sin((9 * i * TAU) / 6201)
    c.strokeStyle = i % 2 ? "#031827" : "#aef2ff"
    c.globalAlpha = shine * (0.2 + 0.51 * abs(sin(i * 132.793)))
    c.lineWidth = 1 + 2.2 * abs(sin(136.321 * i))
    c.beginPath()
    c.moveTo(0, -10 - 63 * cos(i * 92.516))
    c.lineTo(0, -1025)
    c.stroke()
    c.rotate(TAU / 6201)
  }
  c.restore()
  c.save()
  for (let i = 0; i < 300; i++) {
    const major = i % 5 === 0
    const w = major ? 8 : 3.24
    c.fillStyle = i % 25 === 0 ? p.accent : major ? p.paper : p.paper + "99"
    c.fillRect(-w / 2, -994, w, major ? 37 : 13)
    c.rotate(TAU / 300)
  }
  c.restore()
  c.strokeStyle = p.paper + "83"
  c.lineWidth = 2
  c.beginPath()
  c.arc(0, 0, 949, 0, TAU)
  c.stroke()
  c.save()
  c.translate(0, -552)
  const emblem = p.images?.[0]
  if (emblem) {
    c.beginPath()
    c.arc(0, 0, 107, 0, TAU)
    c.clip()
    cover(c, emblem, -107, -107, 214, 214)
  } else mark(c, 99, p.paper)
  c.restore()
  type(c, p.title.toUpperCase(), -372, 104, 758, p.paper, 14, 785)
  type(c, "AUTOMATIC", 363, 56, 531, p.paper, 11, 640)
  type(c, p.subtitle.toUpperCase(), 467, 73, 476, p.accent, 4, 710)
  c.fillStyle = p.accent
  c.fillRect(-98, 550, 196, 6)
  c.restore()
}
function bezelArt(c: C, p: FrameProps) {
  c.save()
  c.translate(1024, 1024)
  c.fillStyle = "#080f1b"
  c.fillRect(-1024, -1024, 2048, 2048)
  const edge = c.createRadialGradient(0, 0, 834, 0, 0, 1024)
  edge.addColorStop(0, "#020812")
  edge.addColorStop(0.23, p.ink + "96")
  edge.addColorStop(0.868, p.ink + "63")
  edge.addColorStop(1, "#020813")
  c.fillStyle = edge
  c.fillRect(-1024, -1024, 2048, 2048)
  for (let i = 0; i < 60; i++) {
    if (i === 0) {
      c.fillStyle = p.paper
      c.fill(new Path2D("M-65 -1005H65L0 -870Z"))
      circle(c, 0, -964, 24, p.ink)
      circle(c, 0, -964, 18, p.accent)
    } else if (i % 10 === 0) type(c, String(i), -939, 101, 155, p.paper, -3, 790)
    else if (i % 5 === 0) {
      c.fillStyle = p.paper
      c.fillRect(-15, -989, 30, 96)
    } else if (i < 15) {
      c.fillStyle = p.accent
      c.fillRect(-7, -991, 14, 65)
    } else circle(c, 0, -965, 10, p.paper)
    c.rotate(minute)
  }
  c.restore()
}
function printFace(material: Metal, side: number, draw: (ctx: C, p: FrameProps) => void) {
  const art = label(side, side, () => {})
  art.anisotropy = 8
  material.map = art
  material.color.set(0xffffff)
  material.emissive.set(0xffffff)
  material.emissiveMap = art
  return (p: FrameProps) => {
    const ctx = (art.image as HTMLCanvasElement).getContext("2d")!
    draw(ctx, p)
    art.needsUpdate = true
  }
}

function housing(root: T.Group, m: Finishes) {
  const casework = part(root, "Grade 5 titanium case")
  lathe(
    casework,
    "Brushed midcase",
    [
      [0, -0.292],
      [1.29, -0.292],
      [1.385, -0.264],
      [1.452, -0.194],
      [1.452, 0.102],
      [1.376, 0.166],
      [0, 0.166],
    ],
    m.satin,
  )
  lathe(
    casework,
    "Lower polished chamfer",
    [
      [1.294, -0.294],
      [1.386, -0.266],
      [1.455, -0.196],
      [1.454, -0.18],
    ],
    m.polished,
  )
  lathe(
    casework,
    "Upper polished chamfer",
    [
      [1.455, 0.065],
      [1.455, 0.103],
      [1.376, 0.17],
      [1.329, 0.171],
    ],
    m.polished,
  )
  lathe(
    casework,
    "Threaded back",
    [
      [0, -0.419],
      [1.011, -0.419],
      [1.104, -0.411],
      [1.188, -0.367],
      [1.237, -0.364],
      [1.284, -0.31],
      [1.285, -0.286],
    ],
    m.pewter,
  )
  hoop(casework, "Case back seal", 1.168, 0.016, -0.37, m.seal)
  hoop(casework, "Engraved back lip", 1.087, 0.021, -0.41, m.rhodium)
  const logo = stamp(256, "#52657c", "#bdcdd5")
  const insert = new T.MeshStandardMaterial({ map: logo, metalness: 0.67, roughness: 0.38 })
  mesh(casework, "Maker’s seal", new T.CircleGeometry(0.712, 88).rotateY(PI), insert, 0, 0, -0.421)
  for (let i = 0; i < 6; i++) {
    const notch = round(0.163, 0.069, 0.041, 0.014)
      .translate(0, 1.236, -0.36)
      .rotateZ((i * TAU) / 6)
    mesh(casework, "Opener seat " + (i + 1), notch, m.graphite)
  }
  const axes = new T.Matrix4().makeBasis(new T.Vector3(0, 1, 0), new T.Vector3(0, 0, 1), new T.Vector3(1, 0, 0))
  // The lug sweeps downward in profile, then tapers and flares into the
  // midcase. The polished side facet follows the spring-bar hole.
  for (const side of [-1, 1]) {
    const pair = part(casework, side === 1 ? "North horns" : "South horns")
    pair.rotation.z = side === 1 ? 0 : PI
    for (const sign of [-1, 1]) {
      const profile = [
        [0.822, -0.238],
        [1.224, -0.288],
        [1.611, -0.303],
        [1.724, -0.238],
        [1.712, -0.109],
        [1.568, 0.023],
        [1.21, 0.125],
        [0.891, 0.119],
      ]
      const lug = bevel(profile, 0.226, 0.041).applyMatrix4(axes)
      const positions = lug.getAttribute("position")
      for (let i = 0; i < positions.count; i++) {
        const y = positions.getY(i)
        const x = positions.getX(i)
        positions.setX(i, 0.916 * sign + x + (x * 1.39 + sign * 0.172) * Math.max(0, 1.61 - y))
      }
      lug.computeVertexNormals()
      mesh(pair, "Swept lug", lug, m.satin)
      const facet = bevel(
        [
          [1.011, 0.091],
          [1.242, 0.086],
          [1.544, -0.007],
          [1.706, -0.148],
          [1.58, 0.022],
          [1.239, 0.13],
        ],
        0.042,
        0.009,
      ).applyMatrix4(axes)
      const pos = facet.getAttribute("position")
      for (let i = 0; i < pos.count; i++) {
        const y = pos.getY(i)
        pos.setX(i, (1.052 + 0.35 * Math.max(0, 1.61 - y)) * sign + pos.getX(i))
      }
      facet.computeVertexNormals()
      mesh(pair, "Mirror bevel", facet, m.polished)
      mesh(pair, "Drilled lug", barrel(0.069, 0.013).rotateY(PI / 2), m.graphite, sign * 1.096, 1.544, -0.145)
      mesh(pair, "Spring bar pin", barrel(0.039, 0.022).rotateY(PI / 2), m.polished, sign * 1.096, 1.544, -0.145)
    }
    mesh(pair, "Spring bar", barrel(0.05, 1.802, 28).rotateY(PI / 2), m.pewter, 0, 1.544, -0.145)
    const seat = round(1.53, 0.564, 0.314, 0.065)
    mesh(pair, "Fitted end link", seat, m.pewter, 0, 1.353, -0.079)
    mesh(pair, "Center facet", round(0.596, 0.395, 0.14, 0.039), m.satin, 0, 1.381, 0.043)
  }
  hoop(casework, "Bezel gasket", 1.372, 0.041, 0.168, m.seal)
  lathe(
    casework,
    "Bezel race",
    [
      [1.289, 0.12],
      [1.368, 0.147],
      [1.371, 0.265],
      [1.203, 0.263],
      [1.203, 0.157],
    ],
    m.graphite,
  )
}
const stride = 0.416,
  links = 14
function bracelet(root: T.Group, m: Finishes) {
  const band = part(root, "Double folding bracelet")
  const sample = new T.Group()
  // Alternating inner and outer knuckles overlap across the pivot. All
  // links reuse these geometries, including in a glTF export.
  const edge: T.BufferGeometry[] = [],
    facets: T.BufferGeometry[] = [],
    collars: T.BufferGeometry[] = []
  for (const side of [-1, 1]) {
    edge.push(round(0.368, 0.404, 0.274, 0.056).translate(0.54 * side, 0, -0.012))
    facets.push(round(0.061, 0.365, 0.263, 0.022).translate(0.334 * side, 0, 0.011))
    collars.push(
      barrel(0.056, 0.037, 20)
        .rotateY(PI / 2)
        .translate(side * 0.717, 0, -0.017),
    )
  }
  mesh(sample, "Outer knuckles", joined(edge), m.satin)
  mesh(sample, "Polished shoulders", joined(facets), m.polished)
  mesh(sample, "Pivot caps", joined(collars), m.graphite)
  mesh(sample, "Center plate", round(0.596, 0.398, 0.278, 0.044), m.pewter, 0, 0.186, 0.036)
  mesh(sample, "Pin", barrel(0.077, 1.243, 16).rotateY(PI / 2), m.pewter, 0, 0, -0.018)
  const chains = [1, -1].map((sign) => {
    const chain = part(band, sign > 0 ? "Twelve o’clock chain" : "Six o’clock chain")
    chain.rotation.z = sign > 0 ? 0 : PI
    return Array.from({ length: links }, (_, i) => {
      const link = sample.clone()
      link.name = "Link " + (i + 1).toString().padStart(2, "0")
      link.scale.x = mix(1.024, 0.892, Math.min(1, i / 7))
      chain.add(link)
      return link
    })
  })
  const clasp = part(band, "Safety clasp")
  const body = round(1.374, 1.784, 0.374, 0.095)
  mesh(clasp, "Foldover shell", body, m.satin)
  mesh(clasp, "Outer brushed inset", round(1.087, 1.504, 0.058, 0.025), m.pewter, 0, 0.031, -0.185)
  mesh(clasp, "Clasp hinge", barrel(0.084, 1.371, 32).rotateY(PI / 2), m.polished, 0, -0.784, 0.157)
  mesh(clasp, "Inner relief", round(1.048, 1.3, 0.048, 0.022), m.graphite, 0, -0.047, 0.184)
  mesh(clasp, "Locking leaf", round(0.989, 1.24, 0.062, 0.023), m.pewter, 0, -0.062, 0.197)
  for (const sign of [-1, 1]) {
    mesh(clasp, "Fine adjustment rail", round(0.081, 1.1, 0.027, 0.012), m.satin, 0.352 * sign, -0.05, 0.232)
    for (let i = 0; i < 5; i++)
      mesh(clasp, "Micro detent", barrel(0.03, 0.016, 16), m.graphite, 0.35 * sign, -0.47 + 0.19 * i, 0.242)
  }
  mesh(clasp, "Release tab", round(1.453, 0.297, 0.297, 0.063), m.polished, 0, 0.614, -0.087)
  const inlay = new T.MeshStandardMaterial({ map: stamp(192, "#60738b", "#d3e3eb"), metalness: 0.71, roughness: 0.37 })
  mesh(clasp, "Signature", new T.PlaneGeometry(0.513, 0.513).rotateY(PI), inlay, 0, -0.11, -0.217)
  mesh(clasp, "Assembly stamp", new T.CircleGeometry(0.214, 48), inlay, 0, -0.068, 0.23)
  for (const sign of [-1, 1]) {
    mesh(clasp, "Push button", round(0.181, 0.541, 0.216, 0.054), m.graphite, 0.682 * sign, -0.095, -0.03)
  }
  return (t: number) => {
    const curl = step(t, 0.013, 0.184)
    let finalY = 0,
      finalZ = 0
    for (const [side, chain] of chains.entries()) {
      let y = 1.544,
        z = -0.145
      for (let i = 0; i < links; i++) {
        const theta = 0.37 + 2.76 * (i / (links - 1)) * mix(0.67 + 0.021 * side, 1, curl)
        const dy = stride * cos(theta),
          dz = -stride * sin(theta)
        const link = chain[i]
        link.position.set(0, y + dy * 0.5, z + dz * 0.5)
        link.rotation.x = -theta
        y += dy
        z += dz
      }
      finalY = y
      finalZ = z
    }
    const a = mix(1.06, 0, step(t, 0.059, 0.181))
    clasp.rotation.x = a
    clasp.position.set(0, -finalY + 0.844 * cos(a), finalZ + 0.844 * sin(a))
  }
}

function winder(root: T.Group, m: Finishes) {
  const bridge = part(root, "Waterproof winding assembly")
  const axle = part(bridge, "Screw-down crown", 1.58, 0, -0.013)
  axle.rotation.y = PI / 2
  lathe(
    axle,
    "Machined core",
    [
      [0, -0.36],
      [0.083, -0.36],
      [0.083, -0.16],
      [0.182, -0.15],
      [0.217, -0.118],
      [0.217, 0.086],
      [0.193, 0.115],
      [0, 0.115],
    ],
    m.polished,
    80,
  )
  mesh(axle, "Diamond knurl", fluted(0.245, 0.212, 38, 0.026), m.satin, 0, 0, -0.017)
  hoop(axle, "Screw-down collar", 0.199, 0.017, 0.097, m.polished)
  mesh(axle, "Enamel crown seal", new T.CircleGeometry(0.181, 64), m.dial.clone(), 0, 0, 0.118)
  const badge = joined([
    bevel(
      [
        [-0.056, 0.039],
        [0, 0.092],
        [0.056, 0.039],
        [0, 0.015],
      ],
      0.006,
      0.003,
    ),
    ...[0, -0.054].map((y) =>
      bevel(
        [
          [-0.113, 0.051],
          [0, 0],
          [0.113, 0.051],
          [0.113, 0.025],
          [0, -0.027],
          [-0.113, 0.025],
        ],
        0.006,
        0.003,
      ).translate(0, y, 0),
    ),
  ])
  mesh(axle, "Relief insignia", badge, m.rhodium, 0, 0, 0.13)
  hoop(axle, "Polished medallion rim", 0.16, 0.005, 0.121, m.polished)
  hoop(axle, "Pressure gasket", 0.108, 0.024, -0.179, m.seal)
  const pins: T.BufferGeometry[] = []
  for (const side of [-1, 1]) {
    const lug = bevel(
      [
        [1.293, 0.288],
        [1.808, 0.288],
        [1.92, 0.374],
        [1.867, 0.48],
        [1.277, 0.622],
      ],
      0.231,
      0.039,
    )
    if (side === -1) lug.rotateX(PI)
    mesh(bridge, "Guard shoulder", lug, m.pewter, 0, 0, -0.048)
    const stripe = round(0.288, 0.057, 0.027, 0.012).rotateZ(-side * 0.194)
    mesh(bridge, "Shoulder inset", stripe, m.graphite, 1.629, 0.404 * side, 0.106)
    mesh(
      bridge,
      "Inset polished line",
      round(0.249, 0.016, 0.012, 0.006).rotateZ(-side * 0.194),
      m.polished,
      1.631,
      0.399 * side,
      0.122,
    )
    pins.push(barrel(0.061, 0.328, 32).translate(1.808, side * 0.39, -0.04))
  }
  mesh(bridge, "Hinge and latch pins", joined(pins), m.polished)
  const lever = part(bridge, "Hinged crown protector", 1.808, 0.39, -0.048)
  const arch = bevel(
    [
      [-0.038, 0.038],
      [0.063, 0.069],
      [0.153, -0.067],
      [0.19, -0.388],
      [0.156, -0.7],
      [0.07, -0.832],
      [-0.04, -0.818],
      [0.023, -0.697],
      [0.054, -0.39],
      [0.021, -0.116],
    ],
    0.149,
    0.026,
  )
  mesh(lever, "Safety bridge", arch, m.satin)
  mesh(lever, "Lock stripe", round(0.052, 0.287, 0.209, 0.023), m.lime, 0.158, -0.389, 0)
  mesh(lever, "Pivot barrel", barrel(0.085, 0.357, 48), m.polished)
  mesh(lever, "Pivot cap", barrel(0.051, 0.367, 32), m.graphite)
  mesh(lever, "Pivot slot", round(0.068, 0.014, 0.012, 0.003), m.satin, 0, 0, 0.184)
  mesh(bridge, "Latch socket", barrel(0.055, 0.032, 38), m.graphite, 1.808, -0.39, 0.118)
  mesh(bridge, "Latch screw", round(0.056, 0.013, 0.009, 0.003).rotateZ(-0.649), m.polished, 1.808, -0.39, 0.136)
  return (t: number) => {
    const lift = step(t, 0.173, 0.246) - step(t, 0.375, 0.423)
    const stem = step(t, 0.221, 0.255) - step(t, 0.347, 0.377)
    lever.rotation.z = lift * 1.431
    axle.position.x = 1.579 + 0.195 * stem
    axle.rotation.order = "YXZ"
    axle.rotation.z = -TAU * 2 * step(t, windStart, windEnd)
  }
}

function timer(root: T.Group, m: Finishes) {
  const ring = part(root, "120-click timing bezel")
  lathe(
    ring,
    "Machined carrier",
    [
      [1.205, 0.189],
      [1.433, 0.189],
      [1.484, 0.224],
      [1.484, 0.382],
      [1.433, 0.426],
      [1.206, 0.426],
      [1.205, 0.189],
    ],
    m.pewter,
    192,
  )
  mesh(ring, "Ninety-six grip flutes", fluted(1.527, 0.193, 96, 0.041), m.satin, 0, 0, 0.3)
  lathe(
    ring,
    "Polished outer edge",
    [
      [1.49, 0.392],
      [1.486, 0.409],
      [1.437, 0.436],
      [1.412, 0.436],
    ],
    m.polished,
  )
  lathe(
    ring,
    "Inner reveal",
    [
      [1.223, 0.426],
      [1.189, 0.44],
      [1.172, 0.411],
      [1.175, 0.336],
    ],
    m.rhodium,
  )
  const ceramic = new T.MeshStandardMaterial({ roughness: 0.198, metalness: 0.193 })
  const print = printFace(ceramic, 2048, bezelArt)
  mesh(ring, "Ceramic minute scale", new T.RingGeometry(1.2, 1.438, 192), ceramic, 0, 0, 0.431)
  hoop(ring, "Zero pip collar", 0.033, 0.006, 0.443, m.polished).position.y = 1.352
  mesh(ring, "Zero pip", new T.SphereGeometry(0.026, 24, 12), m.lime, 0, 1.352, 0.437)
  // A diver's scale turns only counterclockwise. Each ratchet settles
  // before the next tooth, leaving the pip at exactly ten minutes.
  return {
    print,
    pose(t: number, dark: number) {
      const travel = range(t, firstClick, lastClick) * stops
      const whole = Math.floor(travel)
      const detent = step(travel - whole, 0.03, 0.86)
      ring.rotation.z = -(10 + (stops - whole - detent) * 0.5) * minute
      ceramic.emissiveIntensity = 0.21 + dark * 0.42
    },
  }
}
function applied(root: T.Group, m: Finishes) {
  const indices = part(root, "Applied markers")
  const rims: T.BufferGeometry[] = [],
    centers: T.BufferGeometry[] = []
  for (let i = 0; i < 12; i++) {
    if (i === 3) continue
    const rad = -i * minute * 5
    for (const x of i === 0 ? [-0.057, 0.057] : [0]) {
      const span = i % 3 ? 0.183 : 0.226
      const width = i === 0 ? 0.094 : i % 3 ? 0.097 : 0.166
      const pos = 1.056 - 0.5 * span
      rims.push(round(width, span, 0.031, 0.015).translate(x, pos, 0.261).rotateZ(rad))
      centers.push(
        round(width - 0.029, span - 0.034, 0.012, 0.005)
          .translate(x, pos, 0.281)
          .rotateZ(rad),
      )
    }
  }
  mesh(indices, "Polished surrounds", joined(rims), m.polished)
  mesh(indices, "Luminous batons", joined(centers), m.lume)
  mesh(indices, "Date frame", round(0.284, 0.181, 0.036, 0.017), m.rhodium, 0.907, 0, 0.257)
  const date = label(384, 224, (c, w, h) => {
    c.fillStyle = "#f1fbff"
    c.fillRect(0, 0, w, h)
    c.translate(w * 0.5, h * 0.523)
    type(c, "17", 0, 218, w - 35, "#141f32", -4, 740)
  })
  mesh(
    indices,
    "Date wheel",
    new T.PlaneGeometry(0.247, 0.149),
    new T.MeshBasicMaterial({ map: date }),
    0.907,
    0,
    0.278,
  )
}
function movement(root: T.Group, m: Finishes) {
  const hands = part(root, "Automatic movement")
  const hour = part(hands, "Hour", 0, 0, 0.31)
  const big = bevel(
    [
      [-0.048, -0.18],
      [-0.046, 0.146],
      [-0.085, 0.188],
      [-0.085, 0.517],
      [0, 0.699],
      [0.085, 0.517],
      [0.085, 0.188],
      [0.046, 0.146],
      [0.048, -0.18],
    ],
    0.016,
    0.008,
  )
  mesh(hour, "Faceted sword", big, m.polished)
  mesh(
    hour,
    "Hour lume",
    bevel(
      [
        [-0.059, 0.206],
        [-0.059, 0.512],
        [0, 0.635],
        [0.059, 0.512],
        [0.059, 0.206],
      ],
      0.007,
      0.003,
    ),
    m.lume,
    0,
    0,
    0.021,
  )
  const hand = part(hands, "Minute", 0, 0, 0.353)
  mesh(
    hand,
    "Pilot hand",
    bevel(
      [
        [-0.04, -0.19],
        [-0.048, 0.796],
        [-0.092, 0.788],
        [0, 1.061],
        [0.092, 0.788],
        [0.048, 0.796],
        [0.04, -0.19],
      ],
      0.014,
      0.006,
    ),
    m.lime,
  )
  mesh(hand, "Minute surround", round(0.069, 0.566, 0.008, 0.004), m.graphite, 0, 0.489, 0.016)
  mesh(hand, "Minute lume", round(0.046, 0.525, 0.006, 0.002), m.lume, 0, 0.489, 0.022)
  const sweep = part(hands, "Seconds", 0, 0, 0.391)
  mesh(sweep, "Sweep", round(0.015, 1.405, 0.011, 0.004), m.rhodium, 0, 0.369, 0)
  mesh(sweep, "Counterweight", barrel(0.049, 0.013, 36), m.graphite, 0, -0.273, 0.001)
  mesh(sweep, "Sweep tip", round(0.023, 0.211, 0.009, 0.003), m.lime, 0, 0.997, 0.008)
  mesh(sweep, "Sweep lollipop", barrel(0.053, 0.013, 32), m.polished, 0, 0.782, 0.003)
  mesh(sweep, "Seconds lume", barrel(0.037, 0.009, 32), m.lume, 0, 0.782, 0.013)
  mesh(hands, "Cannon pinion", barrel(0.079, 0.126), m.polished, 0, 0, 0.355)
  mesh(hands, "Screw seat", barrel(0.047, 0.024), m.graphite, 0, 0, 0.415)
  mesh(hands, "Pivot", barrel(0.024, 0.013), m.rhodium, 0, 0, 0.429)
  return (t: number) => {
    const adjust = step(t, windStart, windEnd)
    const mins = 9 * 60 + 54 + 16 * adjust
    hour.rotation.z = (-mins / 12) * minute
    hand.rotation.z = -mins * minute
    // Stop the sweep while the stem is pulled out, then resume at 8 Hz.
    const elapsed = 8.4 * (t - clamp(t - 0.236, 0, 0.134))
    sweep.rotation.z = -(31.375 + Math.floor(elapsed * 8) / 8) * minute
  }
}
function sapphire(root: T.Group, m: Finishes) {
  lathe(
    root,
    "Inner flange",
    [
      [1.179, 0.428],
      [1.155, 0.414],
      [1.138, 0.234],
      [1.093, 0.223],
    ],
    m.graphite,
  )
  hoop(root, "Rehaut rim", 1.149, 0.008, 0.32, m.polished)
  const glass = new T.MeshPhysicalMaterial({
    color: 0x478aff,
    metalness: 0.66,
    roughness: 0.05,
    transparent: true,
    opacity: 0.135,
    clearcoat: 1,
    clearcoatRoughness: 0.037,
    depthWrite: false,
    envMapIntensity: 1.32,
  })
  const crystal = lathe(
    root,
    "Domed sapphire",
    [
      [1.157, 0.401],
      [1.169, 0.419],
      [1.171, 0.45],
      [1.164, 0.466],
      [1.153, 0.479],
      [1.072, 0.495],
      [0.944, 0.517],
      [0.822, 0.537],
      [0.685, 0.554],
      [0.524, 0.566],
      [0.332, 0.575],
      [0.174, 0.581],
      [0, 0.583],
    ],
    glass,
    172,
  )
  crystal.renderOrder = 5
  hoop(root, "Anti-reflective coating", 1.161, 0.009, 0.464, m.graphite)
}
// Atmospheric scatter sits outside the product group, so the luminous
// ceramic remains editable in a GLB without carrying camera-facing planes.
function scatter(scene: T.Scene) {
  const wash = label(128, 128, (c) => {
    const gradient = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    gradient.addColorStop(0, "#bdfff4")
    gradient.addColorStop(0.41, "#39ffc682")
    gradient.addColorStop(1, "#00fffb00")
    c.fillStyle = gradient
    c.fillRect(0, 0, 128, 128)
  })
  const glow = new T.MeshBasicMaterial({
    map: wash,
    blending: T.AdditiveBlending,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  })
  const batch: T.BufferGeometry[] = []
  for (let i = 0; i < 12; i++) {
    if (i === 3) continue
    batch.push(new T.PlaneGeometry(i % 3 ? 0.341 : 0.442, 0.446).translate(0, 0.965, 0.397).rotateZ((-TAU * i) / 12))
  }
  batch.push(new T.PlaneGeometry(0.293, 0.824).translate(0, 0.353, 0.418).rotateZ((-TAU * 10.16667) / 12))
  batch.push(new T.PlaneGeometry(0.224, 0.978).translate(0, 0.637, 0.418).rotateZ(-TAU / 6))
  const halo = mesh(scene, "Lume scatter", joined(batch), glow)
  halo.renderOrder = 6
  return (night: number) => {
    halo.visible = night > 0.002
    glow.opacity = 0.396 * night
  }
}
function dial(root: T.Group, m: Finishes) {
  const node = part(root, "Dial")
  const print = printFace(m.dial, 2048, dialArt)
  mesh(node, "Sunray finish", new T.CircleGeometry(1.149, 192), m.dial, 0, 0, 0.236)
  applied(node, m)
  const pose = movement(node, m)
  sapphire(node, m)
  return { print, pose }
}

type Angle = { at: number; eye: V; target: V; roll: number }
const views: Angle[] = [
  { at: 0, eye: [10.76, 1.71, 5.9], target: [0, 0.464, -1.94], roll: -0.733 },
  { at: 0.174, eye: [9.58, 0.68, 5.61], target: [0, -0.02, -1.589], roll: -0.454 },
  { at: 0.247, eye: [4.012, 0.629, 1.29], target: [1.612, 0.184, 0.079], roll: -0.26 },
  { at: 0.342, eye: [3.966, -0.472, 1.182], target: [1.65, 0.125, 0.045], roll: -0.117 },
  { at: 0.487, eye: [1.34, -1.429, 6.42], target: [0.116, -0.01, 0.09], roll: 0.18 },
  { at: 0.571, eye: [0.119, -0.807, 5.823], target: [0.27, 0.08, 0.164], roll: 0.08 },
  { at: 0.681, eye: [1.062, -0.341, 3.12], target: [0.636, 0.29, 0.381], roll: -0.08 },
  { at: 0.756, eye: [-0.92, 0.614, 4.49], target: [0.142, 0.058, 0.229], roll: -0.21 },
  { at: 0.89, eye: [-1.867, 1.103, 6.46], target: [-0.679, 0.269, 0.128], roll: -0.482 },
  { at: 1, eye: [-0.534, 0.314, 6.28], target: [-0.793, 0.274, 0.114], roll: -0.331 },
]
function position(camera: T.PerspectiveCamera, t: number) {
  let i = 0
  while (i < views.length - 2 && t > views[i + 1].at) i++
  const a = views[i],
    b = views[i + 1]
  const u = step(t, a.at, b.at)
  const between = (v: V, w: V) => new T.Vector3(...v).lerp(new T.Vector3(...w), u)
  camera.position.copy(between(a.eye, b.eye))
  camera.up.set(0, 1, 0)
  camera.lookAt(between(a.target, b.target))
  camera.rotateZ(mix(a.roll, b.roll, u))
}
const dim = (t: number) => step(t, 0.672, 0.755) - step(t, 0.807, 0.899)
const model = product(({ object, scene, camera, key, rim, fill }) => {
  object.name = "Isobar · mechanical dive timer"
  const metal = alloy()
  housing(object, metal)
  const bend = bracelet(object, metal)
  const wind = winder(object, metal)
  const scale = timer(object, metal)
  const watch = dial(object, metal)
  const bloom = scatter(scene)
  let ink = "",
    emblem: CanvasImageSource | undefined
  const light = new T.PointLight(0x3ebdff, 0.354, 5, 1.54)
  scene.add(light)
  return (t, p) => {
    const next = JSON.stringify([p.ink, p.paper, p.accent, p.title, p.subtitle])
    const image = p.images?.[0]
    if (next !== ink || image !== emblem || (image && !isStaticImage(image))) {
      scale.print(p)
      watch.print(p)
      metal.lime.color.set(p.accent)
      metal.lime.emissive.set(p.accent)
      metal.lume.color.set(p.paper)
      metal.lume.emissive.set(p.paper)
      ink = next
      emblem = image
    }
    const night = dim(t)
    bloom(night)
    position(camera, t)
    bend(t)
    wind(t)
    watch.pose(t)
    scale.pose(t, night)
    key.position.set(-4 + 5 * t, 5, 4.92)
    key.intensity = 1.035 * (1 - 0.991 * night)
    rim.position.set(3.442, 1.61, -4.12)
    rim.intensity = 2.17 - 0.591 * night
    fill.intensity = 0.363 - 0.351 * night
    light.position.set(0.61 + 1.42 * sin(5 * t), 1.47, 0.75)
    light.intensity = 0.49 - 0.34 * night
    scene.environmentIntensity = 0.588 - 0.561 * night
    scene.environmentRotation.y = 0.46 + 1.09 * t
    metal.lime.emissiveIntensity = 0.161 + 1.479 * night
    metal.lume.emissiveIntensity = 0.269 + 0.796 * night
    metal.lume.emissive.set(p.paper).lerp(new T.Color(0x00ffc7), night)
    metal.dial.emissiveIntensity = 0.178 - 0.153 * night
  }
})

const motion: Motion = {
  id: "dive-timer",
  name: "Dive Timer",
  layer: "Sculptures",
  duration: 8.4,
  poster: 0.929,
  model,
  description:
    "Close an articulated titanium bracelet, release the crown guard and set the minute hand. A ceramic bezel ratchets into alignment before the lights fall.",
  tags: ["three.js", "watch", "diver", "titanium", "model", "GLB", "3D", "mechanical", "horology", "bezel"],
  defaults: { title: "Isobar", subtitle: "300 M", ink: "#082442", paper: "#dafcf1", accent: "#d6ff43" },
  media: ["Dial emblem"],
  samples: [
    [0.171, "Close the bracelet"],
    [0.297, "Wind the crown"],
    [0.481, "Find the zero pip"],
    [0.682, "Align the bezel"],
    [0.784, "Read the lume"],
    [0.929, "Surface"],
  ],
  cues: [
    { at: 0.003, sound: "brush", length: 1.1, gain: 0.15, pitch: -14, pan: -0.44, endPan: 0.26 },
    ...Array.from({ length: 9 }, (_, i) => ({
      at: 0.031 + i * 0.014,
      sound: "gear" as const,
      gain: 0.09 + 0.016 * i,
      pitch: 7 - i * 0.71,
      pan: -0.6 + i * 0.09,
    })),
    { at: 0.18, sound: "latch", pitch: -3, gain: 0.71, room: 0.23 },
    { at: 0.209, sound: "switch", pitch: 4, gain: 0.38, pan: 0.39 },
    { at: 0.24, sound: "press", pitch: -4, gain: 0.61, pan: 0.33 },
    ...Array.from({ length: 17 }, (_, i) => ({
      at: windStart + ((windEnd - windStart) * i) / 17,
      sound: "gear" as const,
      length: 0.044,
      gain: 0.22 + (i % 3) * 0.042,
      pitch: 5 + (i % 2),
      pan: 0.28 - 0.021 * i,
    })),
    { at: 0.378, sound: "switch", pitch: -4, gain: 0.57, pan: 0.31 },
    { at: 0.418, sound: "latch", pitch: 1, gain: 0.64 },
    { at: 0.432, sound: "sweep", length: 0.67, pitch: -11, gain: 0.19 },
    ...Array.from({ length: stops }, (_, i) => ({
      at: firstClick + ((lastClick - firstClick) * (i + 0.86)) / stops,
      sound: "tick" as const,
      gain: 0.26 + 0.054 * (i % 4),
      pitch: i % 2 ? -0.7 : 1.1,
      pan: 0.36 * cos(minute * (24 - i * 0.5)),
      length: 0.052,
    })),
    { at: lastClick, sound: "switch", pitch: 1, gain: 0.39, pan: 0.33 },
    { at: 0.683, sound: "drop", pitch: -16, gain: 0.32, room: 0.62 },
    { at: 0.709, sound: "dust", pitch: -12, length: 1.33, gain: 0.26, room: 0.84 },
    { at: 0.87, sound: "glass", pitch: -11, room: 0.78, length: 1.014, gain: 0.21 },
  ],
  draw(c, t, p) {
    const night = step(t, 0.68, 0.76) - step(t, 0.86, 0.94)
    ground(c, blend("#cfd8d6", "#04090d", night))
    model.draw(c, t, p, { at: 0.48, zoom: 1.02, x: 800, y: 450 })
    const tone = blend("#1a2a30", "#7ff0d4", night)
    set(c, p.title, 84, 824, 27, tone, { font: "swiss", weight: 600 })
    set(c, p.subtitle, 1516, 824, 27, tone, { font: "swiss", weight: 600, align: "right" })
  },
}
export default motion
