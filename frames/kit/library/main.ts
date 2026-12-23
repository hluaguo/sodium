import { cliButton } from "./cli.ts"
import { storage } from "./catalog.ts"
import { layerNavigation } from "./gallery.ts"
import { to } from "./route.ts"
import { mountLibrary } from "./mount.ts"
import { action, el, icon, setIcon } from "./ui.ts"

const app = el("#app")
app.innerHTML =
  '<header class="mast"><a href="'+to()+'" class="brand" aria-label="Sodium Frames home">'+
  '<svg viewBox="0 0 34 32" width="36" height="32" fill="currentColor" aria-hidden="true"><path d="M1 9 8 7v18l-7-2zm10-3 8-2v24l-8-2zm11-3 11-3v32l-11-3z"/></svg>'+
  '<strong>Sodium Frames</strong></a>'+
  '<nav aria-label="Main"><a href="'+to("styles")+'" class="quick styles-link" aria-label="Styles">'+icon("palette")+'<span>Styles</span></a><a href="'+to("films")+'" class="quick api-link" aria-label="For agents">'+icon("code")+'<span>For agents</span></a><a href="'+to("guide")+'" class="quick" aria-label="Quick start">'+icon("book")+'<span>Quick start</span></a>'+action("moon","Switch theme","data-theme-toggle")+
  cliButton("","Use CLI")+'</nav></header>'+
  '<main data-frames-content tabindex="-1"></main><footer><div><a class="wordmark" href="'+to()+'">Sodium Frames</a><span><a href="'+(location.pathname.startsWith("/frames/")?"/":"https://sodium-ui.dev/")+'">Sodium UI</a> · Motion for product films</span></div>'+
  '<nav aria-label="Browse">'+layerNavigation()+'<a href="'+to("styles")+'">Styles</a></nav><a href="'+to("films")+'">For agents</a><a href="'+to("guide")+'">Quick start</a></footer>'
const main = el("main")
const theme = el("[data-theme-toggle]")
const applyTheme = (dark: boolean) => {
  document.documentElement.dataset.theme = dark ? "dark" : "light"
  setIcon(theme,dark ? "sun" : "moon","Switch to "+(dark ? "light" : "dark")+" theme")
}
applyTheme(storage.read("theme",matchMedia("(prefers-color-scheme:dark)").matches ? "dark" : "light") === "dark")
theme.onclick = () => {
  applyTheme(document.documentElement.dataset.theme !== "dark")
  storage.write("theme", document.documentElement.dataset.theme!)
}
mountLibrary(main, app)
