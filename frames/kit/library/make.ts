import "./guide.css"
import "./piece.css"
import "./director.css"
import "./make.css"
import { canExport, exportMovie } from "../adapters/export.ts"
import { cli } from "../shared/command.ts"
import { frameCount } from "../shared/cadence.ts"
import { direct, sources } from "../shared/direct.ts"
import { openMedia, releaseMedia } from "../shared/footage.ts"
import { paint } from "../shared/frame.ts"
import { dimensions, present, type Ratio } from "../shared/framing.ts"
import type { Entry } from "../registry.ts"
import { byId, typography } from "./catalog.ts"
import { kindOf, launches, launchPlan, shapes, slots, type Film, type Kind } from "./launch.ts"
import { makePlayer } from "./player.ts"
import { to } from "./route.ts"
import { copy, el, esc, icon, saveFile } from "./ui.ts"

const scores = import.meta.glob<string>("./scores/*.aac", { eager: true, query: "?url", import: "default" })
const still = matchMedia("(prefers-reduced-motion: reduce)")
const credit = "Made with Sodium Frames · sodium-ui.dev/frames/make"
const privacy = "Your screenshots stay on this device. The video is made in this tab and nothing is uploaded."

type Shot = { file: string; image: HTMLImageElement; view: string }

const choice = (group: string, value: string, content: string) =>
  '<label><input type="radio" name="' + group + '" value="' + value + '">' + content + "</label>"

export async function make(root: HTMLElement, signal: AbortSignal, query: URLSearchParams) {
  let film: Film = launches.find((item) => item.id === query.get("film")) ?? launches[0]!
  let ratio: Ratio = shapes.find((shape) => shape.ratio === query.get("ratio"))?.ratio ?? "16:9"
  let shots: Shot[] = []
  root.innerHTML =
    '<article class="guide direction make"><div class="above"><a href="' + to() + '" class="back">' + icon("back") + "All Frames</a></div>" +
    "<header><div><h1>Make a launch video</h1><p>Type your app’s name, add a screenshot and download a video to post.</p></div></header>" +
    '<div class="make-desk"><div class="stage" data-stage></div>' +
    '<form class="make-words"><label><span>App name</span><input name="name" maxlength="28" placeholder="Your app" autocomplete="off" spellcheck="false"></label>' +
    '<label><span>One line about it</span><input name="line" maxlength="60" placeholder="What it does" autocomplete="off"></label>' +
    '<div class="make-shots"><label class="make-drop">' + icon("image") + "<span><strong>Add screenshots</strong><small>Drop, paste or choose one or two</small></span>" +
    '<input type="file" accept="image/*" multiple aria-describedby="make-privacy"></label><ul></ul></div>' +
    '<p id="make-privacy">' + privacy + "</p></form>" +
    '<fieldset class="make-films"><legend>Film</legend><div>' +
    launches.map((item) => choice("film", item.id, '<canvas aria-hidden="true"></canvas><span><strong>' + esc(item.name) + "</strong><small>" + esc(item.about) + "</small></span>")).join("") +
    "</div></fieldset>" +
    '<div class="make-out"><fieldset class="make-shapes"><legend>Shape</legend><div>' +
    shapes.map((shape) => choice("shape", shape.ratio, "<span>" + shape.label + "</span>")).join("") +
    '</div></fieldset><div class="make-save"><button type="button" class="pill black" data-export>' + icon("download") + "<span>Download video</span></button>" +
    '<button type="button" class="pill" data-stop hidden>Cancel</button><progress max="1" value="0" aria-label="Video progress" hidden></progress>' +
    '<p role="status"></p></div><div class="make-done" hidden></div></div></div></article>'

  const stage = el("[data-stage]", root)
  const form = el<HTMLFormElement>("form", root)
  const nameField = el<HTMLInputElement>('[name="name"]', root)
  const lineField = el<HTMLInputElement>('[name="line"]', root)
  const picker = el<HTMLInputElement>('[type="file"]', root)
  const list = el(".make-shots ul", root)
  const films = Array.from(root.querySelectorAll<HTMLInputElement>('[name="film"]'))
  const formats = Array.from(root.querySelectorAll<HTMLInputElement>('[name="shape"]'))
  const save = el<HTMLButtonElement>("[data-export]", root)
  const cancel = el<HTMLButtonElement>("[data-stop]", root)
  const progress = el<HTMLProgressElement>("progress", root)
  const status = el('[role="status"]', root)
  const done = el(".make-done", root)

  const input = () => ({
    name: nameField.value.trim() || "Your app",
    line: lineField.value.trim(),
    ratio,
    screens: shots.map(({ image }) => ({ width: image.naturalWidth, height: image.naturalHeight })),
  })
  const pictures = () => shots.map((shot) => shot.image)
  const compile = (item: Film) => {
    const plan = launchPlan(item, input())
    return direct(plan, sources(plan).map((id) => byId.get(id)!))
  }

  await Promise.all([typography, compile(film).prepare?.()])
  if (signal.aborted) return

  let motion = compile(film)
  let picture = present(motion, { ratio })
  let view: ReturnType<typeof makePlayer> | undefined
  let round: AbortController | undefined
  let shown: [Film, Kind] | undefined
  let able = true
  const at = (time: string) => motion.time(time) / motion.duration

  function show() {
    const kind = kindOf(input())
    motion = compile(film)
    picture = present(motion, { ratio })
    if (view && shown?.[0] === film && shown[1] === kind) return view.player.update({ images: pictures() })
    const audible = view?.player.state.audible
    shown = [film, kind]
    round?.abort()
    round = new AbortController()
    const item: Entry = { ...motion, path: "", draw: (...args) => picture.draw(...args) }
    view = makePlayer(stage, item, AbortSignal.any([signal, round.signal]), { images: pictures() }, motion.poster, {})
    view.resize(ratio)
    if (audible) view.listen()
  }
  function play(from = 0) {
    if (still.matches) return hold(from ? from + 1 / motion.duration : motion.poster)
    view!.player.seek(from)
    view!.player.play()
  }
  function hold(progress: number) {
    view!.player.pause()
    view!.player.seek(progress)
  }

  const waiting = new Set<Film>()
  let drawing = 0
  function thumbs() {
    for (const item of launches) waiting.add(item)
    drawing ||= requestAnimationFrame(paintNext)
  }
  async function paintNext() {
    const [item] = waiting
    if (!item || signal.aborted) return void (drawing = 0)
    waiting.delete(item)
    const next = compile(item)
    await next.prepare?.()
    const canvas = el<HTMLCanvasElement>("canvas", films[launches.indexOf(item)]!.parentElement!)
    Object.assign(canvas, dimensions(ratio, ratio === "16:9" ? 480 : 270))
    paint(canvas.getContext("2d")!, present(next, { ratio }), next.poster, { images: pictures() })
    drawing = requestAnimationFrame(paintNext)
  }
  function settle() {
    status.textContent = ""
    if (able) done.hidden = true
    else terminal("It has no H.264 encoder.")
  }
  function changed() {
    settle()
    thumbs()
  }

  for (const field of [nameField, lineField]) {
    const peek = () => {
      show()
      hold(at(film.look(shown![1])[field.name as "name" | "line"]))
    }
    field.oninput = () => {
      peek()
      changed()
    }
    field.onchange = () => play()
  }
  form.onsubmit = (event) => {
    event.preventDefault()
    play()
  }
  const remember = () => {
    const params = new URLSearchParams({ film: film.id })
    if (ratio !== "16:9") params.set("ratio", ratio)
    history.replaceState(history.state, "", to("make", params))
  }
  for (const [i, radio] of films.entries()) {
    radio.checked = launches[i] === film
    radio.onchange = async () => {
      const next = launches[i]!
      film = next
      remember()
      settle()
      await compile(next).prepare?.()
      if (signal.aborted || film !== next) return
      show()
      play()
    }
  }
  for (const radio of formats) {
    radio.checked = radio.value === ratio
    radio.onchange = () => {
      ratio = radio.value as Ratio
      remember()
      show()
      view!.resize(ratio)
      changed()
    }
  }

  function listShots() {
    list.innerHTML = shots
      .map(({ file, view }, i) => '<li><img src="' + view + '" alt=""><span>' + esc(file) + '</span><button type="button" data-remove="' + i + '" aria-label="Remove ' + esc(file) + '">Remove</button></li>')
      .join("")
    el(".make-drop", root).hidden = shots.length === slots.length
  }
  function release(shot: Shot) {
    URL.revokeObjectURL(shot.view)
    releaseMedia([shot.image])
  }
  async function add(files: Iterable<File>) {
    const problems: string[] = []
    for (const file of files) {
      if (shots.length === slots.length) {
        problems.push("The film holds two screenshots. Remove one to change it.")
        break
      }
      try {
        if (!file.type.startsWith("image/")) throw new Error("Not an image")
        const [image] = await openMedia(motion, [file])
        if (signal.aborted) return
        shots = [...shots, { file: file.name, image: image as HTMLImageElement, view: URL.createObjectURL(file) }]
      } catch {
        problems.push("Could not open " + file.name + ". Use a PNG, JPEG or WebP image.")
      }
    }
    listShots()
    changed()
    status.textContent = problems.join(" ")
    show()
    if (shots.length) play(at(shots.length > 1 ? "second" : "screens"))
  }
  picker.onchange = () => {
    const files = Array.from(picker.files ?? [])
    picker.value = ""
    void add(files)
  }
  list.onclick = (event) => {
    const button = (event.target as Element).closest<HTMLElement>("[data-remove]")
    if (!button) return
    const [gone] = shots.splice(Number(button.dataset.remove), 1)
    listShots()
    show()
    if (gone) release(gone)
    changed()
    play()
    picker.focus()
  }
  const desk = el(".make", root)
  const carries = (event: DragEvent) => event.dataTransfer?.types.includes("Files")
  desk.ondragover = (event) => {
    if (!carries(event)) return
    event.preventDefault()
    desk.dataset.over = ""
  }
  desk.ondragleave = (event) => {
    if (!desk.contains(event.relatedTarget as Node | null)) delete desk.dataset.over
  }
  desk.ondrop = (event) => {
    if (!carries(event)) return
    event.preventDefault()
    delete desk.dataset.over
    if (!busy) void add(event.dataTransfer!.files)
  }
  document.addEventListener("paste", (event) => {
    const files = Array.from(event.clipboardData?.files ?? [])
    if (!files.length || busy) return
    event.preventDefault()
    void add(files)
  }, { signal })

  let busy: AbortController | undefined
  const slug = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "") || "launch"
  function working(on: boolean) {
    for (const node of [nameField, lineField, picker, ...films, ...formats, ...list.querySelectorAll("button")]) node.disabled = on
    save.hidden = on
    cancel.hidden = progress.hidden = !on
    progress.value = 0
  }
  function terminal(reason: string) {
    const base = slug(input().name)
    const media = shots.map((shot, i) => " --media " + JSON.stringify(slots[i] + "=" + shot.file)).join("")
    const command = cli + " render " + base + ".json " + base + ".mp4" + media + (ratio === "16:9" ? "" : " --ratio " + ratio)
    status.textContent = ""
    done.hidden = false
    done.innerHTML =
      "<h2>This browser can’t make the video</h2><p>" + esc(reason) + " Open this page in Chrome or Edge on a computer, or render the same film in a terminal.</p>" +
      '<button type="button" class="pill" data-brief>' + icon("download") + "<span>Save the film file</span></button>" +
      '<div class="example"><pre tabindex="0">' + esc(command) + '</pre><button type="button" class="pill">' + icon("copy") + "<span>Copy</span></button></div>" +
      "<p>Run it in the folder that holds the film file and your screenshots. It needs Node, FFmpeg and sodium-mcp 0.4.0.</p>"
    el("[data-brief]", done).onclick = () =>
      saveFile(new Blob([JSON.stringify(launchPlan(film, input()), null, 2) + "\n"], { type: "application/json" }), base + ".json")
    const button = el(".example button", done)
    button.onclick = () => void copy(command, button)
  }
  save.onclick = async () => {
    if (busy) return
    if (!nameField.value.trim()) {
      status.textContent = "Type your app’s name first."
      nameField.focus()
      return
    }
    const task = (busy = new AbortController())
    const stop = AbortSignal.any([signal, task.signal])
    const file = slug(input().name) + "-" + film.id + (ratio === "16:9" ? "" : "-" + ratio.replace(":", "x")) + ".mp4"
    const size = dimensions(ratio)
    const total = frameCount(motion.duration, 30)
    view!.player.pause()
    done.hidden = true
    working(true)
    cancel.focus()
    status.textContent = "Making " + total + " frames. Keep this tab open."
    try {
      if (!(await canExport(ratio))) return terminal("It has no H.264 encoder for this size.")
      const score = await fetch(scores["./scores/" + film.id + "-" + kindOf(input()) + ".aac"]!, { signal: stop })
      if (!score.ok) throw new Error("The sound did not load. Check your connection and try again.")
      const movie = await exportMovie(motion, { images: pictures() }, {
        width: 1920,
        fps: 30,
        framing: { ratio },
        audio: new Uint8Array(await score.arrayBuffer()),
        signal: stop,
        onProgress(part) {
          progress.value = part
          const frame = Math.round(part * total)
          progress.setAttribute("aria-valuetext", frame + " of " + total + " frames")
          cancel.textContent = "Cancel · " + Math.floor(part * 100) + "%"
        },
      })
      saveFile(movie, file)
      status.textContent = "Your video is ready."
      done.hidden = false
      done.innerHTML =
        "<h2>" + esc(file) + "</h2><p>" + size.width + " × " + size.height + " · " + motion.duration.toFixed(1) + " s · " + (movie.size / 1e6).toFixed(1) + " MB, with sound</p>" +
        '<div class="make-next"><button type="button" class="pill" data-again>' + icon("download") + "<span>Save again</span></button>" +
        '<button type="button" class="pill" data-credit>' + icon("copy") + "<span>Copy a credit line</span></button></div>" +
        "<p>The credit is optional: “" + credit + "”. The video has no watermark.</p>"
      el("[data-again]", done).onclick = () => saveFile(movie, file)
      const button = el("[data-credit]", done)
      button.onclick = () => void copy(credit, button)
    } catch (error) {
      if (signal.aborted) return
      if (task.signal.aborted) status.textContent = "Cancelled. Nothing was saved."
      else status.textContent = error instanceof Error ? error.message : "The video could not be made. Try again."
    } finally {
      busy = undefined
      working(false)
      cancel.textContent = "Cancel"
      if (!signal.aborted) save.focus()
    }
  }
  cancel.onclick = () => busy?.abort()
  signal.addEventListener("abort", () => {
    cancelAnimationFrame(drawing)
    shots.forEach(release)
  })

  show()
  play()
  thumbs()
  able = await canExport(ratio)
  if (signal.aborted || able) return
  save.hidden = true
  settle()
}
