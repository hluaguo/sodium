import { ground, set } from "../shared/studio.ts"
import { slide } from "../shared/layout.ts"
import { fonts } from "../shared/fonts.ts"
import { type Cue, TAU, range, piece } from "../shared/frame.ts"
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

type Mat = T.Material
const PI = Math.PI
const turns = [0.087, 0.171, 0.242, 0.831, 0.895]
const raised = (t: number) => slide(t, 0.27, 0.522) - slide(t, 0.671, 0.824)
const zoom = (t: number) => slide(t, 0.27, 0.462) - slide(t, 0.696, 0.859)
const twist = (t: number) =>
  turns.reduce((angle, at, i) => angle + (i % 2 ? -0.72 : 1.047) * slide(t, at - 0.031, at + 0.053), 0)
const engage = (t: number) => slide(t, 0.478, 0.563) - slide(t, 0.607, 0.678)
const crack = 0.606
const pepper = [
  [0.067, 0.038, 0.024],
  [0.031, 0.016, 0.013],
  [0.541, 0.082, 0.039],
  [0.74, 0.61, 0.34],
  [0.111, 0.082, 0.044],
]
function hardware(parent: T.Group, name: string, r: number, y: number, w: number, m: Mat) {
  const hoop = attach(parent, name, new T.TorusGeometry(r, w, 9, 72), m, 0, y)
  hoop.rotation.x = PI / 2
  return hoop
}
/** A helical tooth is swept around the two concentric ceramic races.
 * Long starter flutes split each peppercorn before the fine teeth engage. */
function burr(inner: boolean) {
  const n = inner ? 18 : 24
  const positions: number[] = [],
    uv: number[] = [],
    faces: number[] = [],
    tints: number[] = []
  const sections = n * 8
  const levels = 26
  for (let i = 0; i <= sections; i++) {
    const a = (TAU * i) / sections
    for (let j = 0; j <= levels; j++) {
      const u = j / levels
      const start = slide(u, 0.023, 0.134),
        end = 1 - slide(u, 0.836, 0.968)
      const d = (i % 8) / 8
      const fine = d < 0.23 ? d / 0.23 : 1 - (d - 0.23) / 0.77
      const angle = a + 0.621 * u
      const tooth = 0.048 * fine * start * end
      const coarse = Math.max(0, Math.cos(6 * a + 0.36)) ** 2.6
      const r = inner ? 0.348 - 0.18 * u + tooth + coarse * 0.062 * u : 0.366 + 0.108 * u - tooth * 0.814
      const h = -0.168 + 0.336 * u
      positions.push(r * Math.sin(angle), h, r * Math.cos(angle))
      uv.push(i / sections, u)
      const v = 0.32 + 0.59 * fine + 0.09 * coarse
      tints.push(v, v * 0.961, v * 0.938)
      if (i && j) {
        const b = i * (levels + 1) + j,
          a = b - levels - 1
        if (inner) faces.push(a - 1, b - 1, a, b - 1, b, a)
        else faces.push(a - 1, a, b - 1, b - 1, a, b)
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute("position", new T.Float32BufferAttribute(positions, 3))
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2))
  g.setAttribute("color", new T.Float32BufferAttribute(tints, 3))
  g.setIndex(faces)
  g.computeVertexNormals()
  return g
}
function grinders(object: T.Group, ceramic: Mat, steel: Mat, gasket: Mat, accent: Mat) {
  const fluted = ceramic.clone()
  fluted.vertexColors = true
  const fixed = part(object, "Fixed burr")
  attach(fixed, "Stationary ceramic race", burr(false), fluted)
  spun(
    fixed,
    "Sintered jacket",
    [
      [0.36, -0.169],
      [0.47, -0.172],
      [0.496, -0.158],
      [0.501, -0.13],
      [0.502, 0.151],
      [0.488, 0.169],
      [0.468, 0.169],
    ],
    ceramic,
  )
  const slots: T.BufferGeometry[] = []
  for (let j = 0; j < 16; j++)
    slots.push(new T.BoxGeometry(0.072, 0.217, 0.059).translate(0, -0.014, 0.507).rotateY((j * TAU) / 16))
  unite(fixed, "Anti-rotation keys", slots, ceramic)
  hardware(fixed, "O-ring", 0.501, 0.109, 0.024, gasket)
  const moving = part(object, "Rotating burr")
  attach(moving, "Fluted ceramic rotor", burr(true), fluted)
  spun(
    moving,
    "Cone base",
    [
      [0.055, -0.194],
      [0.321, -0.193],
      [0.346, -0.183],
      [0.349, -0.164],
    ],
    ceramic,
  )
  spun(
    moving,
    "Ceramic shoulder",
    [
      [0.171, 0.165],
      [0.166, 0.19],
      [0.152, 0.218],
      [0.061, 0.219],
      [0.054, 0.207],
      [0.053, 0.151],
    ],
    ceramic,
  )
  attach(moving, "Hex bore", new T.CylinderGeometry(0.064, 0.064, 0.434, 6), steel, 0, 0.014)
  hardware(moving, "Seat", 0.129, 0.226, 0.016, steel)
  const lower = part(object, "Adjustment ring")
  spun(
    lower,
    "Enamel skirt",
    [
      [0.37, -0.151],
      [0.503, -0.151],
      [0.551, -0.121],
      [0.568, -0.017],
      [0.563, 0.026],
      [0.542, 0.091],
      [0.478, 0.097],
      [0.418, 0.097],
      [0.379, 0.044],
      [0.37, -0.151],
    ],
    accent,
  )
  hardware(lower, "Polished bevel", 0.554, 0.048, 0.009, steel)
  const spokes: T.BufferGeometry[] = []
  for (let i = 0; i < 3; i++)
    spokes.push(new T.BoxGeometry(0.068, 0.039, 0.345).translate(0, 0.022, 0.232).rotateY((i * TAU) / 3))
  unite(lower, "Three-spoke retainer", spokes, steel)
  spun(
    lower,
    "Thumb screw",
    [
      [0, -0.145],
      [0.113, -0.144],
      [0.126, -0.12],
      [0.125, -0.057],
      [0.091, -0.038],
      [0.087, 0.067],
      [0.043, 0.077],
      [0.04, 0.038],
    ],
    steel,
    0,
    0,
    0,
    42,
  )
  const knurl = Array.from({ length: 32 }, (_, i) =>
    new T.BoxGeometry(0.008, 0.062, 0.01).translate(0, -0.093, 0.126).rotateY((i * TAU) / 32),
  )
  unite(lower, "Knurl", knurl, gasket)
  const spring = attach(
    object,
    "Spring",
    new T.TubeGeometry(
      new T.CatmullRomCurve3(
        Array.from(
          { length: 144 },
          (_, i) => new T.Vector3(0.083 * Math.sin(i * 0.301), i / 144, 0.083 * Math.cos(i * 0.301)),
        ),
      ),
      170,
      0.009,
      6,
      false,
    ),
    steel,
  )
  return (t: number, angle: number) => {
    const a = raised(t)
    fixed.position.y = -1.073 - 0.32 * a
    moving.position.y = -1.075 - 1.107 * a + 0.51 * engage(t)
    moving.rotation.y = angle * 1.9 + slide(t, 0.366, 0.484) * 2.3 + slide(t, 0.563, 0.627) * 1.31
    lower.position.y = -1.315 - 1.77 * a + 0.51 * engage(t)
    lower.rotation.y = -TAU * slide(t, 0.289, 0.497) + TAU * slide(t, 0.631, 0.805)
    spring.position.y = lower.position.y + 0.052
    spring.scale.y = moving.position.y - 0.178 - spring.position.y
  }
}
function lid(object: T.Group, red: Mat, yellow: Mat, metal: Mat, dark: Mat) {
  const cap = part(object, "Mushroom handle")
  spun(
    cap,
    "Vitreous enamel",
    [
      [0, 0.677],
      [0.346, 0.677],
      [0.478, 0.708],
      [0.56, 0.774],
      [0.635, 0.872],
      [0.677, 0.97],
      [0.689, 1.057],
      [0.682, 1.142],
      [0.643, 1.253],
      [0.571, 1.335],
      [0.476, 1.403],
      [0.345, 1.456],
      [0.184, 1.487],
      [0.008, 1.492],
    ],
    red,
    0,
    0,
    0,
    106,
  )
  hardware(cap, "Upper trim", 0.666, 0.944, 0.017, yellow)
  hardware(cap, "Chrome edge", 0.611, 0.848, 0.012, metal)
  spun(
    cap,
    "Crown ferrule",
    [
      [0, 1.475],
      [0.164, 1.473],
      [0.19, 1.492],
      [0.168, 1.525],
      [0.102, 1.536],
      [0.089, 1.58],
      [0, 1.59],
    ],
    metal,
  )
  spun(
    cap,
    "Thumb rest",
    [
      [0.056, 1.521],
      [0.147, 1.541],
      [0.174, 1.586],
      [0.162, 1.664],
      [0.145, 1.683],
      [0, 1.689],
    ],
    yellow,
    0,
    0,
    0,
    42,
  )
  const grips: T.BufferGeometry[] = []
  for (let i = 0; i < 12; i++)
    grips.push(new T.CapsuleGeometry(0.02, 0.057, 4, 9).translate(0, 1.617, 0.157).rotateY((i * TAU) / 12))
  unite(cap, "Scalloped grip", grips, yellow)
  attach(cap, "Winding slot", new T.RoundedBoxGeometry(0.171, 0.012, 0.031, 2, 0.006), dark, 0, 1.688)
  const spindle = part(object, "Spindle")
  attach(spindle, "Hexagonal shaft", new T.CylinderGeometry(0.055, 0.055, 2.19, 6), metal, 0, -0.09)
  spun(
    spindle,
    "Flange",
    [
      [0, 0.573],
      [0.164, 0.579],
      [0.163, 0.615],
      [0.097, 0.629],
      [0.113, 0.664],
      [0.094, 0.681],
      [0, 0.687],
    ],
    metal,
  )
  return (t: number, angle: number) => {
    const up = slide(t, 0.246, 0.439) - slide(t, 0.698, 0.819)
    cap.position.y = 0.926 * up + 0.022 * Math.sin(PI * range(t, 0.808, 0.844))
    cap.rotation.y = angle + slide(t, 0.241, 0.541) * TAU * 0.754
    spindle.rotation.y = cap.rotation.y
    spindle.position.y = 0.694 * up
  }
}
function hopper(object: T.Group, red: Mat, yellow: Mat, metal: Mat, dark: Mat, stamp: Mat) {
  const body = part(object, "Pepper hopper")
  spun(
    body,
    "Neck",
    [
      [0.287, 0.057],
      [0.507, 0.057],
      [0.531, 0.119],
      [0.488, 0.206],
      [0.403, 0.291],
      [0.382, 0.361],
      [0.401, 0.451],
      [0.455, 0.516],
      [0.487, 0.564],
      [0.479, 0.597],
      [0.394, 0.638],
      [0.314, 0.638],
      [0.077, 0.633],
      [0.077, 0.403],
    ],
    yellow,
  )
  hardware(body, "Neck seam", 0.425, 0.635, 0.028, metal)
  hardware(body, "Slip ring", 0.36, 0.647, 0.033, dark)
  spun(
    body,
    "Clear reservoir",
    [
      [0.455, -0.381],
      [0.518, -0.381],
      [0.515, -0.081],
      [0.509, 0.121],
      [0.477, 0.119],
    ],
    new T.MeshPhysicalMaterial({
      color: 0xeaffec,
      roughness: 0.11,
      clearcoat: 0.67,
      opacity: 0.184,
      transparent: true,
      side: T.DoubleSide,
      depthWrite: false,
    }),
  )
  for (const y of [-0.354, 0.078]) hardware(body, "Chrome seal", 0.526, y, 0.022, metal)
  for (let i = 0; i < 4; i++) {
    const a = (i * PI) / 2 + 0.729
    attach(
      body,
      "Vertical stay",
      new T.CylinderGeometry(0.025, 0.025, 0.482, 13),
      metal,
      0.511 * Math.cos(a),
      -0.135,
      0.511 * Math.sin(a),
    )
  }
  spun(
    body,
    "Flared enamel",
    [
      [0.552, -1.235],
      [0.636, -1.231],
      [0.673, -1.192],
      [0.676, -1.127],
      [0.652, -1.067],
      [0.608, -0.966],
      [0.573, -0.741],
      [0.573, -0.58],
      [0.554, -0.437],
      [0.549, -0.397],
      [0.516, -0.348],
      [0.446, -0.348],
      [0.334, -0.381],
      [0.299, -0.504],
      [0.311, -0.75],
      [0.455, -0.821],
      [0.552, -0.878],
      [0.552, -1.235],
    ],
    red,
  )
  for (const [y, r] of [
    [-1.184, 0.67],
    [-1.135, 0.671],
    [-0.449, 0.558],
  ])
    hardware(body, "Pinstripe", r, y, 0.009, yellow)
  const emblem = attach(body, "Citrus badge", new T.CylinderGeometry(0.232, 0.232, 0.073, 53), metal, 0, -0.738, 0.568)
  emblem.rotation.x = PI / 2
  attach(body, "Maker’s mark", new T.CircleGeometry(0.204, 48), stamp, 0, -0.738, 0.606)
  const seeds: T.BufferGeometry[] = []
  const seed = new T.IcosahedronGeometry(1, 1)
  for (let i = 0; i < 168; i++) {
    const u = i * 2.4
    const size = 0.046 + 0.017 * Math.sin(338.29 * i)
    const z = -0.297 + 0.329 * (i / 168) + 0.023 * Math.sin(i * 27.16)
    const rad = 0.278 + 0.159 * Math.abs(Math.cos(i * 31.6))
    const g = seed
      .clone()
      .scale(size, size * 0.951, size * 0.926)
      .rotateX(i * 0.223)
      .translate(Math.cos(u) * rad, z, Math.sin(u) * rad)
    g.setAttribute(
      "color",
      new T.Float32BufferAttribute(
        Array.from({ length: g.getAttribute("position").count }, () => pepper[i % 5]).flat(),
        3,
      ),
    )
    seeds.push(g)
  }
  const kernels = unite(
    body,
    "Mixed peppercorns",
    seeds,
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.847 }),
  )
  return (t: number, angle: number) => {
    body.position.y = 0.229 * raised(t)
    kernels.rotation.y = angle * 0.21
  }
}

function typeLine(c: CanvasRenderingContext2D, text: string, x: number, y: number, w: number) {
  c.save()
  c.translate(x, y)
  const k = Math.min(1, w / c.measureText(text).width)
  c.scale(k, k)
  c.fillText(text, 0, 0)
  c.restore()
}
function spices(scene: T.Scene, mill: T.Group) {
  const n = 185 + 46
  const fragments = new T.InstancedMesh(
    new T.OctahedronGeometry(1, 0),
    new T.MeshStandardMaterial({ roughness: 0.691 }),
    n,
  )
  const coordinates = new T.Vector3(),
    q = new T.Quaternion(),
    angle = new T.Euler(),
    scale = new T.Vector3(),
    matrix = new T.Matrix4()
  const color = new T.Color()
  for (let i = 0; i < n; i++) {
    color.setRGB(...(pepper[i % 5] as [number, number, number]))
    fragments.setColorAt(i, color)
  }
  scene.add(fragments)
  const nut = part(mill, "Peppercorn")
  const shell = solid(0x42170c, 0.92)
  const g = new T.IcosahedronGeometry(0.103, 6)
  const v = g.getAttribute("position")
  for (let j = 0; j < v.count; j++) {
    const factor = 1 + 0.117 * Math.cos(v.getX(j) * 175 + v.getZ(j) * 193) * Math.sin(126 * v.getY(j))
    v.setXYZ(j, v.getX(j) * factor, v.getY(j) * factor, v.getZ(j) * factor)
  }
  g.computeVertexNormals()
  attach(nut, "Wrinkled hull", g, shell)
  const origin = new T.Group()
  pose(origin, crack)
  origin.updateMatrixWorld()
  const release = new T.Vector3(-0.144, -1.586, 0.323).applyMatrix4(origin.matrixWorld)
  fragments.frustumCulled = false
  return (t: number) => {
    let index = 0
    mill.updateMatrixWorld(true)
    for (let j = 0; j < turns.length; j++)
      for (let i = 0; i < 37; i++) {
        const age = (t - turns[j]) * 6.19 - 0.053 * Math.sin(i * 38.264)
        if (age < 0 || (j < 3 && age > 0.85)) continue
        const a = i * 2.366 + j * 0.46
        const v = 0.8 + 1.511 * Math.abs(Math.cos(i * 625.72))
        const k =
          (0.012 + 0.034 * (i % 7 === 0 ? 1 : 0.518 * Math.abs(Math.sin(i * 31.4)))) *
          (j >= 3 ? 1 : 1 - slide(age, 0.302, 0.542))
        coordinates
          .set((0.246 + v * age) * Math.sin(a), -1.407 - age * 0.873, (0.379 + age * 0.53) * Math.cos(a))
          .applyMatrix4(mill.matrixWorld)
        coordinates.y -= 9.38 * age * age
        if (j < 3) {
          const hop = range(age, 0.18, 0.32)
          coordinates.y = Math.max(-1.814 + k + 0.093 * Math.sin(PI * hop), coordinates.y)
        } else {
          const f = Math.min(1, age / 0.202)
          const bounce = range(age, 0.202, 0.391)
          const width = 0.579 + 0.773 * Math.sin(i * 5.131) ** 4
          const base = -1.818 + k * 0.41
          const z = Math.cos(a) * width
          coordinates.set(
            Math.sin(a) * (0.238 + (width - 0.238) * (0.74 * f + 0.26 * bounce)),
            base + 0.466 * (1 - f * f) + 0.224 * Math.sin(PI * bounce) * (1 - bounce),
            z * f + 0.265 * Math.cos(a) * (1 - f),
          )
        }
        scale.set(k * 1.42, k * 0.31, k * 0.81)
        q.setFromEuler(
          angle.set(
            (1 - slide(age, 0.12, 0.35)) * 3,
            Math.min(age, 0.4) * 17 + i * 0.527,
            (1 - slide(age, 0.21, 0.36)) * i,
          ),
        )
        matrix.compose(coordinates, q, scale)
        fragments.setMatrixAt(index++, matrix)
      }
    const close = engage(t)
    const turn = slide(t, 0.563, crack)
    const show = slide(t, 0.409, 0.465) * (1 - slide(t, crack, crack + 0.009))
    nut.visible = show > 0
    nut.scale.set(show * (1 - 0.22 * close), show * (1 - 0.36 * close), show * (1 - 0.28 * close))
    nut.position.set(-0.087 - 0.057 * turn, -1.58 - 0.006 * turn, 0.34 - 0.017 * turn)
    nut.rotation.y = 0.54 * t + turn * 0.84
    for (let i = 0; i < 46; i++) {
      const age = (t - crack) * 6.19 - 0.022 * Math.sin(i * 4.312) ** 2
      if (age <= 0) continue
      const a = i * 2.39996
      const speed = 0.82 + 1.42 * Math.sin(i * 61.1) ** 2
      const k = 0.011 + 0.021 * Math.cos(53.74 * i) ** 6
      const vy = speed * Math.sin(a) - 0.68
      const floor = -1.818 + 0.53 * k
      const land = (vy + Math.sqrt(vy ** 2 + 24 * (release.y - floor))) / 12
      const flight = Math.min(age, land)
      const bounce = range(age, land, land + 0.2)
      coordinates.copy(release)
      coordinates.x += (0.32 + Math.cos(a) * speed) * (flight + 0.15 * bounce)
      coordinates.y += vy * flight - 6 * flight ** 2 + 0.097 * Math.sin(bounce * PI)
      coordinates.z += (0.79 + 0.9 * Math.cos(11 * a)) * flight
      scale.set(k * 1.4, k * 0.51, k)
      q.setFromEuler(angle.set((1 - bounce) * (a + flight * 13), i + flight * 11, (1 - bounce) * i))
      matrix.compose(coordinates, q, scale)
      fragments.setMatrixAt(index++, matrix)
    }
    fragments.count = index
    fragments.instanceMatrix.needsUpdate = true
  }
}
function pose(object: T.Group, t: number) {
  const land = slide(t, 0.917, 0.985)
  const up = raised(t)
  const crank = twist(t) * 0.093 - 0.096 * Math.sin(t * TAU)
  object.rotation.set(
    -0.116 * (1 - land) - 0.477 * up + 0.19 * Math.sin(t * TAU * 2) * up,
    0.199 * Math.cos(t * 9.31),
    (-0.178 + 1.241 * zoom(t) + crank) * (1 - land),
    "ZXY",
  )
  object.position.y = (0.075 + 0.187 * up + 0.047 * Math.sin(t * 18.27)) * (1 - land) - 0.354 * land
  return land
}
const model = product(({ object, scene, camera, fill, key, rim }) => {
  object.name = "Pepita · ceramic spice mill"
  const metal = solid(0xd4b580, 0.22, 0.864)
  const red = new T.MeshPhysicalMaterial({ metalness: 0.11, roughness: 0.255, clearcoat: 0.548 })
  const yellow = new T.MeshPhysicalMaterial({ color: 0xffb527, roughness: 0.314, clearcoat: 0.448 })
  const dark = solid(0x40231d, 0.624)
  const ceramic = solid(0xe3dcc7, 0.406)
  const seal = label(256, 256, () => {})
  const stamp = new T.MeshStandardMaterial({ map: seal, roughness: 0.457 })
  const head = lid(object, red, yellow, metal, dark)
  const body = hopper(object, red, yellow, metal, dark, stamp)
  const grind = grinders(object, ceramic, metal, dark, yellow)
  const loose = spices(scene, object)
  const floor = contact(scene, 3.617, 2.387, 0.36)
  floor.position.y = -1.82
  const lamp = new T.PointLight(0xffdfb3, 0.218, 5)
  lamp.position.set(1, -0.53, 1)
  scene.add(lamp)
  key.position.set(-3.576, 3.541, 3.72)
  key.intensity = 1.589
  rim.intensity = 1.22
  fill.intensity = 0.233
  scene.environmentIntensity = 0.638
  let prior = ""
  return (t, p) => {
    const id = p.title + p.ink
    if (prior !== id) {
      prior = id
      const c = seal.image.getContext("2d")!
      c.fillStyle = "#fff5d8"
      c.fillRect(0, 0, 256, 256)
      c.font = "italic bold 77px " + fonts.serif
      c.fillStyle = p.ink
      c.textAlign = "center"
      typeLine(c, p.title, 124, 148, 224)
      seal.needsUpdate = true
    }

    const up = raised(t),
      pull = zoom(t)
    red.color.set(p.accent)
    dark.color.set(p.ink)
    const spin = twist(t)
    head(t, spin)
    body(t, spin)
    grind(t, spin)
    const land = pose(object, t)
    floor.material.opacity = (0.32 + 0.52 * land) * (1 - pull)
    floor.scale.set(1 - 0.43 * land, 1 - 0.18 * land, 1)
    loose(t)
    const study = slide(t, 0.318, 0.503) - slide(t, 0.67, 0.812)
    const z = 7.81 + 1.77 * pull - 1.32 * (1 - slide(t, 0.24, 0.363))
    const lens = slide(t, 0.01, 0.194)
    const aim = new T.Vector3(0, -1.782, 0).applyMatrix4(object.matrixWorld)
    const target = new T.Vector3(0, 0.038 + 0.559 * (1 - lens) - 0.161 * land, 0).lerp(aim, study)
    camera.position.set(0.499 + 0.68 * up, 1.261 - 0.934 * up, z - 2.692 * (1 - lens))
    camera.position.lerp(aim.add(new T.Vector3(0.73 - 1.7 * slide(t, 0.452, 0.691), 0.47, 2.984)), study)
    camera.lookAt(target)
    scene.environmentRotation.y = 0.073 + 2.71 * t
  }
})
const motion = piece({
  id: "citrus-mill",
  name: "Citrus Mill",
  layer: "Sculptures",
  model,
  description:
    "Twist a mid-century enamel hand mill. The cap and spindle lift, the two ceramic burrs separate, and the grinder reassembles for a final shower of cracked pepper.",
  tags: ["mid-century", "spices", "enamel", "pepper", "grinder", "exploded view", "ceramic", "3D", "GLB", "model", "three.js"],
  duration: 6.19,
  poster: 0.993,
  defaults: { title: "Pepita", subtitle: "Ceramic spice mill", paper: "#a9c8dc", ink: "#322215", accent: "#ef471a" },
  samples: [
    [0.033, "Read the enamel"],
    [0.161, "Crack the pepper"],
    [0.377, "Lift the cap"],
    [0.629, "Crack the hull"],
    [0.819, "Seat the spindle"],
    [0.986, "Set down the mill"],
  ],
  cues: [
    ...turns.flatMap((at, i): Cue[] => [
      { at: at - 0.021, sound: "gear", pitch: -6 + i * 2, pan: i % 2 ? 0.43 : -0.26, gain: 0.672, length: 0.271 },
      { at, sound: "fold", pitch: 5 - i, gain: 0.52, length: 0.217, pan: i % 2 ? -0.34 : 0.38 },
      { at: at + 0.011, sound: "dust", pitch: 5, length: 0.31, gain: 0.458, pan: 0.14 },
      { at: at + 0.037, sound: "pop", pitch: 16 - i, gain: 0.239 },
    ]),
    { at: 0.277, sound: "latch", pitch: 5, gain: 0.64 },
    { at: 0.303, sound: "rise", pitch: 5, gain: 0.381, length: 1.195, pan: -0.4, endPan: 0.56 },
    { at: 0.35, sound: "marimba", note: 55, gain: 0.361 },
    { at: 0.395, sound: "marimba", note: 60, gain: 0.357 },
    { at: 0.461, sound: "glass", note: 69, gain: 0.25, room: 0.28 },
    { at: 0.563, sound: "gear", gain: 0.376, pitch: 8 },
    { at: crack, sound: "switch", pitch: -9, gain: 0.46 },
    { at: 0.985, sound: "impact", pitch: -3, gain: 0.34 },
    { at: 0.659, sound: "rewind", pitch: -3, gain: 0.313, length: 0.821 },
    { at: 0.791, sound: "switch", pitch: -4, gain: 0.52 },
    { at: 0.816, sound: "latch", pitch: 7, gain: 0.69 },
  ],
  draw(c, t, p) {
    ground(c, p.paper)
    model.draw(c, t, p, { at: 0.986, zoom: 0.62, x: 800, y: 470 })
    set(c, p.title, 800, 812, 32, p.ink, { font: "geometric", weight: 700, align: "center" })
    set(c, p.subtitle, 800, 842, 21, p.ink, { font: "geometric", align: "center" })
  },
})
export default motion
