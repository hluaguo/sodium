import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"
import { expect, test } from "@playwright/test"

test("year in review tells its story by mouse, keyboard and touch", async ({ page }) => {
  const errors: string[] = []
  page.on("pageerror", (error) => errors.push(String(error)))
  await page.goto("/preview?example=year-in-review")
  const story = page.locator('[data-slot="year-in-review-story"]')
  const heading = story.getByRole("heading")
  const next = story.getByRole("button", { name: "Next" })
  const back = story.getByRole("button", { name: "Back" })
  const book = (title: string) => story.locator(`[data-year-item="${title}"]`)

  await test.step("the same elements move through every chapter", async () => {
    await expect(story.locator("[data-year-item]")).toHaveCount(24)
    await expect(back).toHaveAttribute("aria-disabled", "true")
    const kept = await book("Middlemarch").elementHandle()
    const start = await book("Middlemarch").evaluate((node) => (node as HTMLElement).style.transform)
    for (const words of [
      "8,799 pages.",
      "took one day.",
      "July was your month.",
      "And Middlemarch.",
      "That was 2026.",
    ]) {
      await next.click()
      await expect(heading).toContainText(words)
    }
    assert.ok(await kept?.evaluate((node) => node.isConnected))
    assert.notEqual(await book("Middlemarch").evaluate((node) => (node as HTMLElement).style.transform), start)
  })

  await test.step("the picture is a real 1080 by 1350 PNG", async () => {
    const [saved] = await Promise.all([
      page.waitForEvent("download"),
      story.getByRole("button", { name: "Save image" }).click(),
    ])
    assert.equal(saved.suggestedFilename(), "2026-books.png")
    const file = await readFile(await saved.path())
    assert.equal(file.toString("latin1", 1, 4), "PNG")
    assert.deepEqual([file.readUInt32BE(16), file.readUInt32BE(20)], [1080, 1350])
    await expect(story.getByRole("status")).toHaveText("Saved 2026-books.png")
  })

  await test.step("keys and chapter marks", async () => {
    await page.keyboard.press("ArrowLeft")
    await expect(heading).toContainText("And Middlemarch.")
    await story.getByRole("button", { name: "Your 2026 in books" }).click()
    await expect(heading).toContainText("Your 2026 in books")
    await page.keyboard.press("ArrowRight")
    await expect(heading).toContainText("8,799 pages.")
    await back.click()
    await expect(back).toBeFocused()
  })

  await test.step("pointing at a book reads it out", async () => {
    await page.waitForTimeout(1800)
    await book("Dracula").hover()
    await expect(story.getByRole("status")).toContainText("Dracula, Bram Stoker454 pages, Oct 14 – 27, 32 a day")
  })

  await test.step("phone and reduced motion", async () => {
    await page.setViewportSize({ width: 360, height: 740 })
    await page.emulateMedia({ reducedMotion: "reduce" })
    await next.click()
    const { wide, moving } = await page.evaluate(() => ({
      wide: document.documentElement.scrollWidth,
      moving: document.getAnimations().filter((one) => {
        const target = one.effect instanceof KeyframeEffect ? one.effect.target : null
        return target?.closest("[data-year-item]")
      }).length,
    }))
    assert.deepEqual([wide, moving], [360, 0])
  })

  await test.step("every figure is in the table", async () => {
    await expect(page.getByRole("row")).toHaveCount(25)
    await expect(page.getByRole("row", { name: /Middlemarch/ })).toContainText("880")
  })
  assert.deepEqual(errors, [])
})
