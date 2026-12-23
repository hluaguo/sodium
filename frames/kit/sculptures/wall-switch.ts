import { TAU, mix, range, type Motion } from "../shared/frame.ts"
import { T, product, label } from "../shared/product.ts"
import { alpha, fbm, fitted, hash, noise, props, random, set, step } from "../shared/studio.ts"

const duration = 9,
  fps = 60
const marks = { reveal: 1.05, morning: 1.6, lamp: 3.35, blinds: 5, plaster: 6.65, name: 7.4 }
const contacts = [marks.morning, marks.lamp, marks.blinds, marks.plaster]

function throwAngle(s: number) {
  let angle = 1
  for (const [i, contact] of contacts.entries()) {
    const f = (s - contact) * fps
    const travel = 0.13 * step(f, -13, -5) + 0.92 * step(f, -6, 0) - 0.067 * step(f, 0, 3) + 0.017 * step(f, 3, 8)
    angle += (i % 2 ? 2 : -2) * travel
  }
  return angle * 0.69
}

function foliage() {
  const rand = random(179)
  return label(1024, 576, (c) => {
    c.fillStyle = "#000"
    c.fillRect(0, 0, 1024, 576)
    c.scale(0.64, 0.64)
    function sprig(x: number, y: number, a: number, length: number, depth: number) {
      c.save()
      c.translate(x, y)
      c.rotate(a)
      const bend = (rand() - 0.5) * length * 0.45
      c.beginPath()
      c.moveTo(0, 0)
      c.quadraticCurveTo(length * 0.63, 0, length, bend)
      c.lineWidth = Math.max(4, length * 0.063)
      c.stroke()
      for (const side of [-1, 1]) {
        const k = 0.55 + rand() * 0.45
        if (depth)
          sprig(length * k, bend * k * k, side * (0.22 + 0.69 * rand()), length * (0.52 + rand() * 0.33), depth - 1)
        if (depth > 1) continue
        for (let j = 0; j < 2; j++) {
          c.save()
          c.translate(length * (0.46 + j * 0.54), bend * j * 0.45)
          c.rotate(side * (0.1 + rand() * 1.2))
          c.scale(0.46 + rand() * 0.81, 0.31 + rand() * 0.76)
          c.beginPath()
          c.moveTo(0, 0)
          c.bezierCurveTo(38, -43, 76, -31, 133, 6)
          c.bezierCurveTo(92, 9, 68, 54, 0, 0)
          c.fill()
          c.restore()
        }
      }
      c.restore()
    }
    c.fillStyle = c.strokeStyle = "white"
    c.filter = "blur(19px)"
    sprig(1680, 1080, -2.24, 471, 4)
    sprig(-110, 995, -1.19, 276, 3)
    c.filter = "blur(9px)"
    sprig(-165, -10, 0.42, 390, 3)
    sprig(1770, -98, 2.15, 388, 3)
  })
}

const lighting = `
  varying vec3 point;
  uniform vec4 rooms;
  uniform vec3 lightRay;
  uniform vec2 ball;
  uniform float seconds;
  uniform sampler2D leaves;
  float leaf(vec2 p) {
    vec2 uv = p * vec2(.102,.181) + .5;
    uv += .009 * vec2(sin(2.1*seconds + 4.*uv.y), cos(1.8*seconds + 6.*uv.x));
    return texture2D(leaves, uv).r;
  }
  float blind(vec2 p) {
    float a = p.y + .225*p.x + .047;
    return smoothstep(.16,.44,abs(fract(a/.83)-.5));
  }
  float occlude(float d, float width) {
    return 1. - smoothstep(-width, width, d);
  }
`

const wall = `
  uniform sampler2D grain;
  uniform vec3 wash;
  uniform vec3 finish;
  uniform float front;
  uniform int room;
  float ridge(float d, float w) { return exp(-d*d/(w*w)); }
  vec3 surface(int i, vec2 p, vec3 n) {
    float grit = n.r-.5, cloud = n.g-.5;
    if (i==0) return vec3(.034,.033,.042) + .009*grit;
    if (i==1) {
      float sun = (1. - .7*leaf(p)) * smoothstep(-3.3, -1.9, p.y-.43*p.x);
      return wash * mix(vec3(.65,.69,.76),vec3(1.05,1.03,.97),sun) + .13*grit + .14*cloud;
    }
    if (i==2) {
      float u = p.x + .004*grit;
      float d = abs(mod(u + 1.53, 3.06)-1.53)-1.22;
      float lamp = 1./(1.+.19*dot(p-vec2(2.32,-.91),p-vec2(2.32,-.91)));
      float wood = texture2D(grain, vec2(p.x*1.6+.034*cloud,p.y*.061)).g - .5;
      float moulding = .68*ridge(d+.072,.026) - .76*ridge(d,.024) + .26*ridge(d-.05,.026)
        - .48*ridge(d-.126,.04) + .45*ridge(d-.18,.016) - .81*ridge(d-.204,.012);
      return (vec3(.035,.102,.098)+vec3(.34,.35,.16)*lamp) *
        (1.+moulding*sign(mod(u+1.53,3.06)-1.53)+.34*wood+.11*grit);
    }
    if (i==3) {
      vec2 q = p + vec2(.41, .54) + .028*cloud + .004*grit;
      vec2 size = vec2(2.8,1.4);
      q.x += .5 * size.x * mod(floor(q.y/size.y),2.);
      vec2 b = mod(q,size)-size*.5;
      vec2 edge = size*.5-abs(b);
      vec2 corner = max(vec2(.082)-edge,vec2(0.));
      float d = .082 - length(corner) + max(0.,min(edge.x,edge.y)-.082);
      float variation = texture2D(grain,(q-b)*.143).g-.5;
      float light = 1.-.34*blind(p);
      float glaze = .5+.5*cos(1.45*p.x + .4*p.y + cloud*.53);
      float window = .18*ridge(p.x+.21*p.y+1.63+.35*cloud+variation,.27)
        + .10*ridge(p.x+.21*p.y+2.09+.35*cloud+variation,.073);
      float bevel = (.17*ridge(d-.041,.013)-.075*ridge(d-.069,.041)) * mix(-sign(b.x),sign(b.y),smoothstep(-.085,.085,edge.x-edge.y));
      vec3 tile = vec3(.505,.651,.705)+.18*variation+.022*grit+glaze*glaze*.16+window + bevel;
      return mix(vec3(.49,.54,.55)+.12*grit,tile,smoothstep(.011,.031,d))*light;
    }
    float glow = smoothstep(-3.2,2.5,p.y-.63*p.x);
    return finish * mix(vec3(.79,.72,.67), vec3(1.09,1.08,1.06),glow) + .113*grit + .11*cloud;
  }
  void main() {
    vec2 p = point.xy;
    vec3 n = texture2D(grain,p*.32).rgb;
    n.g = .6*n.g+.4*texture2D(grain,p*.108).g;
    float edge = room == 0 ? .41 : .1;
    float crossfade = smoothstep(-edge,edge,front-.104*(p.x-.32*p.y));
    vec3 color = surface(room,p,n);
    if (front > -1.) color = mix(color,surface(room+1,p,n),crossfade);
    float r = length(p)-1.;
    float contact = .46*occlude(r,.061)+.34*occlude(r,.31)+.1*occlude(r,.83);
    vec2 ray = lightRay.xy;
    float pen = lightRay.z;
    float shadow = max(occlude(length(p-ray*.14)-.98, pen*.14),
      max(occlude(length(p-ray*.38)-.84,pen*.38+.025),occlude(length(p-ray*.61)-.62,pen*.61+.05)));
    vec2 base = ray*.65;
    vec2 shaft = vec2(0.,ball.x)+ray*ball.y-base;
    float k = clamp(dot(p-base,shaft)/max(.001,dot(shaft,shaft)),0.,1.);
    float blur = pen*ball.y;
    shadow = max(shadow,.83*occlude(length(p-base-shaft*k)-mix(.048,.128,k*k),blur));
    color *= (1.-contact) * (1.-shadow*vec3(.42,.43,.4));
    gl_FragColor = vec4(color,1.);
  }
`

const relief = `
  vec2 p = point.xy;
  float z = point.z;
  float radius = length(p);
  vec2 ray = lightRay.xy;
  vec2 projected = p - z*ray;
  float mask = rooms.x*leaf(projected)*.63 + rooms.z*blind(projected)*.56;
  float foot = .65-z;
  vec2 tip = vec2(ball.x,ball.y-z);
  vec2 a = ray*foot;
  vec2 b = vec2(0.,tip.x)+ray*tip.y;
  vec2 axis = b-a;
  float t = clamp(dot(p-a,axis)/max(.0001,dot(axis,axis)),0.,1.);
  float shade = .81*occlude(length(p-a-t*axis)-.048,.014+lightRay.z*max(.03,mix(foot,tip.y,t)));
  shade = max(shade,.89*occlude(length(p-b)-.122,.02+lightRay.z*max(.02,tip.y)));
  if (z < .565) shade = max(shade,occlude(length(p-ray*(.674-z))-.34,.035+lightRay.z*(.674-z)));
  float ao = 1. - .58*occlude(radius-.404,.084)*step(z,.56);
  ao *= 1. - .72*occlude(radius-.905,.076)*step(z,.168);
  ao *= 1. - .64*occlude(length(vec2(abs(p.x)-.619,p.y))-.058,.038)*step(z,.55);
  float recess = exp(-pow(abs(radius-.84)/.016,2.));
  outgoingLight *= ao*(1.-mask)*(1.-.69*shade)*(1.-.22*recess);
  if (radius > .42 && z > .16) outgoingLight += vec3(.045,.022,.009)*dot(rooms,vec4(1.,.45,.36,1.));
  float trace = 1. - smoothstep(1.16,1.61,seconds);
  float arc = 1.92 - 6.65*smoothstep(-.22,1.57,seconds);
  float edge = dot(normalize(p+.00001),vec2(cos(arc),sin(arc)));
  float line = (z-.279)/.017;
  outgoingLight += vec3(1.,.77,.5)*trace*step(.866,radius)*exp(4.*(edge-1.))*
    (4.1*exp(-line*line)+.074*exp(-line*line*.024));
`

const finishes = ["walnut", "porcelain", "brass", "wall"] as const
type Finish = (typeof finishes)[number]
const sizeOf = (kind: Finish) => (kind === "wall" ? 768 : 512)
const grains = new Map<Finish, Uint8ClampedArray<ArrayBuffer>>()

function* grow(kind: Finish) {
  const size = sizeOf(kind)
  const data = new Uint8ClampedArray(size * size * 4)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = y * size + x
      const grit = hash(x, y) - 0.5
      const f = fbm(x / 56, y / 56) - 0.46
      const r = Math.hypot(x - 256, y - 256)
      if (kind === "wall") {
        const aggregate = fbm(x / 6, y / 6, 3) - 0.43
        const pits = Math.max(0, 0.29 - noise(x / 2.2, y / 2.2))
        data.set([128 + 88 * grit + 176 * aggregate - 406 * pits, 128 + 245 * f, 0, 255], 4 * i)
      } else if (kind === "walnut") {
        const v = y + 0.18 * x + 19 * f
        const a = 96 + 41 * f + 17 * grit + 44 * (noise(x / 42, v * 0.58) - 0.5) + 11 * Math.sin(v * 0.48)
        data.set([a, a * 0.56, a * 0.31, 255], 4 * i)
      } else if (kind === "brass") {
        const a = 192 + 42 * f + 26 * grit + 9 * Math.sin(2.8 * r) + 20 * (noise(x / 9, y / 9) - 0.5)
        data.set([a, a * 0.763, a * 0.455, 255], 4 * i)
      } else {
        const a = 238 + 14 * f + 6 * grit - 25 * step(grit, 0.48, 0.5)
        data.set([a, a - 6, a - 20, 255], 4 * i)
      }
    }
    yield
  }
  grains.set(kind, data)
}

const breathe = () =>
  new Promise<void>((resolve) => {
    const { port1, port2 } = new MessageChannel()
    port1.onmessage = () => {
      port1.close()
      resolve()
    }
    port2.postMessage(0)
  })
let growing: Promise<void> | undefined
async function growAll() {
  let since = performance.now()
  for (const kind of finishes) {
    if (grains.has(kind)) continue
    for (const _ of grow(kind)) {
      if (performance.now() - since < 5) continue
      await breathe()
      since = performance.now()
    }
  }
  model.geometry(0, defaults)
  await breathe()
  await model.warm(defaults)
}

function texture(kind: Finish) {
  const size = sizeOf(kind)
  if (!grains.has(kind)) for (const _ of grow(kind));
  const map = label(size, size, (c) => c.putImageData(new ImageData(grains.get(kind)!, size, size), 0, 0))
  if (kind === "wall") {
    map.colorSpace = T.NoColorSpace
    map.wrapS = map.wrapT = T.MirroredRepeatWrapping
  }
  return map
}

const model = product(({ object, scene, camera, key, rim, fill }) => {
  const uniforms = {
    rooms: { value: new T.Vector4() },
    lightRay: { value: new T.Vector3() },
    seconds: { value: 0 },
    ball: { value: new T.Vector2() },
    leaves: { value: foliage() },
    grain: { value: texture("wall") },
    wash: { value: new T.Color() },
    finish: { value: new T.Color() },
    front: { value: -1 },
    room: { value: 0 },
  }
  const room = new T.Mesh(
    new T.PlaneGeometry(14, 9),
    new T.ShaderMaterial({
      uniforms,
      vertexShader: `varying vec3 point; void main(){point = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: lighting + wall,
    }),
  )
  scene.add(room)

  function material(color: string, metalness: number, roughness: number, map: T.Texture | null = null, bumpScale = 0) {
    const m = new T.MeshStandardMaterial({ color, metalness, roughness, map, bumpMap: map, bumpScale })
    m.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms)
      shader.vertexShader =
        "varying vec3 point;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\npoint = (modelMatrix * vec4(position,1.)).xyz;",
        )
      shader.fragmentShader =
        lighting + shader.fragmentShader.replace("#include <opaque_fragment>", relief + "\n#include <opaque_fragment>")
    }
    return m
  }
  const wood = material("#ffffff", 0.04, 0.38, texture("walnut"), 0.019)
  const china = material("#ffffff", 0, 0.176, texture("porcelain"), 0.043)
  const brass = material("#ffffff", 0.86, 0.304, texture("brass"), 0.012)
  const worn = material("#e7be81", 0.93, 0.224)
  const deep = material("#281909", 0.64, 0.49)
  const lever = new T.Group()
  lever.name = "Toggle"
  lever.position.z = 0.65
  object.add(lever)

  function mount(name: string, geo: T.BufferGeometry, m: T.Material, parent: T.Object3D = object) {
    const part = new T.Mesh(geo, m)
    part.name = name
    parent.add(part)
    if (m === brass || m === wood || m === china) {
      const k = m === brass ? 1.19 : 0.494
      const { position, uv } = geo.attributes
      for (let i = 0; i < position.count; i++) uv.setXY(i, 0.5 + k * position.getX(i), 0.5 + k * position.getY(i))
    }
    return part
  }
  function turn(name: string, m: T.Material, profile: number[][], parent: T.Object3D = object) {
    const points = profile.map(([x, y]) => new T.Vector2(x, y))
    return mount(name, new T.LatheGeometry(points, 160).rotateX(Math.PI / 2), m, parent)
  }
  function wire(r: number, z: number, width: number, m: T.Material) {
    return mount("Bead", new T.TorusGeometry(r, width, 10, 144).translate(0, 0, z), m)
  }

  turn("Walnut pattress", wood, [
    [0, 0.003],
    [0.969, 0.003],
    [0.995, 0.012],
    [1, 0.024],
    [1, 0.059],
    [0.998, 0.073],
    [0.988, 0.083],
    [0.982, 0.084],
    [0.98, 0.095],
    [0.967, 0.101],
    [0.952, 0.132],
    [0.941, 0.144],
    [0.917, 0.149],
    [0.89, 0.15],
    [0, 0.15],
  ])
  wire(0.982, 0.088, 0.004, deep)
  turn("Porcelain rose", china, [
    [0.37, 0.15],
    [0.85, 0.15],
    [0.873, 0.159],
    [0.888, 0.178],
    [0.89, 0.19],
    [0.887, 0.205],
    [0.87, 0.215],
    [0.867, 0.224],
    [0.878, 0.234],
    [0.891, 0.253],
    [0.892, 0.269],
    [0.885, 0.291],
    [0.87, 0.308],
    [0.85, 0.315],
    [0.84, 0.32],
    [0.829, 0.334],
    [0.818, 0.363],
    [0.8, 0.394],
    [0.775, 0.426],
    [0.744, 0.455],
    [0.7, 0.488],
    [0.65, 0.515],
    [0.6, 0.534],
    [0.536, 0.55],
    [0.478, 0.556],
    [0.435, 0.557],
    [0.415, 0.55],
    [0.395, 0.538],
    [0.37, 0.537],
    [0.37, 0.15],
  ])
  wire(0.397, 0.552, 0.009, deep)
  turn("Turned brass bezel", brass, [
    [0.249, 0.542],
    [0.378, 0.542],
    [0.392, 0.555],
    [0.395, 0.571],
    [0.389, 0.588],
    [0.362, 0.6],
    [0.36, 0.612],
    [0.357, 0.644],
    [0.347, 0.665],
    [0.324, 0.684],
    [0.3, 0.695],
    [0.267, 0.7],
    [0.25, 0.7],
    [0.249, 0.542],
  ])
  wire(0.386, 0.585, 0.007, worn)
  wire(0.359, 0.616, 0.005, deep)
  wire(0.351, 0.655, 0.006, worn)
  wire(0.279, 0.699, 0.004, deep)
  const plate = new T.Shape()
  plate.absarc(0, 0, 0.267, 0, TAU, false)
  const slot = new T.Path()
  slot.absarc(0, 0.115, 0.078, Math.PI, 0, true)
  slot.absarc(0, -0.115, 0.078, 0, Math.PI, true)
  slot.closePath()
  plate.holes.push(slot)
  mount(
    "Slotted escutcheon",
    new T.ExtrudeGeometry(plate, {
      depth: 0.03,
      bevelSegments: 3,
      bevelSize: 0.007,
      bevelThickness: 0.007,
      curveSegments: 48,
    }).translate(0, 0, 0.667),
    brass,
  )
  mount("Socket", new T.CircleGeometry(0.27, 80).translate(0, 0, 0.566), deep)
  for (const side of [-1, 1]) {
    const screw = new T.Group()
    object.add(screw)
    screw.position.set(0.619 * side, 0, 0.527)
    screw.rotation.y = 0.34 * side
    screw.rotation.z = side === 1 ? 0.61 : -0.22
    mount("Countersink", new T.TorusGeometry(0.061, 0.009, 12, 48), deep, screw)
    turn(
      "Screw",
      brass,
      [
        [0, -0.018],
        [0.056, -0.011],
        [0.057, 0.004],
        [0.053, 0.01],
        [0.046, 0.014],
        [0.024, 0.017],
        [0, 0.017],
      ],
      screw,
    )
    mount("Drive", new T.BoxGeometry(0.105, 0.012, 0.008).translate(0, 0, 0.014), deep, screw)
  }
  const polish = new T.MeshStandardMaterial({ color: "#d9a75c", metalness: 0.92, roughness: 0.19 })
  const bakelite = new T.MeshStandardMaterial({ color: "#21150f", roughness: 0.18, metalness: 0.16 })
  mount("Trunnion", new T.CylinderGeometry(0.081, 0.081, 0.124, 64).rotateZ(Math.PI / 2), bakelite, lever)
  turn(
    "Spindle",
    polish,
    [
      [0.056, 0.036],
      [0.056, 0.116],
      [0.054, 0.14],
      [0.044, 0.153],
      [0.037, 0.344],
      [0.048, 0.393],
      [0.059, 0.398],
      [0.062, 0.409],
      [0.058, 0.42],
      [0.066, 0.436],
      [0.078, 0.444],
      [0.08, 0.478],
      [0, 0.478],
    ],
    lever,
  )
  mount("Bakelite grip", new T.SphereGeometry(0.126, 64, 40).translate(0, 0, 0.566), bakelite, lever)

  const lamps = [
    { ray: [0.84, -0.72, 0.144], color: "#fff0cc", power: 3.48, env: 0.48 },
    { ray: [-1.12, 0.48, 0.51], color: "#ffb362", power: 2.4, env: 0.142 },
    { ray: [0.61, -0.87, 0.24], color: "#c7ebff", power: 2.46, env: 0.46 },
    { ray: [0.79, -0.57, 0.35], color: "#ffe2bd", power: 2.14, env: 0.49 },
  ]
  const lights = lamps.map(({ ray, color }, i) => {
    const source = i === 0 ? key : i === 1 ? rim : new T.DirectionalLight()
    source.position.set(-ray[0], -ray[1], 1)
    source.color.set(color)
    if (!source.parent) scene.add(source)
    return source
  })
  camera.fov = 22.4
  fill.color.set("#c2dcff")
  fill.groundColor.set("#ffcca1")
  return (progress, p) => {
    const s = progress * duration,
      angle = throwAngle(s)
    lever.rotation.x = angle
    uniforms.seconds.value = s
    uniforms.ball.value.set(-0.566 * Math.sin(angle), 0.65 + 0.566 * Math.cos(angle))
    uniforms.wash.value.set(p.paper).convertLinearToSRGB()
    uniforms.finish.value.set(p.accent).convertLinearToSRGB()
    const index = contacts.filter((at) => s >= at + 0.55).length
    const u = index === contacts.length ? 0 : range(s, contacts[index], contacts[index] + 0.55)
    const sweep = mix(u, step(u, 0, 1), 0.22)
    uniforms.room.value = index
    uniforms.front.value = mix(-1, 1, sweep)
    const light = step(sweep, 0.25, 0.75)
    const ray = uniforms.lightRay.value.setScalar(0)
    let env = 0
    lamps.forEach(({ power, ray: [x, y, z], env: level }, i) => {
      const w = i === index ? light : i === index - 1 ? 1 - light : 0
      uniforms.rooms.value.setComponent(i, w)
      lights[i].intensity = w * power
      env += w * level
      ray.set(ray.x + x * w, ray.y + y * w, ray.z + z * w)
    })
    if (!index) ray.set(0.84, -0.72, 0.144)
    scene.environmentIntensity = env + (1 - step(s, 1.6, 1.97)) * (0.001 + 0.097 * step(s, marks.reveal, 1.46))
    scene.environmentRotation.y = 0.51 + 0.43 * progress
    fill.intensity = 0.62 * env
    key.intensity += 0.26 * (step(s, 1.21, 1.5) - step(s, 1.6, 1.87))
    camera.position.set(1.38 - 2.39 * step(progress, -0.25, 1.24), 0.57 + 0.19 * Math.sin(progress * 4.7), 12.45)
    camera.lookAt(0, 0, 0.14)
  }
})

const defaults = props("House Light", "", "#efe2cb", "#2b140b", "#dca483")

const motion: Motion = {
  id: "wall-switch",
  name: "Wall Switch",
  layer: "Sculptures",
  duration,
  model,
  prepare: () => (growing ??= growAll()),
  description:
    "Light traces the rim of a porcelain wall switch. Each throw of its brass lever lights a different room.",
  tags: ["switch", "porcelain", "brass", "light", "shadow", "interior", "toggle", "three.js", "GLB", "product"],
  defaults,
  fields: ["title", "paper", "ink", "accent"],
  timing: { fps, marks },
  poster: 2.5 / duration,
  samples: [
    [0.09, "Trace the rim"],
    [1.58 / duration, "Lift the lever"],
    [0.29, "Let the sun in"],
    [0.45, "Light the lamp"],
    [0.65, "Catch the blinds"],
    [0.94, "Hold on plaster"],
  ],
  cues: contacts.map((at, i) => ({
    at: at / duration,
    sound: "switch",
    pitch: i % 2 ? -6 : -8,
    gain: 0.46,
    room: 0.18,
  })),
  draw(c, t, p) {
    model.draw(c, t, p)
    const type = { font: "times", align: "center", track: 0.45 } as const
    alpha(c, step(t * duration, marks.name, 7.9), () =>
      set(c, p.title, 800, 774, fitted(c, p.title, 38, 640, type), p.ink, type),
    )
  },
}
export default motion
