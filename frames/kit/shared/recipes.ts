import type { Product } from "./direct.ts"
import type { Mix } from "./sound.ts"
import type { FrameProps, Motion } from "./frame.ts"
import { shot } from "./film.ts"

export const platforms = ["Canvas", "React", "Solid 2", "Prompt"] as const
export type Platform = typeof platforms[number]

export const fields = ["title", "subtitle", "paper", "ink", "accent"] as const
export type TextProps = Pick<FrameProps, typeof fields[number]>

export function settings(props: FrameProps) {
  return { ...Object.fromEntries(fields.map((key)=>[key,props[key]])) as TextProps, ...(props.target?{target:props.target}:{}) }
}

const variable = (id: string) => id.replace(/-(\w)/g, (_, letter: string) => letter.toUpperCase())
const word = (name: string) => (/^(?:[a-z_$][\w$]*|\d+)$/i.test(name) ? name : JSON.stringify(name))
const folder = (path: string) => "./kit/" + path.replace(/^(?:\.\.\/|\.\/|kit\/)/, "")
type Placed = Motion & { path: string }

export function pieceFilm(piece: Placed, { props = piece.defaults, media = {}, mix = {}, object }: {
  props?: Partial<FrameProps>
  media?: Record<string, string>
  mix?: Mix
  object?: Omit<Product, "use"> & { use: Placed }
} = {}) {
  const names = [...(piece.fields ?? fields), ...(piece.defaults.target ? ["target" as const] : [])]
  const look = names.flatMap((name) => {
    const value = props[name] ?? piece.defaults[name]
    return value === undefined ? [] : [[name, value]]
  })
  const { rules = [], level, effects } = mix
  return {
    name: piece.name,
    shots: {
      [variable(piece.id)]: shot(piece, {
        ...Object.fromEntries(look),
        media: Object.keys(media).length ? media : undefined,
        object: object && { use: object.use, frame: object.frame, turn: object.turn, scale: object.scale },
      }),
    },
    music: rules.length
      ? {
          rules,
          level: level ?? 0.57,
          cuts: (piece.chapters ?? piece.samples).map(([at]) => Number((at * piece.duration).toFixed(3))),
        }
      : undefined,
    musicGain: rules.length || level === 1 ? undefined : level,
    effects: effects === 1 ? undefined : effects,
  }
}

export function filmCode(options: object, lead = "export default ", also: string[] = []) {
  const used = new Map<string, string>()
  const print = (value: unknown, pad = ""): string => {
    if (Array.isArray(value)) return "[" + value.map((item) => print(item, pad)).join(", ") + "]"
    if (typeof value !== "object" || !value) return JSON.stringify(value)
    if ("draw" in value) {
      const { id, path } = value as Placed
      used.set(variable(id), folder(path))
      return variable(id)
    }
    if ("use" in value && "options" in value) return "shot(" + print(value.use) + ", " + print(value.options, pad) + ")"
    const rows = Object.entries(value).filter(([, item]) => item !== undefined)
    return "{\n" + rows.map(([name, item]) => pad + "  " + word(name) + ": " + print(item, pad + "  ") + ",\n").join("") + pad + "}"
  }
  const body = print(options)
  return {
    imports: [
      "import { " + ["film", ...also, "shot"].join(", ") + ' } from "./kit/index.ts"',
      ...Array.from(used, ([name, path]) => "import " + name + ' from "' + path + '"'),
    ],
    code: lead + "film(" + body + ")",
  }
}

function indent(text: string, n: number) {
  return text.split("\n").map(line => line ? " ".repeat(n) + line : "").join("\n")
}

/** Produce a complete copy-in example, with no route or build-system assumptions. */
export function recipe(
  motion: Motion & { path: string },
  platform: Platform,
  props: FrameProps = motion.defaults,
  files: readonly string[] = [],
  mix:Mix={},
  casting?:{spec:Product;guest:Placed},
) {
  const module = "./kit/" + motion.path.replace(/^(?:\.\.\/|\.\/|kit\/)/,"")
  if(motion.music)return platform==="Prompt"?motion.music.prompt:[
    'import rule from "'+module+'"',
    'import { arrange, score, waveFile, type Brief } from "./kit/music.ts"',
    "",
    "export function writePart(brief: Brief) {",
    "  const part = arrange(brief, [rule])",
    "  return { cues: part.cues, wav: waveFile(score(part)) }",
    "}",
  ].join("\n")
  const rules=mix.rules??[]
  const media=Object.fromEntries((motion.media??[]).flatMap((slot,i)=>files[i]?[[slot,files[i]]]:[]))
  const options=pieceFilm(motion,{props,media,mix,object:casting&&{...casting.spec,use:casting.guest}})
  const {imports,code}=filmCode(options,"const clip = ",["mount"])
  const component=motion.id.split("-").map(word=>word[0].toUpperCase()+word.slice(1)).join("")+"Film"
  if (platform === "Prompt") {
    const shots = motion.samples.map(([at, label]) => (at * motion.duration).toFixed(2) + "s · " + label).join("\n")
    return [
      "Use the Sodium Frames source in " + module + " to build a " + motion.duration + "-second product shot.",
      motion.description, "",
      ...(casting?["Set the shot’s object to "+JSON.stringify(casting.spec)+".",""]:[]),
      "Keep the original gesture, pacing and material. Use these props.", JSON.stringify(settings(props), null, 2), "",
      ...(files.length ? ["Set these files in media on the shot.",...files.map((file,i)=>(motion.media?.[i]??"Input "+(i+1))+" · "+(file||"Keep original")),""] : []),
      ...rules.flatMap(rule=>["Use the "+rule.name+" BGM framework.",rule.music!.prompt,""]),
      "Land these six moments.", shots, "",
      "Write film.ts with film() and shot() from kit/index.ts, then render it with sodium frames render film.ts film.mp4. Keep the title legible at phone size. Include the editable source with the render.",
    ].join("\n")
  }
  if (platform === "Canvas") return [
    ...imports,'import "./kit/fonts.css"',"",code,"",
    'const canvas = document.createElement("canvas")',
    'canvas.style.width = "100%"',
    "document.body.append(canvas)",
    "const stop = mount(canvas, clip)",
  ].join("\n")
  const react = platform === "React"
  return [
    ...(react ? ['"use client"','import { useEffect, useRef } from "react"'] : ['import { onSettled } from "solid-js"']),
    ...imports,'import "./kit/fonts.css"',"",code,"",
    "export function "+component+"() {",
    ...(react ? [
      "  const canvas = useRef<HTMLCanvasElement>(null)",
      "  useEffect(() => mount(canvas.current!, clip), [])",
    ] : [
      "  let canvas!: HTMLCanvasElement",
      "  onSettled(() => mount(canvas, clip))",
    ]),
    '  return <canvas ref={canvas} role="button" aria-label={clip.name} style={{ width: "100%" }} />',
    "}",
  ].join("\n")
}
