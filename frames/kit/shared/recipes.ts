import type { Product } from "./direct.ts"
import type { Mix } from "./sound.ts"
import type { FrameProps, Motion } from "./frame.ts"

export const platforms = ["Canvas", "React", "Solid 2", "Prompt"] as const
export type Platform = typeof platforms[number]

export const fields = ["title", "subtitle", "paper", "ink", "accent"] as const
export type TextProps = Pick<FrameProps, typeof fields[number]>

export function settings(props: FrameProps) {
  return { ...Object.fromEntries(fields.map((key)=>[key,props[key]])) as TextProps, ...(props.target?{target:props.target}:{}) }
}

function embed(props: FrameProps) {
  const values = fields.map(key => "  " + key + ": " + JSON.stringify(props[key]) + ",")
  if(props.target)values.push("  target: "+JSON.stringify(props.target)+",")
  return "{\n" + values.join("\n") + "\n}"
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
  casting?:{spec:Product;path:string},
) {
  const module = "./kit/" + motion.path.replace(/^(?:\.\.\/|\.\/|kit\/)/,"")
  if(motion.music)return platform==="Prompt"?motion.music.prompt:[
    'import rule from "'+module+'"',
    'import { arrange, type Brief } from "./kit/shared/music.ts"',
    'import { score, waveFile } from "./kit/shared/sound.ts"',
    "",
    "// Use your product’s scale degrees, tempo and cut times.",
    "export function writePart(brief: Brief) {",
    "  const part = arrange(brief, [rule])",
    "  return { cues: part.cues, wav: waveFile(score(part)) }",
    "}",
  ].join("\n")
  const rules=mix.rules??[]
  const component = motion.id.split("-").map(word=>word[0].toUpperCase()+word.slice(1)).join("")+"Film"
  const imports = [
    'import '+(casting?'stage':'piece')+' from "'+module+'"',
    ...(casting?[
      'import guest from "./kit/'+casting.path.replace(/^(?:\.\.\/|\.\/|kit\/)/,"")+'"',
      'import { direct, draft } from "./kit/index.ts"',
    ]:[]),
    ...rules.map((rule,i)=>'import rule'+i+' from "./kit/bgm/'+rule.id+'.ts"'),
    'import { mount } from "./kit/shared/playback.ts"',
  ]
  const media = files.length ? ", files: " + JSON.stringify(files.map(name=>name||null)) : ""
  const values = (casting?'const piece = direct(draft([stage], { object: '+JSON.stringify(casting.spec)+' }), [stage, guest])\n':"")+"const props = " + embed(props)
  const custom=rules.length||mix.effects!==undefined&&mix.effects!==1||mix.level!==undefined&&mix.level!==1
  const audio=custom?", mix: { rules: ["+rules.map((_,i)=>"rule"+i).join(", ")+"], level: "+(mix.level??1)+", effects: "+(mix.effects??1)+" }":""
  const start = "mount(canvas, piece, { props"+media+audio+" })"
  if (platform === "Prompt") {
    const shots = motion.samples.map(([at, label]) => (at * motion.duration).toFixed(2) + "s · " + label).join("\n")
    return [
      "Use the Sodium Frames source in " + module + " to build a " + motion.duration + "-second product shot.",
      motion.description, "",
      ...(casting?["Set the shot’s object to "+JSON.stringify(casting.spec)+".",""]:[]),
      "Keep the original gesture, pacing and material. Use these props.", JSON.stringify(settings(props), null, 2), "",
      ...(files.length ? ["Load these local inputs with openMedia().",...files.map((file,i)=>(motion.media?.[i]??"Input "+(i+1))+" · "+(file||"Keep original")),""] : []),
      ...rules.flatMap(rule=>["Use the "+rule.name+" BGM framework.",rule.music!.prompt,""]),
      "Land these six moments.", shots, "",
      "Use paint() in kit/shared/frame.ts for exact frames and score() in kit/shared/sound.ts for stereo audio. Keep the title legible at phone size. Include the editable source with the render.",
    ].join("\n")
  }
  if (platform === "Canvas") return [
    ...imports,"",
    'const canvas = document.createElement("canvas")',
    "canvas.width = 1600", "canvas.height = 900",
    'canvas.style.cssText = "display:block;width:100%;height:auto"',
    "document.body.append(canvas)",
    values,"",
    "const dispose = " + start,
    "// Click once to enable sound, then click to pause or resume.",
    "// Call dispose() when removing the canvas.",
  ].join("\n")
  const react = platform === "React"
  const setup=[values,"return "+start]
  return [
    ...(react ? ['"use client"','import { useEffect, useRef } from "react"'] : ['import { onSettled } from "solid-js"']),
    ...imports, "",
    "export function "+component+"() {",
    ...(react ? [
      "  const ref = useRef<HTMLCanvasElement>(null)",
      "  useEffect(() => {",
      "    const canvas = ref.current!",
    ] : [
      "  let canvas!: HTMLCanvasElement",
      "  onSettled(() => {",
    ]),
    indent(setup.join("\n"),4),
    react ? "  }, [])" : "  })",
    '  return <canvas ref={'+(react ? "ref" : "canvas")+'} width={1600} height={900}',
    '    role="button" aria-label={piece.name}',
    '    style={{ width: "100%", height: "auto" }} />',
    "}",
  ].join("\n")
}
