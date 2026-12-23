import { ground, set } from "../shared/studio.ts"
import { TAU, mix, range, smooth, type Motion, type FrameProps } from "../shared/frame.ts"
import { T, label, contact, product } from "../shared/product.ts"

type Pen = CanvasRenderingContext2D
type Profile = [number, number][]
const { sin, cos, PI } = Math
const glide = (t: number, a: number, b: number) => smooth(range(t, a, b))
const size: [number, number, number] = [2.094, 2.4, 2.094]
const wheelTop = -size[1] / 2
const width = 2048,
  height = 1024
const signOff = (t: number) => glide(t, 0.708, 0.96)
function seed(n: number) {
  return () => {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0
    return n / 4294967296
  }
}
function color(a: string, b: string, f: number) {
  return "#" + new T.Color(a).lerp(new T.Color(b), f).getHexString()
}
function part(group: T.Object3D, name: string, geometry: T.BufferGeometry, material: T.Material, x = 0, y = 0, z = 0) {
  const mesh = new T.Mesh(geometry, material)
  mesh.name = name
  mesh.position.set(x, y, z)
  group.add(mesh)
  return mesh
}

function grain(c: Pen, amount: number, seedValue: number) {
  const { width: w, height: h } = c.canvas,
    r = seed(seedValue)
  const pixels = c.getImageData(0, 0, w, h)
  for (let i = 0; i < pixels.data.length; i += 4) {
    const value = (r() + r() - 1) * amount
    for (let k = 0; k < 3; k++) pixels.data[i + k] += value
  }
  c.putImageData(pixels, 0, 0)
}

// A crack terminates at the boundary of the next cell. Construct the network
// with perpendicular bisectors, then let the paths wander between junctions.
function crackle(c: Pen, r: () => number) {
  const step = 42
  const columns = (width / step) | 0
  const sites = Array.from({ length: 24 }, (_, row) =>
    Array.from(
      { length: columns + 4 },
      (_, col) => [(col - 2 + r()) * step, (row + 1 + r()) * step] as [number, number],
    ),
  )
  c.save()
  c.lineJoin = "round"
  c.lineCap = "round"
  for (let j = 1; j < sites.length - 1; j++)
    for (let i = 1; i < columns + 3; i++) {
      const [x, y] = sites[j][i]
      let poly = [
        [-90, -90],
        [90, -90],
        [90, 90],
        [-90, 90],
      ]
      for (let b = Math.max(0, j - 2); b <= Math.min(j + 2, sites.length - 1); b++) {
        for (let a = Math.max(i - 2, 0); a <= Math.min(i + 2, columns + 3); a++) {
          if (a === i && b === j) continue
          const [nx, ny] = sites[b][a],
            dx = nx - x,
            dy = ny - y
          const d2 = 0.5 * (dx * dx + dy * dy)
          const next: number[][] = []
          for (let k = 0; k < poly.length; k++) {
            const [x1, y1] = poly[k],
              [x2, y2] = poly[(k + 1) % poly.length]
            const left = x1 * dx + y1 * dy - d2,
              right = x2 * dx + y2 * dy - d2
            if (left <= 0) next.push([x1, y1])
            if (left < 0 !== right < 0) {
              const f = left / (left - right)
              next.push([mix(x1, x2, f), mix(y1, y2, f)])
            }
          }
          poly = next
        }
      }
      c.beginPath()
      for (let k = 0; k < poly.length; k++) {
        const [a, b] = poly[k],
          [u, v] = poly[(k + 1) % poly.length]
        if (a > u) continue
        c.moveTo(x + a, y + b)
        const count = Math.ceil(Math.hypot(u - a, v - b) / 5)
        for (let h = 1; h < count; h++) {
          const s = h / count
          c.lineTo(x + mix(a, u, s) + 1.5 * r() - 0.75, y + mix(b, v, s) + 1.5 * r() - 0.75)
        }
        c.lineTo(x + u, y + v)
      }
      c.strokeStyle = "#452015"
      c.globalAlpha = 0.149 + 0.268 * r()
      c.lineWidth = 0.716 + 1.184 * r()
      c.stroke()
      if (r() < 0.496) {
        c.save()
        c.translate(0.735, 0.71)
        c.lineWidth = 0.771
        c.strokeStyle = "#fffbed"
        c.stroke()
        c.restore()
      }
    }
  c.restore()
}

function slipLine(c: Pen, r: () => number, y: number, thick: number, ink: string) {
  c.fillStyle = ink
  for (let pass = 0; pass < 56; pass++) {
    const scale = pass / 55
    c.globalAlpha = 0.31 + r() * 0.622
    c.lineWidth = 0.282 + r() * 2.1
    c.strokeStyle = ink
    c.beginPath()
    for (let i = 0; i <= width; i += 4) {
      const a = (TAU * i) / width
      const row = y + 8 * sin(a + 1.7 * y) + 4.9 * sin(3 * a + 1.3) + 1.42 * sin(a * 31)
      const brush = thick * (0.64 + 0.185 * sin(a * 7 + y) + 0.053 * cos(a * 27 + y))
      c.lineTo(i, row + (scale - 0.52) * brush + 1.46 * r())
    }
    c.stroke()
  }
  c.globalAlpha = 1
}

// Long diagonal leaves lose paint at the end of a stroke. Their silhouettes
// come from single pressure changes along each bristle, underneath the craze.
function reed(c: Pen, x: number, y: number, len: number, theta: number, r: () => number, ink: string) {
  c.save()
  c.translate(x, y)
  c.rotate(theta)
  c.strokeStyle = ink
  c.beginPath()
  c.moveTo(0, 0)
  c.quadraticCurveTo(-21, -len * 0.4, 12, -len)
  c.lineWidth = 3.2
  c.stroke()
  c.beginPath()
  for (let j = 0; j < 11; j++) {
    const k = (j + 1) / 12
    const s = j % 2 === 0 ? 1 : -1
    const a = 12 * k * k - 42 * k * (1 - k),
      b = -len * k
    const w = s * (23 + 32 * r()) * (1.12 - k * 0.4)
    const h = -27 - 55 * r()
    for (let i = 0; i < 13; i++) {
      const t = i / 12
      c.lineWidth = 0.6 + 1.05 * r()
      c.globalAlpha = 0.52 + r() * 0.416
      c.beginPath()
      c.moveTo(a, b)
      c.bezierCurveTo(a + w * 0.1, b + h * 0.26, a + w * t * 1.25, b + h * (1.092 - 0.623 * t), a + w, b + h)
      c.stroke()
    }
  }
  c.restore()
}

function glaze(c: Pen, p: FrameProps) {
  const r = seed(971)
  const chalk = color(p.paper, "#fff6e2", 0.48)
  const oxide = color(p.accent, "#3e1b12", 0.54)
  const wash = c.createLinearGradient(0, 147, 0, 927)
  wash.addColorStop(0, color(chalk, "#a68675", 0.54))
  wash.addColorStop(0.06, chalk)
  wash.addColorStop(0.199, color(chalk, "#eba980", 0.38))
  wash.addColorStop(0.44, chalk)
  wash.addColorStop(0.8, color(chalk, "#92a19b", 0.325))
  wash.addColorStop(1, color(chalk, "#b49378", 0.655))
  c.fillStyle = wash
  c.fillRect(0, 0, width, height)
  // Mineral blooms and pooled feldspar.
  for (let i = 0; i < 1904; i++) {
    const x = r() * width,
      y = 713 * r() + 187,
      w = 4 + r() * 95
    c.save()
    c.translate(x, y)
    c.scale(1, 0.32 + r() * 2.53)
    const a = c.createRadialGradient(0, 0, 0, 0, 0, w)
    const dye = i % 3 === 0 ? "#fffdef" : i % 5 ? "#924725" : "#547162"
    a.addColorStop(0, dye + "24")
    a.addColorStop(1, dye + "00")
    c.fillStyle = a
    c.fillRect(-w, -w, w * 2, w * 2)
    c.restore()
  }
  for (let i = 0; i < 554; i++) {
    c.fillStyle = i % 4 === 0 ? "#4529121b" : "#fffef53d"
    c.fillRect(0, r() * 961, width, 0.18 + r() * 0.97)
  }
  slipLine(c, r, 171, 22, oxide)
  slipLine(c, r, 190, 5.7, oxide)
  slipLine(c, r, 289, 7, oxide)
  slipLine(c, r, 311, 31, p.accent)
  slipLine(c, r, 324, 3.4, oxide)
  slipLine(c, r, 779, 18, oxide)
  slipLine(c, r, 797, 42, p.accent)
  slipLine(c, r, 817, 5.1, oxide)
  slipLine(c, r, 846, 4.7, oxide)
  // The unpainted notch lets the pale slip shine through the oxide disc.
  c.save()
  c.translate(1076, 492)
  c.scale(0.813, 1)
  for (let i = 0; i < 172; i++) {
    c.beginPath()
    c.arc(0, 0, 39 + 91 * r(), -PI * 0.72, PI * (0.948 + r() * 0.27))
    c.strokeStyle = i % 4 ? p.accent : oxide
    c.globalAlpha = 0.088 + 0.165 * r()
    c.lineWidth = 2 + 11 * r()
    c.stroke()
  }
  c.beginPath()
  c.arc(0, 0, 46, 0, TAU)
  c.fillStyle = p.accent
  c.globalAlpha = 0.78
  c.fill()
  c.restore()
  for (const [x, y, l, a] of [
    [917, 753, 353, 0.29],
    [922, 712, 243, -0.24],
    [910, 767, 252, 0.68],
    [930, 741, 197, -0.69],
    [349, 762, 355, -0.197],
    [342, 764, 276, -0.723],
    [334, 754, 247, 0.426],
    [1625, 721, 277, 0.237],
    [1633, 735, 317, -0.162],
  ]) {
    reed(c, x, y, l, a, r, p.ink)
  }
  // Iron flecks break through the pale slip in clusters.
  for (let i = 0; i < 5146; i++) {
    const x = width * r(),
      y = 121 + 856 * r()
    c.globalAlpha = 0.12 + r() * 0.754
    c.fillStyle = i % 8 ? oxide : p.ink
    const s = 0.31 + Math.pow(r(), 7) * 2.79
    c.beginPath()
    c.ellipse(x, y, s, s * (0.61 + r()), r(), 0, TAU)
    c.fill()
  }
  c.globalAlpha = 1
  crackle(c, r)
  // Raw foot, glaze runs and a dry iron edge where the pot touched its stilt.
  for (let i = 0; i < width; i++) {
    const a = (TAU * i) / width
    const at =
      881 +
      10 * sin(a * 7) +
      7 * sin(a * 20) +
      4.5 * sin(a * 47) +
      2 * r() +
      23 * Math.pow(Math.max(0, sin(a * 29 + 0.91)), 16)
    c.fillStyle = "#8059444e"
    c.fillRect(i, at - 8, 1, 8)
    c.fillStyle = "#f9efddcc"
    c.fillRect(i, at - 4, 1, 5)
    c.fillStyle = "#91472d"
    c.fillRect(i, at, 1, height - at)
    c.fillStyle = "#6b3728"
    c.fillRect(i, at + 9, 1, height - at)
  }
  // Match the wash at the back of the pot before adding the final grit.
  const span = 57
  const left = c.getImageData(0, 0, span, height),
    right = c.getImageData(width - span, 0, span, height)
  for (let y = 0; y < height; y++)
    for (let x = 0; x < span; x++) {
      const f = 0.5 * (1 - smooth(x / span))
      const i = (x + y * span) * 4,
        j = (span - 1 - x + y * span) * 4
      for (let k = 0; k < 3; k++) {
        const l = left.data[i + k],
          h = right.data[j + k]
        left.data[i + k] = mix(l, h, f)
        right.data[j + k] = mix(h, l, f)
      }
    }
  c.putImageData(left, 0, 0)
  c.putImageData(right, width - span, 0)
  grain(c, 27, 147)
}

function relief() {
  const tex = label(1024, 512, (c, w, h) => {
    c.fillStyle = "#878787"
    c.fillRect(0, 0, w, h)
    const r = seed(3)
    for (let j = 0; j < 221; j++) {
      c.strokeStyle = j % 3 ? "#3f3f3f45" : "#dddddd64"
      c.lineWidth = r() * 2
      c.beginPath()
      for (let x = 0; x <= w; x += 8) c.lineTo(x, j * 2.31 + 1.26 * sin((TAU * x) / w + j * 0.129) + r() * 0.77)
      c.stroke()
    }
    for (let j = 0; j < 1311; j++) {
      const x = w * r(),
        y = h * r()
      c.fillStyle = "#333333a6"
      c.fillRect(x, y, 0.45 + r() * 1.23, 0.38 + r() * 1.16)
    }
    grain(c, 119, 303)
  })
  tex.colorSpace = T.NoColorSpace
  tex.wrapS = T.RepeatWrapping
  return tex
}

// A potter leaves a slow oval, a wandering shoulder and a shallow ripple
// from drawing the wall upwards. The offsets are periodic at the UV seam.
function thrown(profile: Profile, steps: number) {
  const curve = new T.CatmullRomCurve3(profile.map(([r, y]) => new T.Vector3(r, y, 0)))
  const count = 160
  const coords: number[] = [],
    uv: number[] = [],
    idx: number[] = []
  for (let j = 0; j <= steps; j++) {
    const p = curve.getPoint(j / steps)
    for (let i = 0; i <= count; i++) {
      const a = TAU * (i / count - 0.5)
      const weave = sin(2 * a + 0.85 * p.y)
      const rip = 0.0054 * sin(37 * p.y + 0.7 * weave + sin(a)) + 0.0022 * sin(102 * p.y + sin(2 * a))
      const r = p.x * (1 + 0.0094 * weave + 0.0041 * cos(3 * a + 1.2) + 0.0021 * sin(9 * a + 0.54 * p.y) + rip)
      const y = p.y + 0.0097 * sin(a * 2 + 0.51 * p.y) * p.x + 0.0043 * cos(a * 5 + 2.34) * p.x
      coords.push(r * sin(a), y, r * cos(a))
      uv.push(i / count, (p.y + 1.2) / 2.4)
      const k = j * (count + 1) + i
      if (j < steps && i < count) idx.push(k, k + 1, k + count + 1, k + 1, k + count + 2, k + count + 1)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute("position", new T.Float32BufferAttribute(coords, 3))
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  const n = g.getAttribute("normal")
  for (let j = 0; j <= steps; j++) {
    const k = j * (count + 1)
    const normal = new T.Vector3()
      .fromBufferAttribute(n, k)
      .add(new T.Vector3().fromBufferAttribute(n, k + count))
      .normalize()
    n.setXYZ(k, ...normal.toArray())
    n.setXYZ(k + count, ...normal.toArray())
  }
  return g
}

function lathe(root: T.Object3D, name: string, points: Profile, metal: T.Material, segments = 112) {
  const curve = points.map(([r, y]) => new T.Vector2(r, y))
  return part(root, name, new T.LatheGeometry(curve, segments), metal)
}

function ring(node: T.Object3D, r: number, y: number, gauge: number, m: T.Material, name: string) {
  const circle = part(node, name, new T.TorusGeometry(r, gauge, 8, 128), m, 0, y)
  circle.rotation.x = PI / 2
  return circle
}

function vessel(clay: T.Material, cap: T.Material, bronze: T.Material) {
  const group = new T.Group()
  group.name = "Jar"
  const pot = new T.Group()
  pot.name = "Reed and sun"
  const form: Profile = [
    [0.002, -1.125],
    [0.479, -1.125],
    [0.512, -1.135],
    [0.536, -1.185],
    [0.603, -1.193],
    [0.626, -1.158],
    [0.633, -1.084],
    [0.626, -1.041],
    [0.658, -1.008],
    [0.753, -0.957],
    [0.879, -0.824],
    [0.975, -0.617],
    [1.026, -0.363],
    [1.041, -0.19],
    [1.039, -0.038],
    [1.024, 0.117],
    [0.987, 0.246],
    [0.919, 0.367],
    [0.844, 0.466],
    [0.741, 0.543],
    [0.632, 0.601],
    [0.563, 0.647],
    [0.548, 0.706],
    [0.564, 0.734],
    [0.568, 0.783],
    [0.547, 0.82],
    [0.474, 0.824],
    [0.449, 0.796],
    [0.444, 0.707],
    [0.459, 0.614],
    [0.519, 0.553],
    [0.424, 0.476],
    [0.002, 0.471],
  ]
  part(pot, "Hand-thrown body", thrown(form, 158), clay)
  lathe(
    pot,
    "Lacquered lid",
    [
      [0.002, 0.807],
      [0.451, 0.807],
      [0.469, 0.827],
      [0.582, 0.841],
      [0.591, 0.858],
      [0.586, 0.88],
      [0.557, 0.899],
      [0.476, 0.91],
      [0.408, 0.926],
      [0.331, 0.963],
      [0.218, 0.997],
      [0.112, 1.013],
      [0.003, 1.022],
    ],
    cap,
  )
  ring(pot, 0.574, 0.886, 0.0097, bronze, "Lid trim")
  for (let i = 0; i < 3; i++) ring(pot, 0.485 - i * 0.017, 0.91 + i * 0.0035, 0.0052, cap, "Concentric carving")
  lathe(
    pot,
    "Turned finial",
    [
      [0, 0.988],
      [0.139, 0.988],
      [0.157, 1.019],
      [0.118, 1.052],
      [0.081, 1.072],
      [0.09, 1.123],
      [0.136, 1.147],
      [0.136, 1.173],
      [0.105, 1.196],
      [0, 1.196],
    ],
    cap,
    72,
  )
  for (const y of [1.058, 1.127]) ring(pot, 0.096, y, 0.009, bronze, "Ferrule")
  const bounds = new T.Box3().setFromObject(pot, true)
  const scale = new T.Vector3(...size).divide(bounds.getSize(new T.Vector3()))
  pot.scale.copy(scale)
  pot.position.copy(bounds.getCenter(new T.Vector3())).multiply(scale).negate()
  group.add(pot)
  return group
}

function toolSteel() {
  const bump = label(512, 512, (c, w, h) => {
    c.fillStyle = "#969696"
    c.fillRect(0, 0, w, h)
    const r = seed(8532)
    for (let i = 0; i < 620; i++) {
      c.fillStyle = i % 3 ? "#dddddd3b" : "#27272748"
      c.fillRect(0, h * r(), w, 0.25 + r() * 0.9)
    }
    grain(c, 72, 73)
  })
  bump.colorSpace = T.NoColorSpace
  return bump
}

function wheel(root: T.Group, scene: T.Scene, bronze: T.Material, bump: T.Texture) {
  const iron = new T.MeshStandardMaterial({
    color: "#474338",
    metalness: 0.85,
    roughness: 0.419,
    bumpMap: bump,
    bumpScale: 0.031,
  })
  const enamel = new T.MeshStandardMaterial({
    color: "#283f38",
    metalness: 0.34,
    roughness: 0.617,
    bumpMap: bump,
    bumpScale: 0.047,
  })
  const polished = new T.MeshStandardMaterial({ color: "#c3b49c", metalness: 0.86, roughness: 0.321 })
  const black = new T.MeshStandardMaterial({ color: "#1e1815", roughness: 0.872 })
  const plate = new T.Group()
  plate.name = "Banding wheel"
  root.add(plate)
  const contactY = wheelTop - 0.505
  const top = wheelTop
  lathe(
    root,
    "Cast base",
    [
      [0.001, -1.704],
      [1.076, -1.704],
      [1.139, -1.679],
      [1.156, -1.626],
      [1.143, -1.58],
      [1.131, -1.553],
      [1.116, -1.487],
      [1.083, -1.47],
      [0.911, -1.457],
      [0.588, -1.453],
      [0.491, -1.431],
      [0, -1.431],
    ],
    enamel,
  )
  ring(root, 1.149, -1.63, 0.007, bronze, "Pinstripe")
  ring(root, 1.125, -1.513, 0.012, iron, "Base reveal")
  lathe(
    root,
    "Bearing",
    [
      [0, -1.458],
      [0.683, -1.458],
      [0.683, -1.397],
      [0.64, -1.384],
      [0.64, -1.296],
      [0, -1.296],
    ],
    iron,
  )
  for (let i = 0; i < 3; i++) ring(root, 0.661, -1.425 + i * 0.035, 0.014, bronze, "Brass race")
  lathe(
    plate,
    "Iron flywheel",
    [
      [0, -1.39],
      [1.365, -1.39],
      [1.416, -1.364],
      [1.418, -1.303],
      [1.43, -1.293],
      [1.43, -1.237],
      [1.397, top],
      [0, top],
    ],
    iron,
    168,
  )
  ring(plate, 1.421, -1.354, 0.007, polished, "Turned lower edge")
  ring(plate, 1.426, -1.29, 0.011, bronze, "Turning line")
  ring(plate, 1.43, -1.248, 0.005, polished, "Bright edge")
  for (let i = 0; i < 6; i++) {
    ring(plate, 0.665 + i * 0.131, top, 0.0048, i % 2 === 0 ? black : bronze, "Alignment circle")
    ring(plate, 0.688 + i * 0.131, top, 0.0025, polished, "Centering guide")
  }
  const ticks: T.BufferGeometry[] = []
  for (let i = 0; i < 96; i++) {
    const a = (i / 96) * TAU
    const mark = new T.BoxGeometry(i % 8 === 0 ? 0.018 : 0.007, 0.003, i % 8 === 0 ? 0.101 : 0.043)
    mark.translate(0, top, 1.362 - (i % 8 === 0 ? 0.024 : 0)).rotateY(a)
    ticks.push(mark)
  }
  part(plate, "Graduations", T.mergeGeometries(ticks), polished)
  for (let i = 0; i < 6; i++) {
    const a = (TAU * i) / 6
    const screw = part(
      plate,
      "Countersunk bolt",
      new T.CylinderGeometry(0.045, 0.04, 0.009, 20),
      bronze,
      1.159 * sin(a),
      top,
      1.159 * cos(a),
    )
    const slot = part(
      plate,
      "Screw slot",
      new T.BoxGeometry(0.054, 0.005, 0.009),
      black,
      screw.position.x,
      top + 0.005,
      screw.position.z,
    )
    slot.rotation.y = 3.781 * i
  }
  const onWheel = contact(scene, 2.233, 2.233, 0.85)
  onWheel.position.set(0, top + 0.008, 0)
  const under = contact(scene, 4.762, 3.641, 0.92)
  under.position.set(0.004, contactY + 0.007, 0)
  return plate
}

function calipers(root: T.Group, bronze: T.Material, bump: T.Texture) {
  const steel = new T.MeshStandardMaterial({
    color: "#86634a",
    metalness: 0.745,
    roughness: 0.327,
    bumpMap: bump,
    bumpScale: 0.034,
  })
  const brass = new T.MeshStandardMaterial({ color: "#dda464", roughness: 0.373, metalness: 0.812 })
  const dark = new T.MeshStandardMaterial({ color: "#22170e", roughness: 0.5, metalness: 0.49 })
  const group = new T.Group()
  group.name = "Outside calipers"
  root.add(group)
  const arm = new T.Shape()
  arm.moveTo(-0.05, 0.038)
  arm.quadraticCurveTo(0.028, 0.124, 0.113, 0.073)
  arm.bezierCurveTo(0.707, -0.173, 1.517, -1.139, 1.314, -1.752)
  arm.quadraticCurveTo(1.249, -1.96, 1.062, -2.089)
  arm.lineTo(1.045, -2.061)
  arm.bezierCurveTo(1.457, -1.59, 0.774, -0.421, -0.031, -0.097)
  arm.quadraticCurveTo(-0.123, -0.041, -0.05, 0.038)
  const shape = new T.ExtrudeGeometry(arm, {
    depth: 0.047,
    bevelThickness: 0.008,
    bevelSize: 0.009,
    bevelSegments: 4,
    curveSegments: 46,
  })
  const arms = [-1, 1].map((side) => {
    const jaw = new T.Group()
    jaw.name = side === 1 ? "Moving leg" : "Reference leg"
    group.add(jaw)
    const piece = part(jaw, "Forged arm", shape, steel, 0, 0, side * 0.034 - 0.0235)
    piece.scale.x = side
    const tip = part(
      jaw,
      "Measuring tip",
      new T.SphereGeometry(0.021, 16, 12),
      brass,
      side * 1.051,
      -2.084,
      side * 0.034,
    )
    tip.scale.set(0.87, 1.329, 1.1)
    tip.rotation.z = side * -0.718
    const path = new T.CubicBezierCurve3(
      new T.Vector3(0.122, -0.052, 0),
      new T.Vector3(0.775, -0.398, 0),
      new T.Vector3(1.363, -1.149, 0),
      new T.Vector3(1.257, -1.659, 0),
    )
    const inlay = part(
      jaw,
      "Inlaid spine",
      new T.TubeGeometry(path, 68, 0.0065, 6, false),
      bronze,
      0,
      0,
      side * 0.034 + 0.032,
    )
    inlay.scale.x = side
    return jaw
  })
  const pin = (
    group: T.Object3D,
    name: string,
    x: number,
    y: number,
    z: number,
    r: number,
    d: number,
    m: T.Material,
  ) => {
    const knob = part(group, name, new T.CylinderGeometry(r, r, d, 48), m, x, y, z)
    knob.rotation.x = PI / 2
    return knob
  }
  pin(group, "Axle", 0, 0, 0, 0.135, 0.162, bronze)
  pin(group, "Washer", 0, 0, 0.089, 0.11, 0.046, dark)
  pin(group, "Knurled lock", 0, 0, 0.126, 0.087, 0.061, brass)
  const head = part(group, "Thumb screw", new T.RoundedBoxGeometry(0.119, 0.018, 0.017, 3, 0.007), dark, 0, 0, 0.153)
  const scale = new T.Group()
  arms[0].add(scale)
  const arc = new T.Shape()
  // The sector travels with the left arm. Leave room above the finial
  // for the complete sweep of the right arm and its pointer.
  arc.absarc(0, 0, 0.625, -2.732, -0.018, false)
  arc.absarc(0, 0, 0.515, -0.018, -2.732, true)
  arc.closePath()
  part(
    scale,
    "Sector",
    new T.ExtrudeGeometry(arc, {
      depth: 0.014,
      bevelThickness: 0.003,
      bevelSize: 0.004,
      bevelSegments: 2,
      curveSegments: 76,
    }),
    brass,
    0,
    0,
    0.079,
  )
  const ticks: T.BufferGeometry[] = []
  for (let i = 0; i < 61; i++) {
    const a = -1.106 + (i * 2.627) / 60
    const h = i % 5 ? 0.041 : 0.087
    ticks.push(new T.BoxGeometry(0.007, h, 0.003).translate(0, -0.62 + h / 2, 0.098).rotateZ(a))
  }
  part(scale, "Incised arc", T.mergeGeometries(ticks), dark)
  for (const [i, jaw] of arms.entries()) {
    const side = i === 0 ? -1 : 1
    const x = 0.489 * side,
      y = -0.302
    pin(jaw, "Scale boss", x, y, 0.087, 0.064, 0.065, steel)
    pin(jaw, "Rivet", x, y, 0.131, 0.039, 0.033, bronze)
    if (i === 1) {
      const arrow = part(jaw, "Pointer", new T.ConeGeometry(0.037, 0.172, 4), dark, x, y, 0.113)
      arrow.rotation.z = 1.019 - PI
    }
  }
  return (t: number) => {
    const reach = glide(t, 0.239, 0.418) * (1 - glide(t, 0.588, 0.737))
    const close = glide(t, 0.414, 0.486) * (1 - glide(t, 0.544, 0.61))
    const turn = glide(t, 0.468, 0.512) * (1 - glide(t, 0.571, 0.617))
    group.position.set(3.16 * (1 - reach) ** 2, 1.918 + 3.13 * (1 - reach), 0.037 - 0.088 * (1 - reach))
    group.rotation.z = 0.173 * (1 - reach)
    const angle = 0.232 * (1 - close)
    arms[0].rotation.z = -angle
    arms[1].rotation.z = angle
    head.rotation.z = 0.52 - 1.629 * turn
  }
}

// The window is a light source, so the same raking sun falls on a new jar.
function windowLight() {
  return label(512, 512, (c, w, h) => {
    c.fillStyle = "#080808"
    c.fillRect(0, 0, w, h)
    c.filter = "blur(5px)"
    c.save()
    c.translate(254, 251)
    c.rotate(-0.355)
    for (let i = -2; i <= 2; i++)
      for (let j = -2; j <= 2; j++) {
        c.fillStyle = j === 0 ? "#ffffff" : "#bfbfbf"
        c.fillRect(-82 + i * 181, -68 + j * 144, 163, 127)
      }
    c.restore()
  })
}

const model = product(
  ({ scene, object, camera, key, rim, fill }) => {
    const bronze = new T.MeshStandardMaterial({ color: "#bf864b", roughness: 0.31, metalness: 0.941 })
    const bump = toolSteel()
    const plate = wheel(object, scene, bronze, bump)
    const ceramic = label(width, height, () => {})
    ceramic.wrapS = T.RepeatWrapping
    const coating = label(64, 256, (c, w, h) => {
      c.fillStyle = "#ffffff"
      c.fillRect(0, 0, w, h)
      c.fillStyle = "#000000"
      c.fillRect(0, 222, w, 34)
    })
    coating.colorSpace = T.NoColorSpace
    const clay = new T.MeshPhysicalMaterial({
      map: ceramic,
      roughness: 0.442,
      metalness: 0.027,
      clearcoat: 0.42,
      clearcoatMap: coating,
      clearcoatRoughness: 0.246,
      bumpMap: relief(),
      bumpScale: 0.061,
    })
    const cap = new T.MeshPhysicalMaterial({
      color: "#3a140e",
      metalness: 0.154,
      roughness: 0.288,
      clearcoat: 0.805,
      clearcoatRoughness: 0.163,
      bumpMap: bump,
      bumpScale: 0.009,
    })
    const jar = vessel(clay, cap, bronze)
    object.add(jar)
    const gauge = calipers(object, bronze, bump)
    const sun = new T.SpotLight(0xffdfae, 149, 17, 0.638, 0.76, 1.377)
    sun.map = windowLight()
    scene.add(sun, sun.target)
    fill.color.set(0xdee5f7)
    fill.groundColor.set(0xf4ba79)
    fill.intensity = 0.616
    rim.color.set(0xffd3aa)
    rim.position.set(-1.67, 3.1, -3.12)
    rim.intensity = 1.446
    key.position.set(-5.9, 2.634, 2.215)
    key.intensity = 1.781
    key.color.set(0xffdbb3)
    scene.environmentIntensity = 0.31
    let identity = ""
    return (t, p) => {
      const code = [p.paper, p.ink, p.accent].join("")
      if (code !== identity) {
        identity = code
        const canvas = ceramic.image as HTMLCanvasElement
        glaze(canvas.getContext("2d")!, p)
        ceramic.needsUpdate = true
        cap.color.set(p.ink).lerp(new T.Color(p.accent), 0.057)
      }
      const ramp = glide(t, 0, 0.268),
        measure = glide(t, 0.228, 0.426),
        down = glide(t, 0.572, 0.784)
      const stop = signOff(t)
      const spin = -0.246 - 8.715 * (1 - glide(t, -0.177, 0.416)) - 0.891 * (1 - glide(t, 0.598, 0.924))
      jar.rotation.y = spin
      plate.rotation.y = spin
      gauge(t)
      sun.position.set(-4.78, 2.772, 2.47)
      sun.target.position.set(1.13 * cos(6.31 * t), 0.82 * sin(6.27 * t), 0.22)
      sun.intensity = 112 + 53 * sin(t * 4.37)
      scene.environmentRotation.y = 0.41 + 0.314 * stop
      camera.position.set(
        1.835 - 3.66 * ramp + 2.045 * measure + 1.734 * down - 3.435 * stop,
        -0.315 + 2.43 * ramp - 1.178 * measure + 0.91 * down - 0.926 * stop,
        2.712 + 1.866 * ramp + 3.363 * measure - 3.67 * down + 2.443 * stop,
      )
      camera.lookAt(
        1.062 * stop - 0.1 + 0.099 * measure,
        -0.343 + 0.596 * ramp - 0.113 * measure + 0.138 * down - 0.678 * stop,
        0.681 * (1 - ramp) + 0.218 * down - 0.218 * stop,
      )
      camera.fov = 32.4
    }
  },
  { slot: "Jar", size },
)

const motion: Motion = {
  id: "kiln-turn",
  name: "Kiln Turn",
  layer: "Sculptures",
  model,
  duration: 8.36,
  poster: 0.977,
  tags: ["object input", "3D", "Three.js", "GLB", "pottery", "clay", "ceramics", "craft", "tea", "Wabi-Sabi", "Hagi"],
  description:
    "Raking sunlight picks out an iron brush drawing and the cracks in a tea jar’s glaze. Brass calipers take its width as the wheel coasts to a stop.",
  defaults: { title: "Hagi", subtitle: "Tea caddy   /   03", ink: "#321E15", paper: "#FFEDCF", accent: "#A33A19" },
  samples: [
    [0.019, "Follow the brush"],
    [0.212, "Catch the glaze"],
    [0.374, "Lower the gauge"],
    [0.512, "Take the width"],
    [0.814, "Find the sun"],
    [0.977, "At rest"],
  ],
  cues: [
    {
      at: 0.003,
      sound: "roll",
      length: 3.28,
      gain: 0.335,
      pitch: -17,
      bend: -7,
      pan: -0.14,
      endPan: 0.118,
      room: 0.212,
    },
    { at: 0.043, sound: "brush", length: 0.88, gain: 0.217, pitch: -7, pan: -0.077, endPan: -0.513 },
    { at: 0.144, sound: "brush", length: 1.08, gain: 0.138, pitch: -9, pan: -0.36, endPan: 0.317 },
    { at: 0.267, sound: "sweep", length: 1.135, gain: 0.14, pitch: -14, pan: 0.525, endPan: 0 },
    { at: 0.401, sound: "gear", length: 0.588, gain: 0.333, pitch: 8, room: 0.17 },
    { at: 0.476, sound: "glass", length: 0.319, gain: 0.183, pitch: -14, room: 0.27, pan: -0.14 },
    { at: 0.487, sound: "glass", length: 0.198, gain: 0.112, pitch: -13, room: 0.21, pan: 0.34 },
    { at: 0.507, sound: "switch", gain: 0.216, pitch: -7 },
    { at: 0.543, sound: "latch", gain: 0.193, pitch: -3 },
    { at: 0.57, sound: "gear", length: 0.416, gain: 0.178, pitch: 4, pan: -0.11, endPan: 0.27 },
    { at: 0.602, sound: "roll", length: 2.17, gain: 0.191, pitch: -19, bend: -7, pan: -0.12, endPan: -0.32 },
    { at: 0.672, sound: "brush", length: 0.77, gain: 0.157, pitch: -6, pan: 0.147, endPan: 0.627 },
    { at: 0.812, sound: "dust", length: 0.93, gain: 0.147, pitch: -3, pan: -0.32 },
    { at: 0.916, sound: "press", gain: 0.094, pitch: -14, pan: -0.31 },
  ],
  draw(c, t, p) {
    ground(c, "#8fa38c")
    model.draw(c, t, p, { at: 0.96, zoom: 0.7, x: 945, y: 440 })
    set(c, p.title, 800, 826, 27, "#1f2a20", { font: "book", weight: 500, align: "center" })
  },
}
export default motion
