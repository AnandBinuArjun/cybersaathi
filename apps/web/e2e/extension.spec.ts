import { test, expect, chromium } from "@playwright/test";
import path from "node:path";
import { existsSync } from "node:fs";
import { execFileSync } from "node:child_process";

test("MV3 popup checks English and Malayalam without sending text", async () => {
  const dir = path.resolve("../extension/dist");
  if (!existsSync(path.join(dir,"manifest.json"))) execFileSync(process.execPath, [path.resolve("../extension/build.mjs")]);
  const ctx = await chromium.launchPersistentContext("",{
    channel:"chromium", headless:true,
    args:["--disable-extensions-except="+dir,"--load-extension="+dir]
  });
  try {
    const page = await ctx.newPage();
    const worker = ctx.serviceWorkers()[0] ?? await ctx.waitForEvent("serviceworker");
    const id = new URL(worker.url()).hostname;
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
