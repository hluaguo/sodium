import { cliButton } from "./cli.ts"
import { cli } from "../shared/command.ts"
import "./guide.css"
import { paint } from "../shared/frame.ts"
import { intro, layerNames } from "../registry.ts"
import { catalog, byId, typography } from "./catalog.ts"
import { to } from "./route.ts"
import { copy, el, icon, esc } from "./ui.ts"

const snippet = (source: string) =>
  '<div class="example"><pre tabindex="0">'+esc(source)+'</pre><button class="pill">'+icon("copy")+'<span>Copy</span></button></div>'
const demos = ["op-fold","kiln-turn","sea-chart","iris-rings","film-title","euclidean-pulse"]

export function guide(root: HTMLElement, signal: AbortSignal) {
  root.innerHTML =
    '<article class="guide"><div class="above"><a href="'+to()+'" class="back">'+icon("back")+'All Frames</a></div>'+
    '<header><h1>Quick start</h1><p>Make your first product shot with Sodium Frames.</p></header>'+
    '<div class="guide-showcase"><a href="'+to("canary-rollout")+'" class="guide-poster" aria-label="Open Canary Rollout"><canvas width="1280" height="720"></canvas></a>'+
    '<div><h2>Send a release out</h2><p>Open Canary Rollout and watch a thousand servers change over. Rename the version, or start the complete <a href="'+to("films","film=release-day")+'"><u>Release Day film</u></a>.</p>'+
    '<div class="actions"><a class="pill black" href="'+to("canary-rollout")+'">'+icon("play")+'Try it</a>'+
    cliButton("canary-rollout","Add with CLI",false)+'</div>'+
    '</div></div>'+
    '<section class="steps"><h2>Start in your terminal</h2>'+
    '<div class="step"><span>01</span><div><h3>Start a film</h3>'+
    '<p>Use Node 22.18 or newer. Install the Sodium command once. It downloads each piece the first time you use it.</p>'+
    snippet("npm install -g sodium-mcp\nsodium frames init release-day")+
    '<p>To run it without installing, write <code>'+cli+'</code> in place of <code>sodium frames</code>.</p>'+
    '<p>Run <code>npm run preview</code> in the new folder and open the address it prints. Edit <code>film.ts</code> and the picture follows. Run <code>npm install</code> once, then <code>npm run movie</code> writes the MP4.</p></div></div>'+
    '<div class="step"><span>02</span><div><h3>Bring a piece into your app</h3>'+
    '<p>Bring a chart, a camera move and the screen selection helper into a project.</p>'+
    snippet("sodium frames add tide-curve detail-lift --to ./src")+
    '<p>Load <code>./kit/fonts.css</code>. The Canvas, React and Solid examples on a piece follow your copy and colors and are each a complete film. Copy Prompt to share the direction with an agent.</p></div></div>'+
    '<div class="step"><span>03</span><div><h3>Direct your own screen</h3>'+
    '<p>Open a <a href="'+to("","set=screen-moves")+'"><u>screen move</u></a>, load a screenshot or recording and drag a rectangle under <b>Screen region</b>. Use CLI carries those coordinates into your project. Agents can use pixels directly.</p>'+
    snippet('sodium frames focus detail-lift --viewport 1440x900 --target 96,232,630,160 --screen app.mp4 --to ./demo')+
    '<p>Use <code>.png --at 2.4</code> for a still at 2.4 seconds or <code>.wav</code> for the stereo cues. PNG and MP4 use Playwright Core in the kit and a local Chromium. Set <code>CHROME_PATH</code> if needed. MP4 also uses FFmpeg with H.264 and AAC.</p>'+
    snippet('sodium frames render release-day launch.mp4 --fps 60 --no-captions')+'</div></div>'+
    '<div class="step"><span>04</span><div><h3>Direct a sequence</h3>'+
    '<p>Open Action marks under any piece to jump to a named moment. In <a href="'+to("verb-director","at=revolve")+'"><u>Verb Director</u></a>, move the first cut to frame 36 and put a live curve editor in the first pane.</p>'+
    snippet("sodium frames backbone --json\nsodium frames backbone verb-director --mark revolve=36f --fill Trace=curve-editor --to ./wheel")+
    '<p>Open <a href="'+to("films")+'"><u>For agents</u></a> to explore the films. Watch a gesture move between shots, inspect a transition and write a music part from the cut times.</p>'+
    snippet("sodium frames films\nsodium frames focus detail-lift --over year-sheet --target 0.19,0.6,0.14,0.1 --to ./year\nsodium frames inspect release-day --at half")+'</div></div>'+
    '<div class="step"><span>05</span><div><h3>Record a real action</h3>'+
    '<p>With your app running, give Sodium its local URL and the selector for a button. The project includes the screen recording and the timing of its click.</p>'+
    snippet('sodium frames shoot http://localhost:5173 --click "#save" --to ./first-save')+'</div></div>'+
    '<div class="step"><span>06</span><div><h3>Put a model on stage</h3>'+
    '<p>Choose a <a href="'+to("","media=object")+'"><u>3D stage</u></a> and put a kit sculpture or a local GLB in the light. Choose a pose, then set the scale and turn in degrees.</p>'+
    snippet("sodium frames init kiln-turn --cast dive-timer --pose Surface --turn 4 --scale 1.2")+'</div></div>'+
    '</section><section class="guide-layers"><h2>Six ways in</h2>'+
    '<p>Begin with one operation or take a whole launch sequence apart.</p><div class="kinds">'+
    layerNames.map((layer,i)=>{
      const entry = byId.get(demos[i]) ?? catalog.find(item=>item.layer===layer)
      if(!entry) return ""
      return '<a href="'+to("","layer="+layer)+'"><canvas width="448" height="252" data-demo="'+entry.id+'"></canvas><span><b>'+layer+'</b>'+
        '<small>'+esc(intro[layer])+'</small></span>'+icon("arrow")+'</a>'
    }).join("")+'</div></section>'+
    '<section class="keys"><h2>Keyboard shortcuts</h2><dl>'+
    [["/","Search the library"],["Space","Play or pause"],["← →","Step one frame"],["Shift + ← →","Step ten frames"],["1 – 6","Jump to a key frame"],["M","Toggle sound"],["F","Toggle full screen"]]
    .map(([key,label])=>'<div><dt>'+label+'</dt><dd><kbd>'+key+'</kbd></dd></div>').join("")+
    '</dl></section>'+
    '<section class="get"><h2>'+catalog.length+' pieces, one kit</h2><p>Use the <a href="./registry.json">JSON registry</a> to find editable props, image slots, key frames and audio cues. Use the CLI to put the Sodium Frames skill in your agent’s skills folder.</p>'+
    snippet("sodium frames skill --to ./.agents/skills")+
    '<a class="pill black" href="'+to()+'">Browse the library '+icon("arrow")+'</a>'+
    '</section></article>'
  for (const button of root.querySelectorAll<HTMLButtonElement>(".example button")) {
    button.onclick=()=>void copy(button.previousElementSibling!.textContent!,button)
  }
  void typography.then(()=>{
    if (signal.aborted) return
    for (const canvas of root.querySelectorAll("canvas")) {
      const item=byId.get(canvas.dataset.demo ?? "canary-rollout")!
      void Promise.resolve(item.prepare?.()).then(()=>{if(!signal.aborted)paint(canvas.getContext("2d")!, item, item.poster)})
    }
  })
}
