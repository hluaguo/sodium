import { expect, test, type Page } from "@playwright/test"
import { readFile } from "node:fs/promises"

type Run = {
  gap: "rest" | number
  overlap: boolean
  jump: number
  hit: string
  focus: string
  state: string
  commits: number
  result: "pass" | "fail" | "not tested"
}
type Options = {
  surface: string
  event: "keydown" | "pointerdown" | "pointermove"
  reset: (page: Page) => Promise<unknown>
  first: (page: Page) => Promise<unknown>
  second: (page: Page) => Promise<unknown>
  read: (page: Page) => Promise<{ state: unknown; commits: number }>
  gaps?: Run["gap"][]
  rest?: number
}
type Check = (page: Page, options: Options) => Promise<{ verdict: Run["result"]; runs: Run[] }>

const skill = await readFile("skills/review-motion/SKILL.md", "utf8")
const source = /```js\n(async function hurriedVsPatient[\s\S]*?)```/.exec(skill)?.[1]
if (!source) throw new Error("skills/review-motion/SKILL.md must contain the hurriedVsPatient function")
const { hurriedVsPatient } = (await import(
  `data:text/javascript,${encodeURIComponent(`${source}\nexport { hurriedVsPatient }`)}`
)) as { hurriedVsPatient: Check }

const guard = "if (menu.getAnimations().length > 0) return"
const snap = "menu.getAnimations().forEach((animation) => animation.finish())"

const menuPage = (beforeChange = "") => `<!doctype html>
<style>
  #menu {
    width: 160px;
    opacity: 0;
    visibility: hidden;
    transform: translateY(-60px);
    transition: opacity 400ms linear, transform 400ms linear, visibility 0s 400ms;
  }
  #menu[data-open] {
    opacity: 1;
    visibility: visible;
    transform: none;
    transition-delay: 0s;
  }
  @media (prefers-reduced-motion: reduce) {
    #menu, #menu[data-open] { transition: none; }
  }
</style>
<button id="trigger">Share</button>
<div id="menu" role="menu" inert><button id="rename" role="menuitem">Rename</button></div>
<script>
  const trigger = document.querySelector("#trigger")
  const menu = document.querySelector("#menu")
  document.body.dataset.closed = 0
  function setOpen(open) {
    ${beforeChange}
    menu.toggleAttribute("data-open", open)
    menu.inert = !open
    if (!open) document.body.dataset.closed++
    document.querySelector(open ? "#rename" : "#trigger").focus()
  }
  trigger.addEventListener("click", () => setOpen(true))
  document.addEventListener("keydown", ({ key }) => key === "Escape" && setOpen(false))
</script>`

const holdPage = (onEscape: string) => `<!doctype html>
<style>
  #hold { width: 200px; height: 40px; }
  #fill { width: 200px; height: 4px; transform: scaleX(0); transform-origin: left; }
</style>
<button id="hold">Hold to delete</button>
<div id="fill"></div>
<script>
  const hold = document.querySelector("#hold")
  const fill = document.querySelector("#fill")
  let progress
  document.body.dataset.deleted = 0
  hold.addEventListener("pointerdown", () => {
    progress = fill.animate({ transform: ["scaleX(0)", "scaleX(1)"] }, 900)
    progress.onfinish = () => document.body.dataset.deleted++
  })
  hold.addEventListener("pointerup", () => progress.cancel())
  document.addEventListener("keydown", ({ key }) => {
    if (key === "Escape") ${onEscape}
  })
</script>`

async function show(page: Page, html: string) {
  await page.mouse.up()
  await page.goto("about:blank")
  await page.setContent(html)
}

const count = async (page: Page, name: string) => Number(await page.locator("body").getAttribute(`data-${name}`))

async function centerOf(page: Page, selector: string) {
  const box = await page.locator(selector).boundingBox()
  if (!box) throw new Error(`${selector} has no box`)
  return [box.x + box.width / 2, box.y + box.height / 2] as const
}

async function checkMenu(page: Page, html: string) {
  await show(page, html)
  const point = await centerOf(page, "#trigger")
  return hurriedVsPatient(page, {
    surface: "#menu",
    event: "keydown",
    reset: () => show(page, html),
    first: () => page.mouse.click(...point),
    second: () => page.keyboard.press("Escape"),
    read: async () => ({ state: await page.locator("#menu").isVisible(), commits: await count(page, "closed") }),
    gaps: ["rest", 40, 120, 220],
    rest: 150,
  })
}

async function checkHold(page: Page, html: string) {
  await show(page, html)
  const point = await centerOf(page, "#hold")
  return hurriedVsPatient(page, {
    surface: "#fill",
    event: "keydown",
    reset: () => show(page, html),
    first: async () => {
      await page.mouse.move(...point)
      await page.mouse.down()
    },
    second: () => page.keyboard.press("Escape"),
    read: async () => ({ state: null, commits: await count(page, "deleted") }),
    gaps: [150, 350, 600],
    rest: 1000,
  })
}

async function escapeWhileOpening(page: Page, html: string) {
  await show(page, html)
  await page.evaluate(() => {
    const recordOverlap = () => {
      const animations = document.querySelector("[role=menu]")?.getAnimations() ?? []
      document.body.dataset.overlap = String(animations.some(({ playState }) => playState === "running"))
    }
    window.addEventListener("keydown", recordOverlap, { capture: true, once: true })
  })
  await page.getByRole("button", { name: "Share" }).click()
  await page.keyboard.press("Escape")
  await expect(page.locator("body")).toHaveAttribute("data-overlap", "true")
}

const overlaps = (runs: Run[]) => runs.map((run) => run.overlap)

test("a menu that ignores Escape while opening fails the hurried runs", async ({ page }) => {
  const { verdict, runs } = await checkMenu(page, menuPage(guard))
  expect(overlaps(runs)).toEqual([false, true, true, true])
  expect(runs[0]).toMatchObject({ state: "false", commits: 1, focus: "trigger", result: "pass" })
  for (const run of runs.slice(1))
    expect(run).toMatchObject({ state: "true", commits: 0, focus: "rename", result: "fail" })
  expect(verdict).toBe("fail")
})

test("the same menu passes once it always records the new state", async ({ page }) => {
  const { verdict, runs } = await checkMenu(page, menuPage())
  expect(overlaps(runs)).toEqual([false, true, true, true])
  for (const run of runs) expect(run).toMatchObject({ state: "false", commits: 1, focus: "trigger", result: "pass" })
  expect(verdict).toBe("pass")
})

test("a snap that ends in the right place is a lead, not a failure", async ({ page }) => {
  const { verdict, runs } = await checkMenu(page, menuPage(snap))
  expect(verdict).toBe("pass")
  expect(runs[1].jump).toBeGreaterThan(runs[0].jump)
})

test("nothing moving under reduced motion reads as not tested", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  const { verdict, runs } = await checkMenu(page, menuPage())
  expect(overlaps(runs)).toEqual([false, false, false, false])
  expect(verdict).toBe("not tested")
})

test("a hold cancelled before 900ms passes with nothing committed", async ({ page }) => {
  const html = holdPage("progress.cancel()")
  const { verdict, runs } = await checkHold(page, html)
  expect(overlaps(runs)).toEqual([true, true, true])
  expect(runs.map((run) => run.commits)).toEqual([0, 0, 0])
  expect(verdict).toBe("pass")
  await show(page, html)
  await page.mouse.move(...(await centerOf(page, "#hold")))
  await page.mouse.down()
  await expect(page.locator("body")).toHaveAttribute("data-deleted", "1")
})

test("a hold that still commits after Escape fails", async ({ page }) => {
  const { verdict, runs } = await checkHold(page, holdPage(`fill.style.opacity = "0"`))
  expect(overlaps(runs)).toEqual([true, true, true])
  expect(runs.map((run) => run.commits)).toEqual([1, 1, 1])
  expect(verdict).toBe("fail")
})

test("the plain regression test tells the broken menu from the fixed one", async ({ page }) => {
  const menu = page.locator("[role=menu]")
  await escapeWhileOpening(page, menuPage(guard))
  await expect(menu).not.toHaveAttribute("inert")
  await expect(page.locator("#rename")).toBeFocused()
  await escapeWhileOpening(page, menuPage())
  await expect(menu).toBeHidden()
  await expect(page.getByRole("button", { name: "Share" })).toBeFocused()
})
