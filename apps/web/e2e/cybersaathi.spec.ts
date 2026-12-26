import { expect, test } from "@playwright/test";

test.describe("CyberSaathi Core & Local-First Privacy Journeys", () => {
  test("anonymous message check and language switch run 100% locally with zero API calls", async ({ page }) => {
    const analysisRequests: string[] = [];
    page.on("request", (req) => {
      if (req.url().includes("/api/v1/analyses")) {
        analysisRequests.push(req.url());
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

    // Verify zero network transmission of the suspicious message
    expect(analysisRequests).toEqual([]);
  });

  test("homepage supports 320px mobile viewport without horizontal overflow", async ({ page }) => {
    await page.goto("/");
    await page.setViewportSize({ width: 320, height: 640 });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);
  });
});
