import { test, expect } from "@playwright/test";

test("offline navigation runs the local engine without caching private content", async ({ page, context }) => {
  await page.goto("/");
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole("heading", { name: "Offline scam check" })).toBeVisible();
  const field = page.locator("textarea");
  await field.fill("Send me your OTP now. Synthetic sample 719.");
  await page.locator("#check").click();
  await expect(page.getByRole("status")).toContainText("Confidence");
  await page.locator("#clear").click();
  await expect(field).toHaveValue("");
  await expect(page.getByRole("status")).toBeEmpty();
  await page.locator("#language").selectOption("ml");
  await page.locator("#mode").selectOption("url");
  await field.fill("https://example.invalid");
  await page.locator("#check").click();
  await expect(page.getByRole("status")).toContainText("·");
  expect(await page.evaluate(async () => {
    const paths = [];
    for (const key of await caches.keys()) {
      if (!key.startsWith("cybersaathi-shell-")) continue;
      for (const req of await (await caches.open(key)).keys()) paths.push(new URL(req.url).pathname);
    }
    return paths.sort();
  })).toEqual(["/offline/check.js", "/offline/index.html", "/offline/style.css"]);
  await context.setOffline(false);
});
