import { expect, test, type Page } from "@playwright/test"
import { faults, fixSkill, type FaultId } from "../../site/lib/fix-faults.ts"

const screen = (page: Page) => page.locator(".invoices")
const newInvoice = (page: Page) => page.getByRole("button", { name: "New invoice", exact: true })
const filter = (page: Page) => page.getByRole("button", { name: /^Filter:/ })

async function visit(page: Page, version: "before" | "after") {
  await page.goto("/fix")
  await expect(screen(page)).toBeVisible()
  if ((await screen(page).getAttribute("data-version")) === version) return
  await screen(page).hover({ position: { x: 300, y: 450 } })
  await page.keyboard.press("f")
  await expect(screen(page)).toHaveAttribute("data-version", version)
}

const settled = (page: Page) =>
  screen(page).evaluate(async (el) => {
    await Promise.allSettled(el.getAnimations({ subtree: true }).map((animation) => animation.finished))
  })

async function moved(page: Page, act: () => Promise<void>) {
  await settled(page)
  await page.evaluate(() => {
    const seen = new Set<string>()
    document.addEventListener("transitionrun", ({ target, propertyName }) => {
      if (target instanceof HTMLElement && target.matches(".menu, .dialog, .invoice, .new-invoice"))
        seen.add(propertyName)
    })
    Object.assign(window, { seen })
  })
  await act()
  await settled(page)
  return page.evaluate(() => [...(window as unknown as { seen: Set<string> }).seen].sort())
}

const use: Partial<Record<FaultId, (page: Page) => Promise<void>>> = {
  open: (page) => filter(page).click(),
  hover: (page) => newInvoice(page).hover({ position: { x: 60, y: 37 } }),
  dialog: (page) => newInvoice(page).click(),
  rows: (page) => page.getByRole("button", { name: "Compact", exact: true }).click(),
}
const properties: Partial<Record<FaultId, [before: string[], after: string[]]>> = {
  open: [["max-height"], ["opacity", "scale"]],
  hover: [["transform"], []],
  dialog: [["transform"], ["opacity", "scale"]],
  rows: [["font-size", "height"], []],
}

test.describe("Fix page", () => {
  test("the text explains the fault before and the fix after", async ({ page }) => {
    await visit(page, "before")
    await expect(page.getByText(faults[0].problem)).toBeVisible()
    await page.keyboard.press("f")
    await expect(page.getByText(faults[0].fixed)).toBeVisible()
    await expect(page.getByText(faults[0].problem)).toHaveCount(0)
  })

  for (const [at, version] of (["before", "after"] as const).entries())
    for (const { id, action } of faults) {
      const act = use[id]
      if (!act) continue
      test(`${version}: ${action}`, async ({ page }) => {
        await visit(page, version)
        const found = await moved(page, () => act(page))
        for (const name of properties[id]![at]!) expect(found).toContain(name)
        if (version === "after") expect(found.filter((name) => /height|transform|font/.test(name))).toEqual([])
      })
    }

  test("the flip repeats the selected step and the keyboard reaches everything", async ({ page }) => {
    await visit(page, "before")
    await page.getByRole("switch").click()
    await expect(screen(page)).toHaveAttribute("data-version", "after")
    await expect(page.getByRole("menu")).toBeVisible()
    await filter(page).click()

    await filter(page).focus()
    await page.keyboard.press("Enter")
    await page.keyboard.press("ArrowDown")
    await page.keyboard.press("Enter")
    await expect(filter(page)).toBeFocused()
    await expect(page.locator(".invoice")).toHaveCount(2)

    await newInvoice(page).focus()
    await page.keyboard.press("Enter")
    await page.keyboard.press("Tab")
    await page.keyboard.type("Fern off")
    await page.keyboard.press("Tab")
    await page.keyboard.type("500")
    await page.keyboard.press("Enter")
    await expect(page.locator(".invoice").first()).toContainText("Fern off")
    await expect(newInvoice(page)).toBeFocused()
  })

  test("reduced motion starts on the fixed screen, which only fades", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.goto("/fix")
    await expect(screen(page)).toHaveAttribute("data-version", "after")
    expect(await moved(page, () => newInvoice(page).click())).toEqual(["opacity"])
  })

  test("a phone shows the command and the switch without scrolling", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 780 })
    await page.goto("/fix")
    const command = page.locator(".fix-command code").first()
    await expect(command).toHaveText(fixSkill.install, { useInnerText: true })
    await expect(command).toBeInViewport({ ratio: 1 })
    await expect(page.getByRole("switch")).toBeInViewport({ ratio: 1 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
  })
})
