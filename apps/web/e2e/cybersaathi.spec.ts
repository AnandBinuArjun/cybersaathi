import { expect, test } from "@playwright/test";

test.describe("CyberSaathi Core User Journeys", () => {
  test("homepage loads above-the-fold scam checker and supports responsive viewports", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/scam/i);
    await expect(page.getByRole("tab", { name: /message/i })).toBeVisible();
    await expect(page.getByRole("tab", { name: /website/i })).toBeVisible();
    await expect(page.getByRole("tab", { name: /screenshot/i })).toBeVisible();
    await expect(page.getByRole("tab", { name: /qr code/i })).toBeVisible();

    // Check 320px mobile layout has no horizontal overflow
    await page.setViewportSize({ width: 320, height: 640 });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);
  });

  test("emergency and assistant routes render cleanly", async ({ page }) => {
    await page.goto("/emergency");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    await page.goto("/assistant");
    await expect(page.getByRole("heading", { name: /Saathi AI/i })).toBeVisible();
  });
});
