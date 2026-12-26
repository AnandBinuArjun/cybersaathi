import { expect, test } from "@playwright/test";

test.describe("CyberSaathi Core & Local-First Privacy Journeys", () => {
  test("anonymous message check and language switch run 100% locally with zero API calls", async ({ page }) => {
    const forbiddenRequests: string[] = [];
    page.on("request", (req) => {
      const url = req.url();
      if (url.includes("/api/v1/analyses") || url.includes("/api/v1/assistant")) {
        forbiddenRequests.push(url);
      }
    });

    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/scam/i);

    const textbox = page.getByRole("textbox", { name: /message/i });
    await textbox.fill("URGENT: Share OTP 482910 immediately or your account will be blocked.");
    await page.getByRole("button", { name: /check for scam/i }).click();

    await expect(page.getByText(/critical warning/i)).toBeVisible();
    await page.getByRole("button", { name: /explain in malayalam/i }).click();
    await expect(page.getByText(/ഗുരുതരമായ മുന്നറിയിപ്പ്/)).toBeVisible();

    expect(forbiddenRequests).toEqual([]);
  });

  test("emergency, assistant, and privacy routes render cleanly", async ({ page }) => {
    await page.goto("/emergency");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    await page.goto("/assistant");
    await expect(page.getByRole("heading", { name: /Saathi AI/i })).toBeVisible();

    await page.goto("/settings/privacy");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });

  test("homepage supports 320px mobile viewport without horizontal overflow", async ({ page }) => {
    await page.goto("/");
    await page.setViewportSize({ width: 320, height: 640 });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);
  });
});
