import { readFile } from "node:fs/promises"
import { expect, type Page } from "@playwright/test"

async function download(page: Page, button: string, filename: string) {
  const pending = page.waitForEvent("download")
  await page.getByRole("button", { name: button, exact: true }).click()
  const file = await pending
  expect(file.suggestedFilename()).toBe(filename)
  return readFile(await file.path(), "utf8")
}

export async function checkSaasLanding(page: Page) {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto("/templates/saas-landing")
  const landing = page.locator('[data-slot="saas-landing"]')
  const art = landing.locator("[data-sd-saas-art]")
  await expect(art).toBeVisible()
  const { y, height } = (await art.boundingBox())!
  expect(y + height).toBeLessThanOrEqual((await landing.locator("[data-sd-saas-samples]").boundingBox())!.y + 1)
  const requests = landing.getByRole("button", { name: "Explore Requests" })
  await expect(requests).toHaveAccessibleDescription("43.8K")
  await requests.press("Enter")
  await expect(landing.locator("#saas-demo")).toBeFocused()
  await expect(landing.getByRole("tab", { name: "Requests" })).toHaveAttribute("aria-selected", "true")
  await landing.getByRole("radio", { name: "Team" }).click()
  await landing.getByRole("button", { name: "Annual" }).click()
  await landing.getByRole("button", { name: "Confirm plan" }).click()
  const confirmation = landing.getByText("Team selected for annual billing. No charge in this demo.")
  await expect(confirmation).toBeVisible()
  await expect(landing.getByRole("radio", { name: "Team" })).toBeChecked()
  await expect(landing.getByRole("button", { name: "Annual" })).toHaveAttribute("aria-pressed", "true")
  await landing.getByRole("button", { name: "Monthly" }).click()
  await expect(confirmation).toHaveCount(0)
}

export async function checkProductLanding(page: Page) {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto("/preview?example=product-landing")
  const finish = page.getByRole("radiogroup", { name: "Preview Finish" })
  await finish.getByRole("radio", { name: "Silver" }).press("ArrowRight")
  await expect(page.getByRole("img", { name: "Studio One in Graphite" })).toHaveCount(2)
  await page.getByRole("button", { name: "Configure · $379" }).click()
  await expect(page.locator("#product-configure")).toBeFocused()
  await page.getByRole("radio", { name: "Chalk, +$20" }).click()
  await expect(finish.getByRole("radio", { name: "Chalk" })).toBeChecked()
  await expect(page.getByRole("img", { name: "Studio One in Chalk" })).toHaveCount(2)
  await page.getByRole("checkbox", { name: /Desk stand/ }).click()
  await page.getByRole("button", { name: "Increase quantity" }).click()
  await expect(page.getByRole("button", { name: "Configure · $828" })).toBeVisible()
  const quote = await download(page, "Download quote", "studio-one.txt")
  expect(quote).toContain("Finish: Chalk  $20")
  expect(quote).toContain("Desk stand  $45")
  expect(quote).toContain("Quantity  2")
  expect(quote).toContain("Total  USD 828")
}

export async function checkEventLanding(page: Page) {
  await page.setViewportSize({ width: 320, height: 740 })
  await page.goto("/preview?example=event-landing")
  await page.getByRole("button", { name: "Site menu" }).click()
  await page.getByRole("link", { name: "Program" }).click()
  await expect(page.locator("#event-program")).toBeFocused()
  const program = await download(page, "Download full calendar", "ridgeline.ics")
  expect(program.match(/BEGIN:VEVENT/g)).toHaveLength(4)
  await page.getByRole("button", { name: /^Save Night ferry/ }).click()
  await page.getByRole("searchbox", { name: "Search sessions" }).fill("snow")
  await expect(page.getByRole("button", { name: /^Details for Night ferry/ })).toHaveCount(0)
  const saved = await download(page, "Download saved calendar (1)", "ridgeline.ics")
  expect(saved.match(/BEGIN:VEVENT/g)).toHaveLength(1)
  expect(saved).toContain("SUMMARY:Night ferry")
  expect(saved).toContain("DTSTART:20271008T190000Z")
}
