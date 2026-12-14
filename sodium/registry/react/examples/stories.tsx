import { Stories, type Story } from "@/components/ui/stories"

const line = (count: number, draw: (i: number) => string) => Array.from({ length: count }, (_, i) => draw(i)).join("")
function noise(i: number) {
  const n = Math.sin(i * 41.83 + 9.52) * 43758.5453
  return n - Math.floor(n)
}
function mist(start: number, end: number) {
  return `<linearGradient id="fog${start}" gradientUnits="userSpaceOnUse" x2="0" y1="${start}" y2="${end}">
  <stop stop-color="#e4eae6" stop-opacity="0"/><stop offset="1" stop-color="#e4eae6"/></linearGradient>
  <rect width="500" height="800" fill="url(#fog${start})"/>`
}
const flock = `<g fill="#182328"><path id="bird" d="M0 0q9-2 13 4q1-5 12-7q-9 4-12 10Q8 2 0 0Z"/>
<use href="#bird" transform="translate(42 -13) scale(.68)"/><use href="#bird" transform="translate(24 21) scale(.46)"/></g>`

function wood(base: number, slope: number, height: number, color: string) {
  const ridge = (x: number) =>
    Math.round(base + slope * (x - 250) + Math.sin(x / 47 + base) * 9 + Math.cos(x / 20) * 3 + Math.sin(x / 8.1) * 1.4)
  return `<g fill="${color}"><path d="M-20 820${line(56, (i) => `L${i * 10 - 20} ${ridge(i * 10 - 20)}`)}V820Z"/>
  ${line(110, (i) => {
    const x = Math.round(i * 5 - 18 + 6 * noise(i))
    return `<use href="#fir" transform="translate(${x} ${ridge(x) + 4}) scale(${Math.round(height * (0.32 + noise(i + base) * 0.68)) / 100})"/>`
  })}</g>`
}

function print(sky: string, horizon: string, scene: string) {
  return (
    "data:image/svg+xml," +
    encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="500" height="800" viewBox="0 0 500 800">
    <defs>
      <linearGradient id="sky" x2="0" y2="1"><stop stop-color="${sky}"/><stop offset=".58" stop-color="${horizon}"/><stop offset="1" stop-color="#43535a"/></linearGradient>
      <filter id="rock"><feTurbulence baseFrequency=".018 .026" numOctaves="5" seed="9" result="n"/>
        <feDisplacementMap in="SourceGraphic" in2="n" scale="36" xChannelSelector="R" yChannelSelector="G"/></filter>
      <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".62" numOctaves="3" stitchTiles="stitch"/>
        <feColorMatrix type="saturate" values="0"/></filter>
      <path id="fir" d="M0 -100l-3 19 2 -1 -5 9 3 -1 -4 9 4 -3 -7 11 6 -2 -7 11 5 -2 -8 11 7 -3 -8 10 7 -3 -10 13 8 -3 -10 12 11 -3 -14 14 21 -4V0h4v-7l19 4 -12 -13 9 3 -9 -11 7 2 -9 -13 8 3 -9 -11 7 3 -8 -11 5 2 -8 -12 6 5 -5 -12 4 2 -5 -10 3 1Z"/>
    </defs>
    <rect width="500" height="800" fill="url(#sky)"/>${scene}
    <rect width="500" height="800" filter="url(#grain)" opacity=".24" style="mix-blend-mode:overlay"/>
  </svg>`)
  )
}

const ridge = print(
  "#283a46",
  "#f5f1df",
  `
  <circle cx="357" cy="205" r="65" fill="#fffbed"/>
  <path d="M0 380L100 258 230 345 428 258 510 317V600H0Z" fill="#71848b" filter="url(#rock)"/>
  <g filter="url(#rock)">
    <path fill="#e7ece9" d="M-30 352L54 277 99 262 155 166 234 268 264 269 354 372 413 395 535 502 530 710H-30Z"/>
    <path fill="#182934" d="M-30 540L63 360 123 291 155 166 234 268 264 269 354 372 413 395 535 502V680H-30Z"/>
    <path fill="#647983" d="M-20 441L64 290 52 350 112 275 152 196 106 333 81 344 65 408 127 326 87 423 17 508ZM169 208L237 292 295 376 253 337 211 293 260 401 185 296 194 302Z"/>
    <path fill="#dfe6e3" d="M-20 357L70 270 42 310 112 246 91 294 147 209 82 337 109 291 59 353 75 316 0 398ZM155 175L182 291 212 335 180 304 194 351 226 378 172 343 142 388 171 311 146 269ZM241 274L267 274 347 367 377 378 424 426 328 378Z"/>
    <path fill="#97a9ad" d="M-20 538L36 436 71 401 12 492 122 374 95 440 119 417 64 546ZM510 341L399 388 304 472 231 515 510 548Z"/>
  </g>
  ${mist(344, 540)}
  ${wood(557, -0.28, 29, "#3c5056")}${wood(599, 0.36, 57, "#1c2d32")}${wood(719, -0.39, 115, "#0b161b")}
  <g transform="translate(58 169) scale(.8)">${flock}</g>`,
)

const valley = print(
  "#879999",
  "#f2f1e6",
  `
  <path d="M-20 130L156 204 289 273 502 209 540 810H-20Z" fill="#7e9191" filter="url(#rock)"/>
  ${mist(148, 328)}
  ${wood(300, -0.31, 32, "#4c6362")}
  ${mist(207, 346)}
  ${wood(417, 0.44, 58, "#344d50")}
  ${mist(248, 475)}
  ${wood(516, -0.54, 79, "#23383c")}
  ${mist(369, 576)}
  ${wood(629, 0.43, 117, "#1c2e30")}${wood(745, -0.56, 178, "#101f23")}
  <g transform="translate(215 271) scale(1.25)">${flock}</g>`,
)

const lake = print(
  "#071323",
  "#abbfc1",
  `
  ${line(100, (i) => `<circle cx="${Math.round(noise(i) * 500)}" cy="${Math.round(noise(i + 1) * 290)}" r="${(0.35 + noise(i + 2)).toFixed(2)}" fill="white" opacity=".65"/>`)}
  <circle cx="177" cy="226" r="52" fill="#fbf8e7"/>
  <g filter="url(#rock)">
    <path fill="#536b76" d="M-20 291L154 372 255 339 288 346 464 232 520 258V510H-20Z"/>
    <path fill="#243941" d="M-20 312L73 338 243 421 427 339 520 266V510H-20Z"/>
  </g>
  <linearGradient id="water" x2="0" y2="1"><stop stop-color="#69818c"/><stop offset="1" stop-color="#071522"/></linearGradient>
  <rect y="414" width="500" height="390" fill="url(#water)"/>
  ${line(114, (i) => `<path d="M${Math.round(noise(i) * 500)} ${417 + 2 * i}h${Math.round(noise(i + 2) * 76)}" stroke="#182d3b" opacity=".27"/>`)}
  ${line(130, (i) => `<path stroke="#f9f7db" stroke-opacity="${(0.85 - i / 155).toFixed(2)}" stroke-width="1.65" d="M${Math.round(175 + (noise(i) - 0.5) * (38 + i) - noise(i + 12) * 29)} ${Math.round(417 + 1.8 * i)}h${Math.round(6 + noise(i + 12) * 51)}"/>`)}
  <path fill="#19242b" d="M267 489H354L341 500H280ZM313 483V359L273 483ZM318 481V393L348 481Z"/>
  <path fill="#152b35" opacity=".45" d="M276 503H343L301 510L339 515 316 520 331 531 311 527 327 549 316 544 312 566 295 529 307 525 290 520 302 514Z"/>
  ${wood(787, -0.42, 61, "#0e191e")}`,
)

const items: Story[] = [
  {
    id: "ridge",
    label: "06:18",
    title: "First light on the north face.",
    src: ridge,
    alt: "Snow peaks and a pale sun above dark pines",
  },
  {
    id: "valley",
    label: "12:42",
    title: "By noon, we lost the trail.",
    src: valley,
    alt: "Birds between layers of pine forest and fog",
  },
  {
    id: "lake",
    label: "21:06",
    title: "We sailed home by moonlight.",
    src: lake,
    alt: "A sailboat crosses the still lake under a full moon",
  },
]

export function Example() {
  return <Stories label="A day in the Alps" items={items} interval={6000} />
}
