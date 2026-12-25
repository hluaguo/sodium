import assert from "node:assert/strict"
import {
  connect,
  jpegBytes,
  picture,
  pixel,
  serve,
  truthy,
  withoutConsole,
  type Connection,
  type Report,
} from "./harness.ts"

const TOOLS = [
  "sodium_open",
  "sodium_inspect",
  "sodium_snapshot",
  "sodium_query",
  "sodium_capture",
  "sodium_act",
  "sodium_frame",
  "sodium_compare",
  "sodium_network",
  "sodium_evaluate",
  "sodium_components",
]

type Call = Connection["call"]

const absent = (report: Report, keys: string[]) =>
  assert.deepEqual(
    keys.filter((key) => key in report),
    [],
    "unexpected report fields",
  )

const FIXTURES = {
  "clean.html": `<!doctype html><style>
    * {box-sizing:border-box} body {margin:0; min-height:1600px}
    main {display:grid;grid-template-columns:1fr 1fr;gap:8px}
    .wide {grid-column:span 2} .transparent {opacity:0;position:absolute;top:0}
    #swatch {margin-top:700px;width:120px;height:60px;background:white}
    @media(prefers-color-scheme:dark) {#swatch {background:#222}}
    </style><main><button class="wide">Continue</button><button>Cancel</button><button>Help</button></main>
    <div class="transparent"><button>Invisible overlap</button></div>
    <div style="position:relative;width:200px"><input aria-label="Filter" style="width:200px;height:28px;padding-right:32px">
    <button aria-label="Clear filter" style="position:absolute;right:4px;top:4px;width:20px;height:20px;padding:0">x</button></div>
    <div id="swatch"></div>`,
  "accessibility.html": `<!doctype html><style>
    body {background:white;color:black} button,input,[role=switch] {width:32px;height:32px;box-sizing:border-box}
    img {width:32px;height:32px} #faint {color:oklch(0.7 0 0)}
    #alpha {color:rgba(255,255,255,.5);background:rgba(0,0,0,.2)}
    @media (max-width:480px) {#tiny {width:20px}}
    </style>
    <span id="external" hidden>External name</span>
    <main id="demo">
      <h1>Page</h1><h2 hidden>Hidden</h2><div id="jump" role="heading" aria-level="3">Section</div>
      <p id="faint">Faint text</p><div style="color:white;background:linear-gradient(white,black)"><span>Gradient</span></div>
      <p id="alpha">Translucent</p><p style="font-size:24px;color:#888">Large</p>
      <p style="mix-blend-mode:multiply;color:white">Blended</p><p>See <a href="#demo">details</a>.</p>
      <button id="empty"></button><button id="tiny" aria-labelledby="external" aria-describedby="external absent lost"></button>
      <button title="Menu"></button><button><img alt="Icon"></button><button><svg><title>Home</title></svg></button>
      <label for="field">Label</label><input id="field"><input type="submit" value="Save"><input type="reset">
      <input type="image" alt="Search">
      <button disabled style="width:12px;color:white;background:white">Off</button>
      <div role="switch" aria-disabled="true" style="width:16px"></div><button hidden></button>
      <div style="opacity:0"><button aria-labelledby="hidden-missing"></button></div>
      <img id="photo" src="data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=">
      <img alt=""><img role="presentation"><img role="none"><img aria-hidden="true">
    </main><aside>${"<button></button>".repeat(7)}</aside>`,
  "dark.html": `<!doctype html><style>:root {color-scheme:light dark}</style>
    <p>Default text</p><p id="dim" style="color:#444">Dim text</p>`,
  "inspection.html": `<!doctype html><style>
    @layer sodium { #item { color: red; background-color: green !important } }
    #variant, .alternative { #rail { & a[href="#item&details"] { color: blue; background-color: red !important } } }
    #rail, [data-scroll-viewport] { height: 60px; overflow-y: auto } #space {height:300px}
    </style><div id="variant"><button aria-expanded="false" onclick="this.setAttribute('aria-expanded','true');rail.hidden=false">Preview</button>
    <div id="rail" hidden><a id="item" href="#item&details" onpointerenter="this.focus()">Product</a><div id="space"></div></div></div>`,
  "rails.html": `<!doctype html><style>.frame > div {height:50px;overflow:auto} header {height:300px}</style>
    ${["one", "two"].map((id) => `<section id="${id}"><div class="frame" data-agent-hidden><div><header data-slot="toolbar">Menu</header></div></div></section>`).join("")}
    <div id="app"><nav aria-label="Catalog"><div><ul class="rail__X2a" style="height:40px;overflow:auto"><li style="height:200px">Entry</li></ul></div></nav></div>
    <script>
      window.sodiumAgent = { subscribe(change) {
        function report() {
          for (let i=0; i<80; i++) change({ref:"item",key:"value",value:i,source:"mouse"})
          change({ref:"item",key:"value",value:80,source:"virtual"})
        }
        document.addEventListener("pointerdown",report)
        return () => document.removeEventListener("pointerdown",report)
      }}
    </script>`,
  "broken.html": `<!doctype html><style>
    body {margin:0} #wide {width:110vw} #rail {width:80px;overflow:hidden}
    #rail button {width:150px} #wrap {width:48px;word-break:break-all}
    #overlap {position:relative;height:40px} #overlap button {position:absolute;top:0}
    #tiles {display:grid;grid-template-columns:repeat(3,70px);gap:4px}
    #tiny {transform:scale(.55);transform-origin:top left}
    </style><div id="wide">Wide</div>
    <div style="width:100px;overflow:auto;white-space:nowrap" dir="rtl"><button>First</button><button>Second</button><button>Third</button></div>
    <div id="rail"><button>Agent interfaces</button></div>
    <button id="wrap">Unbreakable</button><div id="overlap"><button>One</button><button>Two</button></div>
    <div id="tiles"><div>A</div><div style="grid-column:3">B</div><div>C</div></div>
    <div id="tiny"><button>Preview</button></div>`,
  "bridge.html": `<!doctype html><button id="edit">Edit</button><script>
    let entries = Array.from({length:location.hash === "#small" ? 3 : 96}, (_,i) => ({ref:"c"+i, label:"Control "+i, component:"button",
      actions:["press","focus"], checked:false, description:"A registered control in the dense catalog fixture"}))
    window.sodiumAgent = {snapshot() {
      if (location.hash === "#no-snapshot") throw Error("unexpected bridge snapshot")
      return entries
    }}
    document.querySelector("button").onclick = () => {
      entries[0] = {ref:"c0", label:"Updated", component:"button", actions:["press","focus"], checked:null}
      entries.splice(1,1)
      entries.push({ref:"new", label:"New", component:"button"})
    }
    window.sodiumElementOf = () => document.querySelector("button")
    </script>`,
  "data.json": '{"ok": true}',
  "net.html": `<!doctype html>
    <button onclick="history.replaceState(null, '', '?q=1')">Filter</button>`,
  "plain.html": "<button>Long named action</button>".repeat(400),
  "motion.html": `<!doctype html><style>
    #content {height:260px;background:#ccc}
    ::view-transition-old(root) {animation:none}
    ::view-transition-new(root) {animation-duration:.4s}
    #later {width:120px;height:40px;background:#c00}
    </style><button onclick="setTimeout(() => spacer.style.height='180px',700)">Shift</button>
    <button onclick="setTimeout(() => later.hidden = false, 100)">Later</button>
    <h2 id="heading" onclick="setTimeout(() => content.dataset.seen = 'yes', 200)">Heading</h2>
    <div id="later" hidden>Toast</div>
    <button onclick="document.startViewTransition(() => content.textContent='Next')">Transition</button>
    <button onclick="document.querySelector('style').textContent += '::view-transition-old(root){animation:revert}'; document.startViewTransition(() => content.textContent='Back')">Crossfade</button>
    <div id="spacer"></div><div id="content">Content</div>`,
}

const MOVING = `<!doctype html><style>
  button { margin: 50px; width: 160px; height: 60px; transition: transform 300ms, width 300ms }
  @media (hover: hover) and (pointer: fine) {
    button:hover { transform: translateX(8px); width: 170px }
  }
  @keyframes ambient { from { opacity: 1 } to { opacity: .5 } }
  aside { width: 600px; animation: ambient 1s infinite alternate; }
  .clip { width: 200px; overflow: hidden; }
  </style><button aria-label="Save">✓</button>
  <div class="clip"><aside>Unrelated animation</aside></div>
  <button>Save draft</button><button hidden>Save</button>
  <span id="settings-label">Settings</span>
  <a href="#settings" aria-labelledby="settings-label"
     onclick="document.getElementById('settings-label').textContent='Preferences'; moveMarker()">⚙</a>
  <span id="js-marker" style="display:inline-block;width:20px;height:20px;background:#181818"></span>
  <div id="editor"><button>Edit</button></div><button>Edit</button>
  <img alt="Account photo" src="data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=">
  <footer></footer><script>
    function moveMarker() {
      const marker = document.getElementById('js-marker');
      const start = performance.now();
      function frame(now) {
        const progress = Math.min(1, (now - start) / 240);
        marker.style.transform = 'translateX(' + progress * 24 + 'px)';
        if (progress < 1) requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    }
    for (let i = 1; i <= 51; i++) {
      const link = document.createElement('a');
      link.href = '#item-' + i;
      link.textContent = 'Result ' + i;
      document.querySelector('footer').appendChild(link);
    }
  </script>`

function fixture(check: (call: Call, url: string, raw: Connection["raw"]) => Promise<void>) {
  return async ({ call, raw }: Connection) => {
    const site = await serve(FIXTURES)
    try {
      await check(call, site.url, raw)
    } finally {
      await site.close()
    }
  }
}

async function checkInspection(call: Call, url: string) {
  const [plain] = await call("sodium_open", { url: url + "inspection.html" })
  assert.equal(plain.capabilities.uiSdk, null)
  assert.deepEqual(Object.keys(plain.capabilities.browser).sort(), ["sodium_capture", "sodium_inspect", "sodium_query"])
  assert.match(plain.capabilities.browser.sodium_capture, /focus/)
  const target = { by: "role", role: "link", name: "Product", scope: "#variant" }
  const [link] = await call("sodium_inspect", { scroll_to: target, expand: true, style_property: "color" })
  assert.equal(link.style.targetFrom, "scroll_to")
  assert.deepEqual(link.style.target, target)
  assert.ok(
    link.style.winner.selector.includes("#variant") && link.style.winner.selector.includes('a[href="#item&details"]'),
  )
  const [matches] = await call("sodium_evaluate", {
    expression: `document.querySelector("#item").matches(${JSON.stringify(link.style.winner.selector)})`,
  })
  assert.equal(matches.value, true)
  assert.equal(link.style.winner.layer, null)
  assert.equal(link.style.computed, "rgb(0, 0, 255)")
  const [important] = await call("sodium_inspect", {
    region: target,
    scroll_to: "#variant",
    style_property: "background-color",
  })
  assert.equal(important.style.targetFrom, "region")
  assert.deepEqual(important.style.target, target)
  assert.equal(important.style.winner.layer, "sodium")
  assert.equal(important.style.winner.important, true)
  assert.equal(important.style.computed, "rgb(0, 128, 0)")
  const path = {
    kind: "path",
    target,
    points: [
      { x: 0.1, y: 0.5 },
      { x: 0.9, y: 0.5 },
    ],
    duration_ms: 350,
  }
  const [sweep] = await call("sodium_capture", { action: path })
  assert.equal(sweep.actionResult.focusChange.after.id, "item")
  assert.equal(sweep.actionResult.focusChange.cause, "page script")
  assert.match(sweep.actionResult.focusChange.caller, /inspection\.html:\d+:\d+/)
  assert.equal(sweep.pointerTrace.length, 8)
  const [scrolled] = await call("sodium_capture", {
    action: { kind: "scroll", target, container: "nearest", dy: 40 },
  })
  assert.deepEqual(scrolled.actionResult, { container: "rail", selector: "#rail", before: [0, 0], after: [0, 40] })
  await call("sodium_evaluate", {
    expression:
      "document.querySelector('#rail').removeAttribute('id'); document.querySelector('#item').parentElement.setAttribute('data-scroll-viewport','')",
  })
  const [anonymous] = await call("sodium_capture", {
    action: { kind: "scroll", target, container: "nearest", dy: -20 },
  })
  assert.equal(anonymous.actionResult.selector, "[data-scroll-viewport]")
  const [identified] = await call("sodium_evaluate", {
    expression: `document.querySelector(${JSON.stringify(anonymous.actionResult.selector)}) === document.querySelector("#item").parentElement`,
  })
  assert.equal(identified.value, true)
  for (const fresh of [false, true]) {
    await call("sodium_open", { url: url + "inspection.html", fresh })
    await call("sodium_inspect", { region: "#variant", expand: true })
    const [hover] = await call("sodium_evaluate", { expression: "document.querySelector('#item').matches(':hover')" })
    assert.equal(hover.value, false)
    await call("sodium_capture", { action: path })
  }
  await call("sodium_evaluate", {
    expression: "document.querySelector('#item').setAttribute('data-ending-style','')",
  })
  const [stuck] = await call("sodium_capture", { action: { kind: "idle" }, region: target, duration_ms: 100 })
  assert.ok(stuck.findings.some((f: Report) => f.issue === "persistent-ending-style" && f.observedMs >= 1000))
  await call("sodium_evaluate", {
    expression: "setTimeout(() => document.querySelector('#item').removeAttribute('data-ending-style'), 250)",
  })
  const [settled] = await call("sodium_capture", { action: { kind: "idle" }, region: target, duration_ms: 100 })
  assert.ok(!settled.findings.some((f: Report) => f.issue === "persistent-ending-style"))
  await call("sodium_open", { url: url + "rails.html", snapshot: "none" })
  const [docScroll] = await call("sodium_capture", {
    action: { kind: "scroll", target: "body", container: "nearest", dy: 10 },
  })
  assert.equal(docScroll.actionResult.selector, ":root")
  const [catalog] = await call("sodium_capture", {
    action: { kind: "scroll", target: "nav li", container: "nearest", dy: 10 },
  })
  assert.equal(catalog.actionResult.selector, "[aria-label=Catalog] ul")
  const [renamed] = await call("sodium_evaluate", {
    expression: `(()=>{const list=document.querySelector("nav ul"); list.className="rail__New"; return document.querySelector(${JSON.stringify(catalog.actionResult.selector)})===list})()`,
  })
  assert.equal(renamed.value, true)
  const [rail] = await call("sodium_capture", {
    action: { kind: "scroll", target: "#two header", container: "nearest", dy: 10 },
    snapshot: "none",
  })
  assert.equal(rail.bridgeSourceNote, undefined)
  assert.equal(rail.actionResult.selector, "#two div:has(> [data-slot=toolbar])")
  const [valid] = await call("sodium_evaluate", {
    expression: `(()=>{
      const container=document.querySelector("#two header").parentElement
      const frame=container.parentElement
      frame.prepend(document.createElement("div"))
      const wrapper=document.createElement("aside")
      frame.append(wrapper)
      wrapper.append(container)
      const matches=document.querySelectorAll(${JSON.stringify(rail.actionResult.selector)})
      return matches.length===1 && matches[0]===container
    })()`,
  })
  assert.equal(valid.value, true)
  for (const compact of [true, false]) {
    const [click] = await call("sodium_capture", {
      action: { kind: "click", target: "#two header" },
      snapshot: "none",
      compact,
    })
    assert.equal(click.bridgeSourceNote.source, "virtual")
    assert.equal(click.bridgeSourceNote.count, 1)
    assert.equal(click.changes.length, 80)
  }
}

async function checkAccessibility(call: Call, url: string) {
  await call("sodium_open", { url: url + "accessibility.html", width: 768, height: 800 })
  const [plain] = await call("sodium_inspect")
  absent(plain, ["accessibility"])
  const [all, screenshot] = await call("sodium_inspect", { accessibility: true })
  assert.equal(all.accessibility.audited, true)
  assert.equal(all.accessibility.byIssue["missing-accessible-name"], 8)
  assert.equal(all.accessibility.omitted, 3)
  assert.equal(all.accessibility.total, all.accessibility.findings.length + 3)
  const [audit, attachments] = await call("sodium_inspect", { image: false, accessibility: true })
  assert.deepEqual(attachments, [])
  absent(audit, ["captureId"])
  assert.deepEqual(audit.auditSummary, all.auditSummary)
  assert.deepEqual(audit.accessibility, all.accessibility)

  const [sweep, sheets] = await call("sodium_inspect", {
    image: false,
    viewports: [360, 768],
    region: "#tiny",
    style_property: "width",
    accessibility: true,
    document: true,
    performance: true,
    snapshot: "summary",
  })
  assert.deepEqual(sheets, [])
  absent(sweep, ["captureId", "unavailable"])
  assert.equal(sweep.document.response.status, 200)
  assert.equal(sweep.performance.byType.document.count, 1)
  assert.deepEqual(
    sweep.viewports.map((view: Report) => view.style.computed),
    ["20px", "32px"],
  )
  assert.equal(sweep.viewports[0].accessibility.byIssue["small-target"], 1)
  assert.equal(sweep.totalFindings, sweep.viewports[0].auditSummary.total + sweep.viewports[1].auditSummary.total)
  for (const view of sweep.viewports) {
    absent(view, ["frameIndex"])
    assert.ok(view.ariaSnapshot)
  }
  const [, latest] = await call("sodium_frame")
  assert.deepEqual(jpegBytes(latest), jpegBytes(screenshot))
  const [button] = await call("sodium_inspect", { region: "#empty", accessibility: true, audit: false })
  assert.deepEqual(button.auditSummary, { audited: false })
  assert.deepEqual(button.accessibility.findings, [
    { issue: "missing-accessible-name", selector: "#empty", tag: "button", role: null },
  ])

  const [sizes] = await call("sodium_inspect", {
    region: { by: "role", role: "main", name: "" },
    accessibility: true,
    audit: false,
    viewports: [360, 768],
  })
  const [mobile, desktop] = sizes.viewports.map((view: Report) => view.accessibility)
  assert.deepEqual(mobile.byIssue, {
    "heading-skip": 1,
    "low-contrast": 2,
    "missing-accessible-name": 1,
    "small-target": 1,
    "broken-aria-ref": 1,
    "missing-image-alt": 1,
  })
  assert.equal(mobile.total, 7)
  assert.equal(mobile.omitted, 0)
  assert.equal(desktop.total, 6)
  assert.equal(desktop.byIssue["small-target"], undefined)
  const find = (issue: string) => mobile.findings.find((item: Report) => item.issue === issue)
  assert.deepEqual(find("small-target"), {
    issue: "small-target",
    selector: "#tiny",
    width: 20,
    height: 32,
    label: "External name",
  })
  assert.deepEqual(find("broken-aria-ref").missingIds, ["absent", "lost"])
  assert.match(find("missing-image-alt").src, /^data:image\/gif/)
  assert.deepEqual(find("heading-skip"), {
    issue: "heading-skip",
    selector: "#jump",
    level: 3,
    previousLevel: 1,
    text: "Section",
  })
  const faint = find("low-contrast")
  assert.equal(faint.selector, "#faint")
  assert.ok(faint.ratio < 3 && faint.required === 4.5)
  assert.equal(mobile.findings.find((item: Report) => item.selector === "#alpha").background, "rgb(204, 204, 204)")

  await call("sodium_open", { url: url + "dark.html", theme: "dark" })
  const [dark] = await call("sodium_inspect", { accessibility: true })
  assert.equal(dark.accessibility.total, 1)
  assert.equal(dark.accessibility.findings[0].selector, "#dim")
}

async function checkSnapshots(call: Call, url: string) {
  const [lean] = await call("sodium_open", {
    url: url + "clean.html",
    width: 480,
    height: 320,
    theme: "dark",
    scroll_y: 500,
    snapshot: "none",
  })
  assert.deepEqual(withoutConsole(lean), { url: url + "clean.html" })
  let [report, images] = await call("sodium_inspect", { save_as: "clean" })
  assert.equal(report.scroll.y, 500)
  assert.deepEqual(report.viewport, { width: 480, height: 320 })
  let image = await picture(images)
  assert.deepEqual([image.width, image.height], [480, 320])
  const swatch = { by: "css", value: "#swatch" }
  ;[, images] = await call("sodium_inspect", { region: swatch, scroll_to: swatch, padding: 0 })
  image = await picture(images)
  assert.deepEqual([image.width, image.height], [120, 60])
  assert.deepEqual(pixel(image, 60, 30), [34, 34, 34])
  const [clean] = await call("sodium_inspect", { scroll_y: 0 })
  assert.deepEqual(clean.findings, [], JSON.stringify(clean))
  assert.equal(clean.auditSummary.total, 0)

  await call("sodium_open", { url: url + "broken.html", width: 480, height: 320 })
  const [broken] = await call("sodium_inspect", { save_as: "broken" })
  const found = Object.fromEntries(broken.findings.map((f: Report) => [f.issue, f]))
  assert.deepEqual(
    new Set(Object.keys(found)),
    new Set([
      "horizontal-overflow",
      "clipped-overflow",
      "mid-word-break",
      "control-overlap",
      "grid-empty-holes",
      "scaled-down-content",
    ]),
  )
  assert.deepEqual(found["horizontal-overflow"].offenders, ["#wide"])
  assert.equal(found["grid-empty-holes"].emptyCells, 3)
  assert.equal(broken.auditSummary.byIssue["clipped-overflow"], 1)
  assert.equal(found["clipped-overflow"].label, "Agent interfaces")
  const [compare, sheet] = await call("sodium_compare", { baseline: "clean", candidate: "broken", diff: true })
  assert.equal(compare.framePairs.length, 1)
  assert.equal((await picture(sheet)).width, 1152)
  assert.equal(compare.visualDiff.changedPairs, 1)
  assert.ok(compare.framePairs[0].pixelDiff.changedPixels > 0)
  assert.equal(compare.visualDiff.maxChangedPercent, compare.framePairs[0].pixelDiff.changedPercent)
  assert.ok(truthy(compare.configurationDifferences.theme))
  const [metrics, attachments] = await call("sodium_compare", { baseline: "clean", candidate: "broken", image: false })
  assert.deepEqual(attachments, [])
  assert.deepEqual(withoutConsole(metrics), withoutConsole(compare))
  absent(metrics, ["baselineElements", "candidateElements"])

  const [auto] = await call("sodium_open", { url: url + "bridge.html" })
  assert.deepEqual(auto.capabilities.uiSdk, { methods: ["snapshot"], refTargets: true })
  assert.deepEqual(auto.sample[0].actions, ["press", "focus"])
  assert.equal(auto.componentCount, 96)
  assert.deepEqual(auto.byKind, { button: 96 })
  assert.equal(auto.sample.length, 8)
  let [full] = await call("sodium_snapshot")
  full = withoutConsole(full)
  assert.ok(JSON.stringify(auto).length < 0.2 * JSON.stringify(full).length)
  const idle = { action: { kind: "idle" }, frames: 1, duration_ms: 100 }
  const [trace, traceImages] = await call("sodium_capture", idle)
  assert.equal(trace.frameTimesMs.length, 1)
  assert.ok(!truthy(trace.stateDiff))
  assert.equal(trace.componentCount, 96)
  assert.equal((await picture(traceImages)).width, 720)
  assert.equal(trace.actionResult, null)
  assert.deepEqual(trace.findings, [])
  absent(trace, [
    "before",
    "after",
    "events",
    "animations",
    "changes",
    "elementTracks",
    "domStateChanges",
    "unfinishedAnimations",
    "pointerTrace",
  ])
  const [verbose] = await call("sodium_capture", { ...idle, snapshot: "full", compact: false })
  assert.deepEqual(verbose.before, full)
  assert.deepEqual(verbose.after, full)
  assert.deepEqual(verbose.elementTracks, [])
  assert.ok(JSON.stringify(trace).length < 0.1 * JSON.stringify(verbose).length)
  const [edited] = await call("sodium_capture", { action: { kind: "click", target: "#edit" } })
  assert.deepEqual(edited.stateDiff, {
    changed: [{ ref: "c0", checked: null, label: "Updated", removedFields: ["description"] }],
    removed: ["c1"],
    added: [{ ref: "new", label: "New", component: "button" }],
  })
  const [small] = await call("sodium_open", { url: url + "bridge.html#small" })
  assert.equal(small.components.length, 3)
  const [smallSummary] = await call("sodium_inspect", { snapshot: "summary" })
  assert.equal(smallSummary.componentCount, 3)
  const [smallFull] = await call("sodium_inspect", { snapshot: "full", region: { by: "ref", value: "c0" } })
  assert.deepEqual(smallFull.components, small.components)
  const [, refImages] = await call("sodium_inspect", { region: "c0", padding: 0, audit: false })
  assert.ok((await picture(refImages)).width < 100)
  await call("sodium_open", { url: url + "bridge.html#no-snapshot", snapshot: "none" })
  const [bare] = await call("sodium_capture", { ...idle, region: { by: "ref", value: "c0" }, snapshot: "none" })
  absent(bare, ["stateDiff", "componentCount", "before", "after"])
  let snap: Report = {}
  for (let i = 0; i < 12; i++) {
    ;[snap] = await call("sodium_inspect", { audit: false, save_as: `still-${i}` })
    assert.equal(snap.captureId, `still-${i}`)
    assert.ok(!snap.auditSummary.audited)
  }
  assert.equal(snap.evictedCapture, "broken")
  await call("sodium_open", { url: url + "plain.html" })
  for (let i = 0; i < 12; i++) {
    const [frame] = await call("sodium_frame", { capture_id: `still-${i}` })
    assert.equal(frame.index, 0)
  }
  const [saved] = await call("sodium_compare", { baseline: "still-0", candidate: "still-11" })
  assert.equal(saved.savedCaptures.length, 12)
  const [capped] = await call("sodium_open", { url: url + "plain.html", snapshot: "summary" })
  assert.ok(capped.ariaTruncated && capped.ariaSnapshot.length <= 2400)
  ;[full] = await call("sodium_snapshot")
  assert.ok(full.ariaSnapshot.length > 2400)
}

async function checkMotion(call: Call, url: string, raw: Connection["raw"]) {
  await call("sodium_open", { url: url + "motion.html" })
  const clickFindings = async (name: string, duration: number) => {
    const [motion] = await call("sodium_capture", {
      duration_ms: duration,
      frames: 1,
      action: { kind: "click", target: { by: "role", role: "button", name } },
    })
    return Object.fromEntries(motion.findings.map((f: Report) => [f.issue, f]))
  }
  const shifted = await clickFindings("Shift", 1200)
  assert.ok(
    shifted["layout-shift"]?.score > 0.01 && shifted["slow-click-commit"]?.latencyMs > 50,
    JSON.stringify(shifted),
  )
  assert.ok("view-transition-ghosting" in (await clickFindings("Transition", 650)))
  assert.ok(!("view-transition-ghosting" in (await clickFindings("Crossfade", 650))))
  const [heading] = await call("sodium_capture", {
    duration_ms: 400,
    frames: 1,
    action: { kind: "click", target: { by: "css", value: "#heading" } },
  })
  assert.ok(!truthy(heading.findings), JSON.stringify(heading.findings))
  const laterClick = { kind: "click", target: { by: "role", role: "button", name: "Later" } }
  const [revealed, revealedImages] = await call("sodium_capture", {
    action: laterClick,
    duration_ms: 400,
    frames: 1,
    region: { by: "css", value: "#later" },
    padding: 0,
  })
  assert.equal(revealed.regionResolved, "after")
  assert.equal(revealed.captureRegion.width, 120)
  assert.ok([40, 41].includes(revealed.captureRegion.height))
  assert.equal((await picture(revealedImages)).width, 120)
  const missing = await raw("sodium_capture", {
    action: { kind: "idle" },
    duration_ms: 100,
    frames: 1,
    region: { by: "css", value: "#never" },
    save_as: "missing",
  })
  assert.ok(missing.isError && missing.report.cropBlocked)
  assert.match(missing.report.regionUnavailable, /No element matches/)
  assert.equal(missing.report.error, missing.report.regionUnavailable)
  assert.deepEqual(missing.images, [])
  assert.ok((await raw("sodium_frame", { capture: "missing" })).isError)
  const [, previous] = await call("sodium_frame")
  assert.equal((await picture(previous)).width, 120)
}

async function checkNetwork(call: Call, url: string) {
  await call("sodium_open", { url: url + "net.html" })
  const fetch =
    "() => fetch('data.json', {cache: 'no-store'}).then(r => r.json()).then(d => d.ok ? 'loaded' : 'bad', () => 'failed')"
  const evaluate = async (expression: string) => (await call("sodium_evaluate", { expression }))[0]
  assert.deepEqual(withoutConsole(await evaluate(fetch)), { value: "loaded" })
  let [rules] = await call("sodium_network", { block: ["**/data.json"] })
  assert.deepEqual(withoutConsole(rules), {
    offline: false,
    blocked: ["**/data.json"],
    blockedCount: 0,
    blockedRequests: [],
  })
  assert.equal((await evaluate(fetch)).value, "failed")
  ;[rules] = await call("sodium_network")
  assert.equal(rules.blockedCount, 1)
  assert.ok(rules.blockedRequests[0].endsWith("/data.json"))
  const logged = await evaluate("console.error('sodium smoke error')")
  assert.ok(
    logged.console?.messages.some((m: string) => m.includes("sodium smoke error")),
    JSON.stringify(logged),
  )
  assert.ok(!("console" in (await evaluate("1"))))
  await evaluate("localStorage.setItem('kept', 'yes')")
  await call("sodium_open", { url: url + "net.html", fresh: false, snapshot: "none" })
  assert.equal((await evaluate("localStorage.getItem('kept')")).value, "yes")
  assert.equal((await evaluate(fetch)).value, "failed")
  ;[rules] = await call("sodium_network", { clear: true, offline: true })
  assert.ok(rules.offline)
  assert.deepEqual(rules.blocked, [])
  assert.equal((await evaluate(fetch)).value, "failed")
  await call("sodium_network", { clear: true })
  assert.equal((await evaluate(fetch)).value, "loaded")
  await evaluate("() => navigator.clipboard.writeText('copied text')")
  assert.equal((await evaluate("() => navigator.clipboard.readText()")).value, "copied text")
  const [filtered] = await call("sodium_capture", {
    duration_ms: 150,
    frames: 1,
    action: { kind: "click", target: { by: "role", role: "button", name: "Filter" } },
  })
  assert.ok(filtered.url.endsWith("net.html?q=1"), filtered.url)
  await call("sodium_network", { block: ["**/data.json"] })
  await call("sodium_open", { url: url + "net.html", snapshot: "none" })
  assert.equal((await evaluate("localStorage.getItem('kept')")).value, null)
  assert.deepEqual((await call("sodium_network"))[0].blocked, [])
}

async function checkRegistry(mcp: Connection, base: string) {
  assert.equal(mcp.client.getServerVersion()?.name, "sodium-mcp")
  const { tools } = await mcp.client.listTools()
  assert.deepEqual(new Set(tools.map((tool) => tool.name)), new Set(TOOLS))
  const hints = Object.fromEntries(tools.map((tool) => [tool.name, tool.annotations ?? {}]))
  assert.ok(Object.values(hints).every((hint) => typeof hint.readOnlyHint === "boolean" && hint.title))
  assert.equal(hints.sodium_snapshot.readOnlyHint, true)
  assert.equal(hints.sodium_evaluate.destructiveHint, true)
  assert.equal(hints.sodium_components.openWorldHint, true)

  const [found] = await mcp.call("sodium_components", { query: "dialog" })
  assert.ok(
    found.items.some((item: Report) => item.name === "dialog"),
    JSON.stringify(found),
  )
  const [all] = await mcp.call("sodium_components")
  assert.equal(all.items.length, 40)
  assert.equal(all.nextOffset, 40)
  const [rest] = await mcp.call("sodium_components", { offset: Math.floor((all.total - 1) / 40) * 40 })
  assert.equal(rest.nextOffset, null)
  const [dialog] = await mcp.call("sodium_components", { name: "dialog" })
  assert.equal(dialog.kind, "component")
  assert.equal(dialog.url, `${base}/r/solid/dialog.json`)
  assert.equal(dialog.page, `${base}/components/dialog`)
  assert.ok(dialog.agent.actions.length > 0 && dialog.files.length > 0, JSON.stringify(dialog))
  const [react] = await mcp.call("sodium_components", { name: "sign-in", framework: "react" })
  assert.equal(react.kind, "block")
  assert.ok(react.url.endsWith("/r/react/sign-in.json"))
  const [portfolio] = await mcp.call("sodium_components", { name: "portfolio" })
  assert.equal(portfolio.page, base + "/templates/portfolio")
  assert.equal(portfolio.kind, "template")
  assert.equal((await mcp.call("sodium_components", { name: "theme" }))[0].docs, null)
  assert.deepEqual(dialog.demos.example, ["input"])
  assert.match(dialog.snapshot.revision, /^[a-f0-9]{64}$/)
  await mcp.call("sodium_open", { url: base + "/components/floating-dock", snapshot: "none" })
  const [dock] = await mcp.call("sodium_components", {
    check: true,
    composition: "floating-dock",
    scope: ".stage-demo",
  })
  assert.ok(dock.componentCount > 0)
  assert.deepEqual(dock.findings, [])
  const [wrong] = await mcp.call("sodium_components", { check: true, composition: "portfolio", scope: ".stage-demo" })
  assert.ok(wrong.findings.some((f: Report) => f.issue === "bridge-target-missing"))
  const typo = await mcp.raw("sodium_components", { name: "dialo" })
  assert.ok(typo.isError && typo.report.didYouMean.includes("dialog"), JSON.stringify(typo.report))
  assert.ok((await mcp.raw("sodium_components", { name: "dialog", query: "x" })).isError)
  for (const path of ["/components/dialog", "/components/switch", "/blocks/project-board"]) {
    await mcp.call("sodium_open", { url: base + path, snapshot: "none" })
    const [check] = await mcp.call("sodium_components", { check: true })
    assert.ok(check.componentCount > 0, JSON.stringify(check))
    assert.deepEqual(check.findings, [], `${path}: ${JSON.stringify(check.findings)}`)
  }
}

function recorder(call: Call) {
  return async (action: Report, extra: Report = {}) => {
    const [report, images] = await call("sodium_capture", { action, frames: 5, ...extra })
    assert.equal(images.length, 1)
    assert.equal(images[0].mimeType, "image/jpeg")
    const times: number[] = report.frameTimesMs
    assert.ok(times.length >= 1 && times.length <= 5)
    assert.deepEqual(
      times,
      times.toSorted((a, b) => a - b),
    )
    let recorded: number
    if (extra.compact ?? true) {
      recorded = report.recordedFrames
      absent(report, ["recordedFrameTimesMs", "frameClock"])
    } else {
      const all: number[] = report.recordedFrameTimesMs
      assert.deepEqual(
        all,
        all.toSorted((a, b) => a - b),
      )
      assert.equal(report.frameClock, "chromium-screencast")
      assert.deepEqual(
        times,
        report.filmstripFrameIndices.map((i: number) => all[i]),
      )
      recorded = all.length
    }
    assert.ok(report.filmstripFrameIndices.every((i: number) => i >= 0 && i < recorded))
    assert.equal(report.filmstripFrameIndices.at(-1), recorded - 1)
    return report
  }
}

async function checkButtonAndPopover({ call }: Connection, base: string) {
  const capture = recorder(call)
  await call("sodium_open", { url: base + "/components/button" })
  const [entries] = await call("sodium_query", { text: "Save changes" })
  const ref = entries.find((e: Report) => e.label === "Save changes" && !e.offPage).ref
  const [physical] = await call("sodium_query", { role: "button", name: "Save changes", exact: true })
  assert.equal(physical.matches[0].name, "Save changes")
  const target = { by: "ref", value: ref }
  const hover = await capture({ kind: "hover", target }, { playback_rate: 0.25, region: "target" })
  assert.ok(
    hover.events.some((e: Report) => e.type === "pointerover"),
    JSON.stringify(hover.events),
  )
  assert.ok(truthy(hover.animations))
  const crop = hover.captureRegion
  assert.ok(crop.width < 500 && crop.height < 200)
  let [, images] = await call("sodium_frame", { index: 2 })
  const cropped = await picture(images)
  assert.deepEqual([cropped.width, cropped.height], [crop.width, crop.height])
  const click = await capture({ kind: "click", target: ref }, { duration_ms: 250 })
  assert.ok(click.events.some((e: Report) => e.type === "click"))
  assert.ok(
    click.stateDiff.changed.some((e: Report) => e.pending),
    JSON.stringify(click.stateDiff),
  )
  let frame: Report
  ;[frame, images] = await call("sodium_frame", { index: 2 })
  assert.equal(frame.ms, click.frameTimesMs[2])
  assert.deepEqual([...jpegBytes(images).subarray(0, 2)], [0xff, 0xd8])
  const scroll = await capture({ kind: "scroll", dy: 380 })
  assert.ok(scroll.events.some((e: Report) => e.type === "scroll"))

  const [popover] = await call("sodium_open", { url: base + "/components/popover" })
  assert.ok(popover.capabilities.uiSdk.methods.includes("act"))
  assert.ok(
    (popover.components ?? popover.sample).some((entry: Report) => entry.ref && entry.actions?.includes("setOpen")),
  )
  await capture({ kind: "act", steps: [{ ref: "Share", action: "setOpen", args: [true] }] })
  const closing = await capture(
    { kind: "key", key: "Escape" },
    { duration_ms: 100, watch: '[data-slot="popover-content"]' },
  )
  const exits = closing.animations.filter((a: Report) => a.target === "popover-content")
  assert.ok(exits.length && exits.every((a: Report) => truthy(a.terminalEvents)), JSON.stringify(exits))
  assert.ok(
    exits.every((a: Report) => a.terminalEvents.every((e: Report) => e.nearestFrameIndex < closing.recordedFrames)),
  )
}

async function checkDialog({ call, raw }: Connection, base: string) {
  const capture = recorder(call)
  await call("sodium_open", { url: base + "/components/dialog" })
  const dialogAction = {
    kind: "sequence",
    steps: [
      {
        action: {
          kind: "click",
          target: { by: "role", role: "button", name: "Rename project", scope: ".stage-demo" },
        },
      },
      { action: { kind: "focus", target: { by: "role", role: "textbox", name: "New name" } }, delay_ms: 300 },
      { action: { kind: "key", key: "ControlOrMeta+a" } },
      { action: { kind: "type", text: "Atlas", delay_ms: 25 } },
      { action: { kind: "key", key: "Escape" }, delay_ms: 100 },
    ],
  }
  const dialogWatches = { panel: '[data-slot="dialog-content"]', backdrop: '[data-slot="dialog-backdrop"]' }
  const edited = await capture(dialogAction, {
    watch: '[data-slot="dialog-content"]',
    watches: dialogWatches,
    accessibility: true,
    save_as: "dialog-normal",
  })
  const inputs = edited.actionResult.steps
  assert.equal(inputs.length, 5)
  assert.ok(inputs.every((s: Report) => s.ok && s.startedMs <= s.endedMs && s.startedFrameIndex <= s.endedFrameIndex))
  assert.ok(edited.changes.some((c: Report) => c.value === "Atlas"))
  assert.equal(edited.samples.at(-1).focus, "dialog-trigger")
  const tracks = Object.fromEntries(edited.elementTracks.map((t: Report) => [t.label, t.samples]))
  assert.deepEqual(new Set(Object.keys(tracks)), new Set(["panel", "backdrop"]))
  assert.equal(tracks.panel[0].matchCount, 0)
  assert.equal(tracks.panel.at(-1).matchCount, 0)
  assert.ok(edited.elementTracks.find((t: Report) => t.label === "panel").rectMax)
  assert.ok(edited.domStateChanges.some((e: Report) => edited.elements[e.element]?.slot === "dialog-trigger"))
  const timeline = edited.accessibilityTimeline
  assert.ok(timeline.samplesTaken >= 2 && !truthy(timeline.errors))
  const added = timeline.changes.flatMap((s: Report) => s.added)
  assert.ok(added.some((n: Report) => n.role === "dialog"))
  assert.ok(
    timeline.changes
      .flatMap((s: Report) => [...s.added, ...s.updated])
      .some((n: Report) => n.name === "New name" && n.state.focused),
  )
  await call("sodium_open", { url: base + "/components/dialog", reduced_motion: true })
  const reduced = await capture(dialogAction, {
    watches: dialogWatches,
    accessibility: true,
    save_as: "dialog-reduced",
  })
  const [comparison, comparisonImages] = await call("sodium_compare", {
    baseline: "dialog-normal",
    candidate: "dialog-reduced",
  })
  assert.deepEqual(comparison.configurationDifferences.reducedMotion, { baseline: false, candidate: true })
  assert.ok(comparison.baselineElements.panel.presentSamples > 0)
  assert.ok(comparison.candidateElements.panel.presentSamples > 0)
  assert.ok(truthy(comparison.baselineAccessibility.focusChanges))
  assert.ok(truthy(comparison.candidateAccessibility.dialogsObserved))
  assert.equal(comparisonImages.length, 1)
  assert.equal(comparison.framePairs.length, 6)
  const [precise] = await call("sodium_compare", {
    baseline: "dialog-normal",
    candidate: "dialog-reduced",
    at_ms: [50, 150, 250],
  })
  assert.deepEqual(
    precise.framePairs.map((p: Report) => p.requestedMs),
    [50, 150, 250],
  )
  const [savedFrame] = await call("sodium_frame", { index: 0, source: "recording", capture: "dialog-normal" })
  assert.equal(savedFrame.ms, edited.frameTimesMs[0])
  assert.equal(reduced.captureId, "dialog-reduced")
  const failedSequence = await raw("sodium_capture", {
    action: {
      kind: "sequence",
      steps: [
        { action: { kind: "act", steps: [{ ref: "Rename project", action: "setOpen", args: [true] }] } },
        { action: { kind: "click", target: { by: "css", value: "#missing-target" } } },
        { action: { kind: "key", key: "Escape" } },
      ],
    },
    duration_ms: 100,
  })
  assert.ok(failedSequence.isError)
  const partial = failedSequence.report
  assert.equal(partial.actionResult.failedStep, 1)
  assert.equal(partial.actionResult.steps.length, 2)
  assert.ok(partial.stateDiff.changed.some((e: Report) => e.open))

  await call("sodium_open", { url: base + "/components/dialog" })
  const [opened, openedImages] = await call("sodium_act", {
    steps: [{ ref: "Rename project", action: "setOpen", args: [true] }],
  })
  assert.equal(openedImages.length, 0)
  assert.ok(opened.actionResult.ok && !("values" in opened.actionResult))
  assert.ok(
    opened.stateDiff.added.some((e: Report) => e.label === "New name"),
    JSON.stringify(opened),
  )
  const [modal] = await call("sodium_inspect")
  assert.equal(modal.auditSummary.byIssue["control-overlap"], undefined, JSON.stringify(modal.findings))
  const blocked = await raw("sodium_capture", {
    action: { kind: "click", target: { by: "role", role: "button", name: "Rename project", scope: ".stage-demo" } },
    duration_ms: 100,
  })
  const message: string = blocked.report.actionResult.error
  assert.ok(blocked.isError && message.startsWith('Target is inert behind the open modal "Rename project"'), message)
  const bridgeClick = await capture({
    kind: "act",
    steps: [{ ref: "Rename project", action: "setOpen", args: [false] }],
  })
  const covered = new Set<string>(
    bridgeClick.animations.flatMap((a: Report) => (a.names ?? [a.name]).map((n: string) => `${a.element}|${n}`)),
  )
  assert.ok(covered.size > 0)
  assert.ok(
    bridgeClick.animations.every((a: Report) => typeof a.element === "string" && a.element in bridgeClick.elements),
  )
  assert.ok(
    !(bridgeClick.events ?? []).some(
      (e: Report) =>
        e.type.startsWith("transition") &&
        [e.property, ...(e.properties ?? [])].some((p) => covered.has(`${e.element}|${p}`)),
    ),
  )
  const rawCapture = await capture(
    { kind: "act", steps: [{ ref: "Rename project", action: "setOpen", args: [true] }] },
    { compact: false },
  )
  assert.ok(rawCapture.events.some((e: Report) => e.type === "transitionstart"))
}

async function checkControls({ call, raw }: Connection, base: string) {
  const capture = recorder(call)
  await call("sodium_open", { url: base + "/components/magnetic-action" })
  const magnetic = { by: "css", value: '.stage-demo [data-slot="magnetic-action"]:first-child' }
  const sweep = await capture(
    {
      kind: "sequence",
      steps: [
        {
          action: {
            kind: "path",
            target: magnetic,
            duration_ms: 350,
            points: [
              { x: 0.15, y: 0.5 },
              { x: 0.85, y: 0.5 },
              { x: 0.5, y: 0.2 },
            ],
          },
        },
        { action: { kind: "move", x: 5, y: 5 }, delay_ms: 80 },
      ],
    },
    {
      region: magnetic,
      watch: '.stage-demo [data-slot="magnetic-action"]:first-child [data-sd-magnetic-surface]',
      show_cursor: true,
    },
  )
  const pointer = sweep.pointerTrace.filter((p: Report) => p.type === "pointermove")
  assert.ok(sweep.pointerTraceCount >= 12 && pointer.length <= 8 && pointer.some((p: Report) => p.inRegion))
  assert.ok(pointer.at(-1).x === 5 && pointer.at(-1).y === 5 && !pointer.at(-1).inRegion)
  assert.ok(sweep.sampleSummary.changeWindowsMs.transform)
  assert.ok(!truthy(sweep.unfinishedAnimations) && !truthy(sweep.discardedPointerEvents))
  assert.ok(pointer.every((p: Report) => p.nearestFrameIndex < sweep.recordedFrames))
  const absolute = await capture(
    {
      kind: "path",
      points: [
        { x: 20, y: 20 },
        { x: 100, y: 60 },
      ],
      duration_ms: 100,
    },
    { duration_ms: 100 },
  )
  const positions = absolute.pointerTrace.filter((p: Report) => p.type === "pointermove")
  assert.deepEqual([positions[0].x, positions[0].y], [20, 20])
  assert.deepEqual([positions.at(-1).x, positions.at(-1).y], [100, 60])

  await call("sodium_open", { url: base + "/components/switch", reduced_motion: true })
  const [snapshot] = await call("sodium_snapshot")
  assert.ok(!("ariaSnapshot" in snapshot))
  const toggle = snapshot.components.find((e: Report) => e.actions.includes("setChecked"))
  const value = !toggle.checked
  const switched = await capture({ kind: "act", steps: [{ ref: toggle.ref, action: "setChecked", args: [value] }] })
  assert.equal(switched.reducedMotion, true)
  assert.ok(switched.actionResult.ok)
  assert.ok(switched.stateDiff.changed.some((e: Report) => e.ref === toggle.ref && e.checked === value))
  const invalid = await raw("sodium_capture", {
    action: { kind: "act", steps: [{ ref: toggle.ref, action: "invalidAction" }] },
    frames: 3,
  })
  assert.ok(invalid.isError)
  assert.equal(invalid.report.actionResult.ok, false)

  await call("sodium_open", { url: base + "/components/slider" })
  const drag = await capture({
    kind: "drag",
    target: { by: "css", value: ".stage-demo [data-slot=slider-thumb]" },
    dx: 50,
    dy: 0,
  })
  assert.ok(truthy(drag.stateDiff.changed))
  const keyboard = await capture({ kind: "key", key: "ArrowLeft" })
  assert.ok(keyboard.events.some((e: Report) => e.type === "keydown"))

  await call("sodium_open", { url: base + "/blocks/project-board" })
  const label = "Complete Finalize signup flow"
  const [scoped] = await call("sodium_query", { role: "checkbox", name: label, scope: ".stage-demo" })
  const scopedTarget = scoped.matches[0].target
  assert.equal(scopedTarget.scope, ".stage-demo")
  const scopedClick = await capture({ kind: "click", target: scopedTarget }, { region: "target", snapshot: "full" })
  const checkbox = scopedClick.after.components.find((e: Report) => e.label === label)
  assert.ok(checkbox.checked)
  assert.ok(scopedClick.changes.some((c: Report) => c.ref === checkbox.ref && c.value === true))
  const refClick = await capture({ kind: "click", target: { by: "ref", value: checkbox.ref } })
  assert.ok(!refClick.stateDiff.changed.find((e: Report) => e.ref === checkbox.ref).checked)
}

async function checkMovingTarget({ call, raw }: Connection) {
  const capture = recorder(call)
  const site = await serve({ "index.html": MOVING })
  try {
    const [opened] = await call("sodium_open", { url: site.url, reduced_motion: true, snapshot: "full" })
    const [initial] = await call("sodium_snapshot")
    const { capabilities, ...openingState } = withoutConsole(opened)
    assert.equal(capabilities.uiSdk, null)
    assert.deepEqual(openingState, withoutConsole(initial))
    assert.equal(initial.components, null)
    const tree: string = initial.ariaSnapshot
    assert.equal(tree.split('button "Save"').length - 1, 1)
    assert.equal(tree.split('button "Edit"').length - 1, 2)
    assert.ok(tree.includes('button "Save draft"') && tree.includes('link "Settings"'))
    const [buttons] = await call("sodium_query", { role: "button" })
    assert.deepEqual(Object.fromEntries(buttons.matches.map((r: Report) => [r.name, r.count])), {
      Save: 1,
      "Save draft": 1,
      Edit: 2,
    })
    assert.equal(buttons.matches.find((r: Report) => r.name === "Edit").target, null)
    const [scoped] = await call("sodium_query", { role: "button", name: "Edit", scope: "#editor" })
    assert.equal(scoped.matches[0].target.scope, "#editor")
    for (const scope of ["button", ".missing"]) {
      const invalid = await raw("sodium_query", { role: "link", scope })
      assert.ok(invalid.isError && JSON.stringify(invalid.report).includes("Expected one CSS scope"))
    }
    const [saves] = await call("sodium_query", { text: "sAV", kind: "button" })
    assert.deepEqual(new Set(saves.matches.map((r: Report) => r.name)), new Set(["Save", "Save draft"]))
    const [save] = await call("sodium_query", { role: "button", name: "Save", exact: true })
    assert.equal(save.matches.length, 1)
    const [wrongCase] = await call("sodium_query", { role: "button", name: "save", exact: true })
    assert.deepEqual(wrongCase.matches, [])
    const saveTarget = save.matches[0].target
    const review = await capture({ kind: "hover", target: saveTarget }, { region: "target", duration_ms: 100 })
    assert.equal(review.componentCount, null)
    assert.ok(review.maxObservedTravelPx >= 7)
    assert.deepEqual(
      new Set(review.findings.map((f: Report) => f.issue)),
      new Set([
        "Hover moved the hit target",
        "Review animated layout properties",
        "Spatial animation observed with reduced motion enabled",
      ]),
    )
    assert.ok(review.animations.every((a: Report) => a.name !== "ambient"))
    assert.ok(
      !(review.events ?? []).some(
        (e: Report) => e.type.startsWith("transition") && [e.property, ...(e.properties ?? [])].includes("transform"),
      ),
      JSON.stringify(review.events),
    )
    const transition = review.animations.find((a: Report) => [a.name, ...(a.names ?? [])].includes("transform"))
    assert.ok(
      transition.terminalEvents.some((e: Report) => e.type === "finish"),
      JSON.stringify(transition),
    )
    assert.ok(transition.status === "finished" && transition.endedMs > transition.ms)
    assert.ok(!("progress" in transition))
    const recorded = review.recordedFrames
    assert.ok(recorded > review.frameTimesMs.length)
    const motion = review.visualMotion
    assert.ok(motion.firstChangeMs < motion.lastChangeMs && !("changes" in motion))
    assert.ok(motion.changedFrames >= 1 && motion.peak.changedPixels > 0)
    assert.ok(review.events.every((e: Report) => !("nearestFrameIndex" in e) || e.nearestFrameIndex < recorded))
    assert.ok(!truthy(review.unfinishedAnimations))
    const [finalFrame] = await call("sodium_frame", { index: -1, source: "recording" })
    assert.equal(finalFrame.ms, review.frameTimesMs.at(-1))
    const [penultimate] = await call("sodium_frame", { index: -2, source: "recording" })
    assert.ok(penultimate.index === recorded - 2 && penultimate.ms < finalFrame.ms)
    const exit = await capture({ kind: "move", x: 5, y: 5 }, { region: saveTarget })
    assert.ok(exit.events.some((e: Report) => e.type === "pointerout"))
    assert.ok(exit.animations.every((a: Report) => a.name !== "ambient"))
    assert.ok(exit.samples.some((s: Report) => s.transform === "none"))
    const clipped = await capture({ kind: "move", x: 5, y: 5 }, { region: { by: "css", value: "aside" }, padding: 0 })
    assert.equal(clipped.captureRegion.width, 200)
    const [links] = await call("sodium_query", { name: "ETTIN" })
    assert.equal(links.matches.length, 1)
    const click = await capture(
      { kind: "click", target: links.matches[0].target },
      { region: { by: "css", value: "#js-marker" }, padding: 40 },
    )
    assert.ok(click.url.endsWith("#settings"))
    assert.ok(!truthy(click.animations))
    assert.ok(click.visualMotion.changedFrames >= 3)
    assert.equal(click.samples.at(-1).transform, "matrix(1, 0, 0, 1, 24, 0)")
    const [updated] = await call("sodium_snapshot")
    assert.ok(updated.ariaSnapshot.includes('link "Preferences"') && !updated.ariaSnapshot.includes('link "Settings"'))
    const [stale] = await call("sodium_query", { name: "Settings" })
    assert.deepEqual(withoutConsole(stale), { matches: [], nextOffset: null })
    const [photo] = await call("sodium_query", { role: "img", name: "Account photo" })
    assert.deepEqual(photo.matches[0].target, { by: "role", role: "img", name: "Account photo" })
    const [first] = await call("sodium_query", { name: "Result " })
    assert.ok(first.matches.length === 50 && first.nextOffset === 50)
    const [last] = await call("sodium_query", { name: "Result ", offset: first.nextOffset })
    assert.ok(last.matches.length === 1 && last.nextOffset === null)
    assert.ok(!first.matches.some((r: Report) => r.name === last.matches[0].name))
    for (const [name, reason] of [
      ["Edit", "strict mode violation"],
      ["Missing", "Timeout"],
    ]) {
      const failed = await raw("sodium_capture", {
        action: { kind: "click", target: { by: "role", role: "button", name } },
      })
      assert.ok(failed.isError)
      assert.ok(
        failed.report.target.name === name && failed.report.error.includes(reason),
        JSON.stringify(failed.report),
      )
    }
  } finally {
    await site.close()
  }
}

type SmokeCheck = (mcp: Connection, base: string) => Promise<void>

const fixtures: Record<string, SmokeCheck> = {
  inspection: fixture(checkInspection),
  accessibility: fixture(checkAccessibility),
  snapshots: fixture(checkSnapshots),
  movingTarget: checkMovingTarget,
  motion: fixture(checkMotion),
  network: fixture(checkNetwork),
}

const site: Record<string, SmokeCheck> = {
  dialog: checkDialog,
  controls: checkControls,
  buttonAndPopover: checkButtonAndPopover,
  registry: checkRegistry,
}

export function smokeCases(base: string) {
  const cases = [
    ...Object.entries(fixtures).map(([id, check]) => ({ group: "fixtures", id, check })),
    ...Object.entries(site).map(([id, check]) => ({ group: "site", id, check })),
  ]
  return cases.map(({ group, id, check }) => ({
    group,
    id,
    async run() {
      const mcp = await connect({ SODIUM_REGISTRY_URL: base })
      try {
        await check(mcp, base)
      } finally {
        await mcp.close()
      }
    },
  }))
}

if (import.meta.main) {
  const base = (process.argv[2] ?? "http://127.0.0.1:5173").replace(/\/$/, "")
  for (const test of smokeCases(base)) {
    await test.run()
    console.log("Verified", test.id)
  }
}
