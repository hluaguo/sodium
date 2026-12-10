/**
 * Bake two views of a fluted surface under opposite grazing lights. Instances
 * share the raster; subsequent light changes only crossfade the displayed plates.
 */
let atlas: HTMLCanvasElement | null | undefined
const width = 768
const height = 384
const vertex = `
attribute vec2 position;
varying vec2 uv;
void main() {
  uv = 0.5 + 0.5 * position;
  gl_Position = vec4(position, 0.0, 1.0);
}`
const fragment = `
precision mediump float;
varying vec2 uv;
uniform float side;
void main() {
  vec2 p = vec2(uv.x * 2.0 - 1.0, uv.y - 0.5);
  // Wide ribbon folds bend around a diagonal spine. Derivatives form normals
  // analytically, so even the hairline ridges have a continuous light response.
  float sweep = 2.8 * p.x + 1.7 * p.y;
  float bend = 3.2 * p.y - 1.45 * p.x;
  float phase = 19.0 * (p.y + 0.12 * p.x + 0.28 * sin(sweep) + 0.08 * cos(bend));
  float ridge = sin(phase);
  float slope = 1.7 * cos(phase) / (0.55 + abs(ridge));
  vec3 n = normalize(vec3(-slope * (0.12 + 0.784 * cos(sweep) + 0.116 * sin(bend)),
                          -slope * (1.0 + 0.476 * cos(sweep) - 0.256 * sin(bend)), 1.0));
  vec3 light = normalize(vec3(-0.35 * side, 0.85 * side, 0.55));
  float diffuse = max(dot(n, light), 0.0);
  float gloss = pow(max(dot(n, normalize(light + vec3(0., 0., 1.))), 0.), 18.);
  float etch = 0.93 + 0.07 * cos(phase * 13.);
  float v = (0.12 + 0.52 * diffuse + 0.22 * gloss) * etch;
  gl_FragColor = vec4(vec3(v), 1.0);
}`

function bakeAtlas() {
  const surface = document.createElement("canvas")
  surface.width = width * 2
  surface.height = height
  const gl = surface.getContext("webgl", { alpha: false, antialias: false, depth: false, stencil: false })
  if (!gl) return null
  try {
    const program = gl.createProgram()
    if (!program) return null
    for (const [type, source] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ] as const) {
      const shader = gl.createShader(type)
      if (!shader) return null
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      gl.attachShader(program, shader)
      gl.deleteShader(shader)
    }
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null
    gl.useProgram(program)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    const pos = gl.getAttribLocation(program, "position")
    gl.enableVertexAttribArray(pos)
    gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0)
    const side = gl.getUniformLocation(program, "side")
    for (let i = 0; i < 2; i++) {
      gl.viewport(i * width, 0, width, height)
      gl.uniform1f(side, i === 0 ? 1 : -1)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }
    const raster = document.createElement("canvas")
    raster.width = surface.width
    raster.height = surface.height
    const context = raster.getContext("2d")
    if (!context || gl.isContextLost()) return null
    context.drawImage(surface, 0, 0)
    return raster
  } finally {
    gl.getExtension("WEBGL_lose_context")?.loseContext()
  }
}

/** The CSS poster is already visible during SSR and when WebGL is unavailable. */
export function mountRelief(root: HTMLElement) {
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry?.isIntersecting) return
    observer.disconnect()
    if (atlas === undefined) atlas = bakeAtlas()
    if (!atlas) return
    for (const [i, canvas] of root.querySelectorAll<HTMLCanvasElement>("[data-sd-relief-plate]").entries()) {
      canvas.width = width
      canvas.height = height
      const target = canvas.getContext("2d")
      if (!target) return
      target.drawImage(atlas, i * width, 0, width, height, 0, 0, width, height)
    }
    root.dataset.renderer = "webgl"
  })
  observer.observe(root)
  return () => observer.disconnect()
}
