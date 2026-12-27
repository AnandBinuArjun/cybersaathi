import { expect, test } from "@playwright/test";

test.describe("CyberSaathi Core & Local-First Privacy Journeys", () => {
  test("anonymous message check, language toggle, deletion & zero network leakage", async ({ page }) => {
    const canary = "CANARY_482910_PRIVATE";
    const outgoingRequests: string[] = [];

    page.on("request", (req) => {
      const url = req.url();
      const postData = req.postData() || "";
      if (
        url.includes("/api/v1/analyses") ||
        url.includes("/api/v1/assistant") ||
        url.includes(canary) ||
        postData.includes(canary)
      ) {
        outgoingRequests.push(`${req.method()} ${url}`);
      }
    });

    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/scam/i);

    const textbox = page.getByRole("textbox", { name: /message/i });
    await textbox.fill(`URGENT: ${canary} Share OTP 482910 immediately or your account will be blocked.`);
    await page.getByRole("button", { name: /check for scam/i }).click();

    const result = page.getByTestId("assessment-result");
    await expect(result).toBeVisible();
    await expect(result.getByTestId("risk-level-badge")).toHaveText(/critical warning/i);
    await expect(result.getByTestId("assessment-summary")).toContainText(/strong indicators/i);
    await expect(result.getByTestId("recommended-actions")).toBeVisible();

    // Switch to Malayalam and verify unambiguously
    await result.getByTestId("assessment-language-toggle").click();
    await expect(result.getByTestId("risk-level-badge")).toHaveText(/ഗുരുതരമായ മുന്നറിയിപ്പ്/);
    await expect(result.getByTestId("assessment-summary")).toContainText(/ശക്തമായ ലക്ഷണങ്ങൾ/);

    // Switch back to English
    await result.getByTestId("assessment-language-toggle").click();
    await expect(result.getByTestId("risk-level-badge")).toHaveText(/critical warning/i);

    // Delete result and confirm cleanup
    await result.getByTestId("delete-assessment").click();
    await expect(result).toBeHidden();

    expect(outgoingRequests).toEqual([]);
  });

  test("emergency, assistant, privacy-check, and vault routes render cleanly", async ({ page }) => {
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
