import { saved, savePiece } from "./saved.ts"
import type { Entry } from "../registry.ts"

const shapes = {
  cube:'<path d="m12 2.5 8.5 4.75v9.5L12 21.5l-8.5-4.75v-9.5zM3.5 7.25 12 12l8.5-4.75M12 12v9.5"/>',
  terminal:'<rect x="2.5" y="4" width="19" height="16" rx="2.8"/><path d="m6.5 9 3.25 3-3.25 3m6.5 0h4"/>',
  palette:'<circle cx="9.25" cy="9.25" r="6.45"/><circle cx="14.75" cy="14.75" r="6.45"/>',
  filter:'<path d="M3 7h3m5 0h10M3 17h10m5 0h3"/><circle cx="8.5" cy="7" r="2.5"/><circle cx="15.5" cy="17" r="2.5"/>',
  note:'<path d="M9 17V5l11-2v12M9 9l11-2"/><ellipse cx="5.75" cy="17.5" rx="3.25" ry="2.75"/><ellipse cx="16.75" cy="15.5" rx="3.25" ry="2.75"/>',
  film:'<rect x="2.5" y="4" width="19" height="16" rx="2.7"/><path d="m10 9 5 3-5 3Z" fill="currentColor"/>',
  book: '<path d="M12 6Q7 2 2 5v14q5-3 10 0 5-3 10 0V5q-5-3-10 1zm0 0v13"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>',
  search: '<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16.5 16 5 5"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  dense: '<path d="M3.5 5h3m4 0h3m4 0h3m-17 7h3m4 0h3m4 0h3m-17 7h3m4 0h3m4 0h3" stroke-width="3.5" stroke-linecap="square"/>',
  bookmark: '<path d="M5.5 20.5V5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v15.5L12 16l-6.5 4.5Z"/>',
  basket: '<path d="M4 9h16l-1.5 9.6a2 2 0 0 1-2 1.7h-9a2 2 0 0 1-2-1.7zM8 9l3-6m5 6-3-6"/>',
  back: '<path d="M20 12H4m7-7-7 7 7 7"/>',
  arrow: '<path d="M4 12h16m-7-7 7 7-7 7"/>',
  previous: '<path d="m15 5-7 7 7 7"/>',
  next: '<path d="m9 5 7 7-7 7"/>',
  play: '<path d="M7 4.8q0-1.5 1.25-.78l12 7.2q1.25.78 0 1.56l-12 7.2Q7 20.7 7 19.2z" fill="currentColor"/>',
  pause:'<rect x="5.5" y="4" width="4" height="16" rx="1" fill="currentColor"/><rect x="14.5" y="4" width="4" height="16" rx="1" fill="currentColor"/>',
  audio: '<path d="M3 9h4l5-4v14l-5-4H3zm12-1a6 6 0 0 1 0 8M18 4a11 11 0 0 1 0 16"/>',
  muted: '<path d="M2 9h4l5-4v14l-5-4H2zm14 0 6 6m0-6-6 6"/>',
  loop: '<path d="m16 2 3 3-3 3M19 5H8a5 5 0 0 0-5 5v2m5 10-3-3 3-3m-3 3h11a5 5 0 0 0 5-5v-2"/>',
  expand:'<path d="M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6"/>',
  shrink:'<path d="M10 4v6H4m16 0h-6V4m0 16v-6h6M4 14h6v6"/>',
  code:'<path d="m7 7-5 5 5 5M17 7l5 5-5 5M14 4l-4 16"/>',
  reset:'<path d="M4 9a8.4 8.4 0 1 1 0 6m0-11v5h5"/>',
  link:'<path d="m9 15 6-6m-5-2 2-2a5 5 0 1 1 7 7l-2 2m-3 3-2 2a5 5 0 1 1-7-7l2-2"/>',
  copy:'<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M16 6V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9q0 2 2 2h1"/>',
  check:'<path d="m4 12 5 5L20 6"/>',
  shuffle:'<path d="M3 6h3c6 0 6 12 12 12h3m0-12h-3c-2 0-3.4 1.3-4.5 3m-3 6c-1.1 1.7-2.5 3-4.5 3H3M18 3l3 3-3 3m0 6 3 3-3 3"/>',
  image:'<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="8" cy="9" r="1.5"/><path d="m5 20 10-10 6 6"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1"/>',
  moon:'<path d="M21 13.3A9 9 0 0 1 10.7 3 9 9 0 1 0 21 13.3Z"/>',
} as const
export type Icon = keyof typeof shapes
export const icon = (name: Icon) =>
  '<svg class="icon i-' + name + '" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + shapes[name] + '</svg>'

export const esc = (text: string) => text.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;")
export function el<T extends Element = HTMLElement>(selector: string, root: ParentNode = document) {
  return root.querySelector<T>(selector)!
}
export function action(name: Icon, label: string, attrs = "") {
  return '<button type="button" class="control" aria-label="'+esc(label)+'" title="'+esc(label)+'" '+attrs+'>'+icon(name)+'</button>'
}
export function setIcon(button: HTMLElement, name: Icon, label: string) {
  button.innerHTML = icon(name)
  button.title = label
  button.setAttribute("aria-label", label)
}
export const pick: { icon: Icon; label: (name: string) => string; toggle: (id: string, from: HTMLElement) => void; words?: [add: string, added: string] } = {
  icon: "bookmark",
  label: (name) => "Save " + name,
  toggle: savePiece,
}
export const pickWith = (next: typeof pick) => Object.assign(pick, next)
export function tagButton(motion: Entry) {
  return action(pick.icon,pick.label(motion.name),'data-save="'+motion.id+'" aria-pressed="'+saved.has(motion.id)+'"')
}

export function pickButton(motion: Entry) {
  if(!pick.words)return ""
  const [add,added]=pick.words
  return '<button type="button" class="pill black" data-save="'+motion.id+'" aria-pressed="'+saved.has(motion.id)+'">'+icon(pick.icon)+'<span>'+add+'</span><span>'+added+'</span></button>'
}

export function saveFile(file: Blob, name: string) {
  const src = URL.createObjectURL(file)
  const a = document.createElement("a")
  a.href = src
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(src), 5000)
}
export async function copy(text: string, button: HTMLElement) {
  const label = button.innerHTML
  try {
    await navigator.clipboard.writeText(text)
    button.innerHTML = icon("check") + "<span>Copied</span>"
    setTimeout(() => {button.innerHTML = label},1600)
  } catch {
    const field = document.createElement("textarea")
    field.className = "copy-fallback"
    field.value = text
    field.readOnly = true
    field.setAttribute("aria-label","Copy this text")
    button.after(field)
    field.focus()
    field.select()
    field.onblur = () => field.remove()
  }
}
