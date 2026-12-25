import assert from "node:assert/strict"
import { expect, test } from "@playwright/test"

test("ai chat streams, branches, retries, edits, attaches and deletes", async ({ page }) => {
  const errors: string[] = []
  page.on("pageerror", (error) => errors.push(String(error)))
  await page.goto("/preview?example=ai-chat")
  const app = page.locator('[data-slot="ai-chat"]')
  const side = app.locator("aside")
  const busy = app.locator('[data-sd-ai-answer][aria-busy="true"]')
  const field = app.getByRole("textbox", { name: "Message" })
  await test.step("approve", async () => {
    await expect(app.locator('[data-slot="conversation"]')).toHaveAttribute("data-pinned", "")
    const [d] = await Promise.all([
      page.waitForEvent("download"),
      app.getByRole("button", { name: "Approve: Save eclipse-tarifa.ics" }).click(),
    ])
    assert.equal(d.suggestedFilename(), "eclipse-tarifa.ics")
    await expect(app).toContainText("wherever you wake up", { timeout: 8000 })
    await expect(app.getByRole("status").filter({ hasText: "Approved" })).toBeVisible()
  })
  await test.step("branch", async () => {
    await side.getByRole("button", { name: "Rename photos by date", exact: true }).click()
    await expect(app).toContainText("Rehearse first")
    await app.getByRole("button", { name: "Previous version" }).click()
    await expect(app).toContainText("nothing to install")
  })
  await test.step("retry-error", async () => {
    await side.getByRole("button", { name: /^Letter about my deposit/ }).click()
    await app.getByRole("button", { name: "Retry" }).click()
    await expect(busy).toHaveCount(1)
    await app.getByRole("button", { name: "Stop", exact: true }).click()
    await expect(app).toContainText("You stopped this answer")
    await expect(app.locator("[data-sd-branch-readable]")).toHaveText("Version 2 of 2")
  })
  await test.step("new-chat", async () => {
    await side.getByRole("button", { name: "New chat", exact: true }).click()
    await expect(field).toBeFocused()
    await app.getByRole("button", { name: "Why is the sky dark at night?" }).click()
    await field.fill("And in summer?")
    await field.press("Enter")
    await expect(app.locator("[data-sd-composer-queue]")).toContainText("And in summer?")
    await expect(app).toContainText("connectChat", { timeout: 20000 })
    await expect(busy).toHaveCount(0, { timeout: 12000 })
    await expect(side.locator("li")).toHaveCount(5)
  })
  await test.step("edit", async () => {
    await app.locator("[data-sd-ai-question]").first().hover()
    await app.getByRole("button", { name: "Edit message" }).first().click()
    const edit = app.getByRole("textbox", { name: "Edit your message" })
    await expect(edit).toBeFocused()
    await edit.press("Escape")
    await expect(app.getByRole("button", { name: "Edit message" }).first()).toBeFocused()
    await page.keyboard.press("Enter")
    await edit.fill("Write a toast for a friend who hates toasts")
    await edit.press("Enter")
    await expect(app).toContainText("sit down now", { timeout: 9000 })
    await expect(app.locator("[data-sd-ai-question]")).toHaveCount(1)
  })
  await test.step("rename-delete-undo", async () => {
    await side.getByRole("button", { name: "Options for Why is the sky dark at night?" }).click()
    await page.getByRole("menuitem", { name: "Rename" }).click()
    const name = side.getByRole("textbox", { name: /^Rename/ })
    await expect(name).toBeFocused()
    await name.fill("Dark sky")
    await name.press("Enter")
    await expect(side.getByRole("button", { name: "Dark sky", exact: true })).toBeFocused()
    await side.getByRole("button", { name: "Options for Dark sky" }).click()
    await page.getByRole("menuitem", { name: "Delete" }).click()
    await expect(side.locator("li")).toHaveCount(4)
    await side.getByRole("button", { name: "Undo delete" }).click()
    await expect(side.locator("li")).toHaveCount(5)
    await expect(app.locator('[data-slot="ai-chat-title"]')).toHaveText("Dark sky")
  })
  await test.step("attach", async () => {
    await app.locator('input[type="file"]').setInputFiles([
      { name: "notes.md", mimeType: "text/markdown", buffer: Buffer.from("# hi") },
      {
        name: "dot.png",
        mimeType: "image/png",
        buffer: Buffer.from(
          "iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFUlEQVR42mNk+M9Qz0AEYBxVSF+FAAhKDveksOjmAAAAAElFTkSuQmCC",
          "base64",
        ),
      },
      { name: "plan.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF") },
    ])
    await expect(app.getByRole("alert")).toContainText("plan.pdf can't be read here")
    await expect(app.locator('[data-slot="attachment-list-item"]')).toHaveCount(2)
    await field.fill("Look")
    await field.press("Enter")
    await expect(app.locator("[data-sd-ai-files] img")).toHaveCount(1)
    await expect(app.locator("[data-sd-ai-file]")).toContainText("notes.md")
  })
  await test.step("search", async () => {
    await side.getByRole("searchbox", { name: "Search chats" }).fill("levante")
    await expect(side.locator("li")).toHaveCount(1)
    await side.getByRole("searchbox", { name: "Search chats" }).fill("zzz")
    await expect(side).toContainText("No chats match.")
  })
  await test.step("phone", async () => {
    await page.setViewportSize({ width: 360, height: 740 })
    await app.getByRole("button", { name: "Open chats" }).click()
    const drawer = page.getByRole("dialog")
    await drawer.getByRole("button", { name: "Bread that spread flat", exact: true }).click()
    await expect(drawer).toHaveCount(0)
    await expect(app).toContainText("overproofed")
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 360)
  })
  assert.deepEqual(errors, [])
})
