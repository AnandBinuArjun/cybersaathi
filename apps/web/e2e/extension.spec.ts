import { test, expect, chromium } from "@playwright/test";
import path from "node:path";

test("MV3 popup checks English and Malayalam without sending text", async () => {
  const dir = path.resolve("../extension/dist");
  const ctx = await chromium.launchPersistentContext("",{
    channel:"chromium", headless:true,
    args:["--disable-extensions-except="+dir,"--load-extension="+dir]
  });
  try {
    const page = await ctx.newPage();
    await page.goto("chrome://extensions/");
    const card = page.locator("extensions-item").filter({hasText:"CyberSaathi"});
    await expect(card).toHaveCount(1);
    const id = await card.getAttribute("id");
    const remote:string[]=[];
    page.on("request",req=>{if(/^https?:/.test(req.url()))remote.push(req.url());});
    await page.goto("chrome-extension://"+id+"/popup.html");
    await page.locator("#message").fill("ACT NOW");
    await page.locator("#check").click();
    await expect(page.locator("#result")).toContainText("Urgency");
    await page.locator("#language").selectOption("ml");
    await expect(page.locator("#message")).toHaveValue("");
    await page.locator("#message").fill("ഒടിപി അയക്കൂ");
    await page.locator("#check").click();
    await expect(page.locator("#result")).toContainText("രഹസ്യവിവരങ്ങൾ");
    expect(remote).toEqual([]);
  } finally { await ctx.close(); }
});
