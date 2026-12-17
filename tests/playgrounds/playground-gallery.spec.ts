import { readFile } from "node:fs/promises"
import { expect, test, type Page } from "@playwright/test"
import { unzipSync } from "fflate"
import { works, workHref } from "../../site/playground/works.ts"

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true })

async function copy(page: Page, label: string) {
  const action = page.locator(".play-actions button").nth(label === "Copy link" ? 1 : 0)
  await expect(action).toHaveAccessibleName(label)
  await action.click()
  await expect(action).toHaveAttribute("data-copy-status", "copied")
  return page.evaluate(() => navigator.clipboard.readText())
}

async function touchSlide(page: Page, fraction: number) {
  const thumb = (await page.locator('[data-slot="slider-thumb"]').boundingBox())!
  const track = (await page.locator('[data-slot="slider-track"]').boundingBox())!
  const session = await page.context().newCDPSession(page)
  const start = thumb.x + thumb.width / 2
  const end = track.x + track.width * fraction
  const y = thumb.y + thumb.height / 2
  await session.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: start, y }] })
  for (let i = 1; i <= 6; i++) {
    await session.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x: start + ((end - start) * i) / 6, y }],
    })
  }
  await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] })
  await session.detach()
}

test.describe("Playground gallery", () => {
  test.use({ permissions: ["clipboard-read", "clipboard-write"] })

  test("direct links, navigation and runnable scene downloads", async ({ page }) => {
    await page.goto("/playground")
    for (const work of works) {
      await page.locator(`.play-entry[href="${workHref(work)}"]`).click()
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(work.title)
      await expect(page).toHaveTitle(work.title + " · Sodium Playground")
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
        "href",
        "https://sodium-ui.dev" + workHref(work),
      )
      const pending = page.waitForEvent("download")
      await page.getByRole("link", { name: "Solid 2 source" }).click()
      const file = await pending
      expect(file.suggestedFilename()).toBe("sodium-" + work.slug + ".zip")
      const files = unzipSync(await readFile(await file.path()))
      const required = [
        "package.json",
        "vite.config.ts",
        "src/main.tsx",
        "src/styles/sodium.css",
        "src/" + work.slug + "/index.tsx",
        "src/components/ui/" + work.component + ".tsx",
      ]
      if (work.slug === "rain-window") required.push("src/rain-window/rain.mp3")
      if (work.slug === "sunset-slider") required.push("src/sunset-slider/last-light.mp3")
      for (const name of required) expect(files[name]?.length, name).toBeGreaterThan(0)
      await page.getByRole("navigation", { name: "Playground" }).getByRole("link", { name: "Playground" }).click()
    }
  })

  test("Rain Window reaches 70% both ways and restores the cat from each link", async ({ page }) => {
    await page.goto("/playground/rain-window")
    const slider = page.getByRole("slider", { name: "Window opening" })
    for (const [from, state] of [
      [100, "awake"],
      [0, "asleep"],
    ] as const) {
      await button(page, from + "% → 70%").click()
      await expect(slider).toHaveValue(String(from))
      await expect(slider).toHaveValue("70")
      await expect(page.getByText("Cat " + state, { exact: true })).toBeVisible()
      const url = new URL(await copy(page, "Copy link"))
      expect(url.searchParams.get("cat")).toBe(state)
      await page.goto(url.href)
      await expect(slider).toHaveValue("70")
      await expect(page.getByText("Cat " + state, { exact: true })).toBeVisible()
      await expect(button(page, "Play rain")).toBeVisible()
    }
    await slider.press("End")
    await expect(page.getByText("Cat awake", { exact: true })).toBeVisible()
    await slider.press("Home")
    await expect(page.getByText("Cat asleep", { exact: true })).toBeVisible()
    await button(page, "Reset").click()
    await expect(slider).toHaveValue("70")
    await page.getByRole("radio", { name: "Light" }).click()
    await expect(page.getByText("Cat awake", { exact: true })).toBeVisible()
    expect(await copy(page, "Copy AI prompt")).toContain("Wake it at 60%")
    const url = await copy(page, "Copy link")
    await page.goto(url)
    await expect(page.getByRole("radio", { name: "Light" })).toBeChecked()
    await expect(page.getByText("Cat awake", { exact: true })).toBeVisible()
  })

  test("Sunset Slider keeps the sun on the path and shares a paused position", async ({ page }) => {
    await page.goto("/playground/sunset-slider")
    const sun = page.getByRole("slider", { name: "Sun" })
    await expect(sun).toHaveValue("30")
    const thumb = page.locator('[data-slot="slider-thumb"]')
    const initial = (await thumb.boundingBox())!
    await page.getByRole("radio", { name: "Steep" }).click()
    await expect.poll(async () => (await thumb.boundingBox())!.y).toBeLessThan(initial.y)
    await button(page, "Forward 10 seconds").click()
    await expect(sun).toHaveValue("40")
    await page.goto(await copy(page, "Copy link"))
    await expect(sun).toHaveValue("40")
    await expect(page.getByRole("radio", { name: "Steep" })).toBeChecked()
    await expect.poll(() => page.locator("audio").evaluate((el: HTMLAudioElement) => el.currentTime)).toBeCloseTo(40)
    expect(await copy(page, "Copy AI prompt")).toContain("0.77p^4")
    await button(page, "Play").click()
    await expect(button(page, "Pause")).toBeVisible()
    await expect.poll(async () => Number(await sun.inputValue())).toBeGreaterThan(40)
    await button(page, "Rewind").click()
    await expect(button(page, "Play")).toBeVisible()
    await sun.press("Home")
    await expect(sun).toHaveValue("0")
    await expect(button(page, "Rewind")).toHaveAttribute("aria-pressed", "false")
  })

  test("Split Flap changes rhythm, interrupts and restores a departure", async ({ page }) => {
    await page.goto("/playground/split-flap")
    const message = page.locator("[data-sd-flap-readable]")
    await page.getByRole("radio", { name: "Wave" }).click()
    await expect(message).toContainText("TOKYO")
    await button(page, "Next train").click()
    await button(page, "Previous train").click()
    await expect(page.locator("[data-slot=split-flap]")).toHaveAttribute("data-settled", "")
    await expect(message).toContainText("TOKYO")
    expect(await copy(page, "Copy AI prompt")).toContain("85ms")
    await page.goto(await copy(page, "Copy link"))
    await expect(message).toContainText("TOKYO")
    await expect(page.getByRole("radio", { name: "Wave" })).toBeChecked()
    await button(page, "Reset").click()
    await expect(message).toContainText("KYOTO")
  })

  test.describe("touch", () => {
    test.use({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      reducedMotion: "reduce",
      colorScheme: "dark",
    })
    test("scrubs both sliders and respects reduced motion on a narrow screen", async ({ page }) => {
      await page.goto("/playground/rain-window")
      const opening = page.getByRole("slider", { name: "Window opening" })
      await expect(opening).toHaveValue("70")
      await touchSlide(page, 1)
      await expect(page.getByText("Cat awake", { exact: true })).toBeVisible()
      await button(page, "Mute rain").tap()
      await expect(button(page, "Play rain")).toBeVisible()
      await button(page, "0% → 70%").tap()
      await expect(opening).toHaveValue("70")
      await expect(page.getByText("Cat asleep", { exact: true })).toBeVisible()
      await page.goto("/playground/sunset-slider")
      const sun = page.getByRole("slider", { name: "Sun" })
      await expect(sun).toHaveValue("30")
      await touchSlide(page, 0.25)
      await expect.poll(async () => Math.abs(Number(await sun.inputValue()) - 15)).toBeLessThan(0.5)
      await button(page, "Play").tap()
      await expect(button(page, "Pause")).toBeVisible()
      await button(page, "Rewind").tap()
      await expect(sun).toHaveValue("0")
      for (const work of works) {
        await page.goto(workHref(work))
        await expect(page.locator(".play-art")).toBeVisible()
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
      }
    })
  })
})
