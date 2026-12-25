import { paint } from "../shared/frame.ts"
import { layerNames, setLabel, sets, setSlug, type Entry } from "../registry.ts"
import { byId, categories, link, posterURL, seconds, typography, type Filter } from "./catalog.ts"
import { saved, storage } from "./saved.ts"
import { here, to } from "./route.ts"
import { browse, catalogUrl, filterMenu, filterShelf, results } from "./filter.ts"
import { action, el, esc, icon, tagButton } from "./ui.ts"

const motionLimit = matchMedia("(prefers-reduced-motion: reduce)")
const canHover = matchMedia("(hover:hover)")
export function cards(grid: HTMLElement, signal: AbortSignal) {
  const pending = new Set<HTMLCanvasElement>()
  const cache = new Map<string, HTMLElement>()
  let queue = 0
  let frame = 0
  let active: HTMLCanvasElement | undefined
  let time = 0
  let connected = true
  const nearby=new Set<HTMLCanvasElement>()
  const release=(c:HTMLCanvasElement)=>{
    pending.delete(c)
    nearby.delete(c)
    if(c.width>1)c.width=c.height=1
    delete c.dataset.ready
  }
  const widths=new WeakMap<HTMLCanvasElement,number>()
  const observeWidth=new ResizeObserver(records=>{
    for(const record of records){
      const canvas=record.target as HTMLCanvasElement
      const w=record.contentRect.width
      if(widths.get(canvas)===w)continue
      widths.set(canvas,w)
      if(nearby.has(canvas)&&canvas.dataset.ready!==undefined&&canvas!==active&&!posterURL(entry(canvas).id))enqueue(canvas)
    }
  })
  const entry = (c: HTMLCanvasElement) => byId.get(c.dataset.piece!)!
  function draw(c: HTMLCanvasElement, t = entry(c).poster) {
    const width = Math.min(1120, Math.max(480, Math.ceil((widths.get(c) || c.clientWidth) * devicePixelRatio * 1.35 / 16) * 16))
    if (c.width !== width) {
      c.width = width
      c.height = width * 9 / 16
    }
    paint(c.getContext("2d")!, entry(c), t)
    c.dataset.ready = ""
  }
  function flush() {
    queue = 0
    const start = performance.now()
    for (const c of pending) {
      pending.delete(c)
      if (c.isConnected && nearby.has(c) && c !== active) draw(c)
      if (performance.now() - start > 9) break
    }
    if (pending.size) queue = requestAnimationFrame(flush)
  }
  function enqueue(c: HTMLCanvasElement) {
    pending.add(c)
    if (!queue) queue = requestAnimationFrame(flush)
  }
  function stop() {
    cancelAnimationFrame(frame)
    if (active) {
      const c = active
      active = undefined
      if(posterURL(entry(c).id)){
        delete c.dataset.ready
        c.width=c.height=1
      }else if(c.isConnected&&nearby.has(c))draw(c)
      c.parentElement?.style.removeProperty("--progress")
    }
  }
  const near = new IntersectionObserver((entries) => {
    for (const record of entries) {
      const c = record.target as HTMLCanvasElement
      if (record.isIntersecting) {
        nearby.add(c)
        const item=entry(c)
        if(posterURL(item.id))continue
        if(item.prepare && !c.dataset.prepared) {
          void item.prepare().then(()=>{
            c.dataset.prepared="true"
            if(connected && c.isConnected && nearby.has(c)) enqueue(c)
          })
        } else enqueue(c)
      }
      else {
        release(c)
        if (c === active) stop()
      }
    }
  }, { rootMargin: "240px" })
  function launch(c: HTMLCanvasElement) {
    if (!nearby.has(c) || active === c || motionLimit.matches || document.hidden || (entry(c).prepare && !c.dataset.prepared)) return
    stop()
    active = c
    const duration = entry(c).duration * 1000
    time = performance.now()
    const tick = (now: number) => {
      const p = Math.max(0,(now-time) / duration)
      if (p >= 1) time = now
      draw(c,Math.min(1,p))
      c.parentElement!.style.setProperty("--progress", String(Math.min(1,p)))
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
  }
  document.addEventListener("visibilitychange", stop, {signal})
  motionLimit.addEventListener("change", stop, { signal })
  signal.addEventListener("abort", () => {
    connected = false
    observeWidth.disconnect()
    near.disconnect()
    for(const c of nearby)release(c)
    cancelAnimationFrame(queue)
    cancelAnimationFrame(frame)
    cache.clear()
  })
  function card(item: Entry) {
    let li = cache.get(item.id)
    if (li) return li
    li = document.createElement("li")
    li.className = "tile"
    const still=posterURL(item.id)
    li.innerHTML =
      '<a class="tile-link" href="'+link(item)+'"><div class="picture" style="--fill:'+item.defaults.paper+'">'+
      (still?'<img class="poster" loading="lazy" width="960" height="540" alt="" src="'+still+'">':"")+
      '<canvas width="1" height="1" data-piece="'+item.id+'" aria-hidden="true"></canvas>'+
      '<span class="tile-play">'+icon("play")+'</span></div>'+
      '<span class="tile-label"><strong>'+esc(item.name)+'</strong><time>'+seconds(item.duration)+'</time></span></a>'+tagButton(item)
    const canvas = el<HTMLCanvasElement>("canvas", li)
    observeWidth.observe(canvas)
    const anchor = el("a", li)
    anchor.onpointerenter = (event) => {
      if (event.pointerType !== "touch" && canHover.matches) launch(canvas)
    }
    anchor.onpointerleave = anchor.onblur = () => { if (active === canvas) stop() }
    anchor.onfocus = () => { if (anchor.matches(":focus-visible")) launch(canvas) }
    cache.set(item.id, li)
    return li
  }
  return async (pieces: Entry[]) => {
    stop()
    near.disconnect()
    pending.clear()
    grid.replaceChildren(...pieces.map(card))
    for(const canvas of nearby)if(!canvas.isConnected)release(canvas)
    await typography
    if (connected) for (const c of grid.querySelectorAll("canvas")) near.observe(c)
  }
}

export function gallery(root: HTMLElement, signal: AbortSignal, fromPiece: boolean) {
  root.innerHTML =
    '<section class="collection"><div class="library-head"><h1>Motion library<sup></sup></h1>'+
    '<label class="search">'+icon("search")+
    '<input type="search" placeholder="Search the kit" aria-label="Search the kit" autocomplete="off" spellcheck="false" aria-keyshortcuts="/">'+
    '<kbd>/</kbd></label></div>'+
    '<nav class="software-links" aria-label="Featured collections">'+
    sets.map(name=>'<a href="'+to("","set="+setSlug(name))+'">'+setLabel(name)+'</a>').join("")+
    '<a class="launch-link" href="'+to("make")+'">'+icon("film")+' Make a launch video</a>'+
    '<a class="launch-link" href="'+to("films","film=release-day")+'">'+icon("play")+' Release Day · 14s</a></nav>'+
    '<div class="shelf"><nav aria-label="Layers" class="layers">'+
    categories.map((name) => '<button type="button" data-layer="'+name+'">'+name+'</button>').join("")+
    '</nav><div class="view-options">'+
    filterMenu()+'<button class="saved" aria-label="Saved pieces" title="Saved pieces" aria-pressed="'+browse.favorites+'">'+icon("bookmark")+'<span>Saved</span></button>'+
    '<div class="switcher" role="group" aria-label="Grid size">'+
    action("grid","Large grid",'data-density="large"')+
    action("dense","Compact grid",'data-density="compact"')+'</div></div></div>'+
    '<div class="current" hidden></div>'+
    '<div class="empty" hidden><h2></h2><p></p><button class="pill">Show all pieces</button></div>'+
    '<ul class="tiles"></ul><div class="sr" aria-live="polite"></div></section>'
  const grid = el("ul", root)
  const list = cards(grid, signal)
  const input = el<HTMLInputElement>("input", root)
  const favorites = el(".saved", root)
  const nav = el(".layers", root)
  const empty = el(".empty", root)
  const setView = (size: string) => {
    grid.dataset.size = size
    for (const b of root.querySelectorAll<HTMLButtonElement>("button[data-density]")) {
      b.setAttribute("aria-pressed", String(b.dataset.density === size))
    }
    storage.write("grid", size)
  }
  const shelf=filterShelf(root,signal,()=>refresh())
  const refresh = () => {
    const items = results()
    for(const link of root.querySelectorAll<HTMLAnchorElement>(".software-links a")){
      if(link.getAttribute("href")===catalogUrl())link.setAttribute("aria-current","page")
      else link.removeAttribute("aria-current")
    }
    const path=catalogUrl()
    if(here()!==path)history.replaceState(history.state,"",path)
    shelf(items)
    el("h1",root).firstChild!.textContent=browse.favorites?"Saved":browse.ids.length?"Selection":browse.layer==="BGM"?"BGM frameworks":"Motion library"
    favorites.setAttribute("aria-pressed",String(browse.favorites))
    for (const b of nav.querySelectorAll<HTMLButtonElement>("button")) {
      b.setAttribute("aria-pressed", String(b.dataset.layer === browse.layer))
    }
    el("sup", root).textContent = String(items.length).padStart(2, "0")
    el(".sr", root).textContent = items.length + " pieces"
    const noneSaved = browse.favorites && saved.size === 0
    empty.hidden = !!items.length
    el("h2", empty).textContent = noneSaved ? "Save a piece for later" : "No matching pieces"
    el("p", empty).textContent = noneSaved
      ? "Use the bookmark next to a name to keep it on this device."
      : "Try another layer or a shorter search."
    void list(items)
  }
  el("button",empty).onclick = () => {
    Object.assign(browse,{layer:"All",sort:"featured",set:"all",media:"all",length:"all",ids:[],query:"",favorites:false})
    input.value = ""
    refresh()
    input.focus()
  }
  input.value = browse.query
  input.oninput = () => { browse.query = input.value; refresh() }
  nav.onclick = (e) => {
    const layer = (e.target as Element).closest<HTMLButtonElement>("button")?.dataset.layer as Filter
    if (!layer) return
    browse.layer = layer
    if(layer!=="Transitions" && layer!=="All" && browse.media==="pair")browse.media="all"
    if(layer==="BGM" && browse.media==="single")browse.media="all"
    refresh()
  }
  favorites.onclick = () => { browse.favorites = !browse.favorites; refresh() }
  el(".switcher",root).onclick = (e) => {
    const size = (e.target as Element).closest<HTMLButtonElement>("button")?.dataset.density
    if (size) {
      setView(size)
      refresh()
    }
  }
  document.addEventListener("keydown", (e) => {
    if (!e.defaultPrevented && !e.altKey && !e.metaKey && !e.ctrlKey && e.key === "/" && !(e.target as Element).closest("input,textarea,select,dialog,[role=dialog]")) {
      e.preventDefault()
      input.focus()
      input.select()
    }
  }, {signal})
  document.addEventListener("frames:saved", () => { if (browse.favorites) refresh() }, {signal})
  root.addEventListener("click", (e) => {
    if ((e.target as Element).closest(".tile-link")) browse.top = scrollY
  }, {signal})
  setView(storage.read("grid", "large"))
  refresh()
  window.scrollTo({top:fromPiece ? browse.top : 0,behavior:"instant"})
  const selected=el<HTMLElement>('[aria-pressed="true"]',nav)
  if(selected&&nav.scrollWidth>nav.clientWidth)nav.scrollLeft=selected.offsetLeft-nav.clientWidth/2+selected.offsetWidth/2
}

export function layerNavigation() {
  return layerNames.map((layer) => '<a href="'+to("","layer="+layer)+'">'+layer+'</a>').join("")
}
