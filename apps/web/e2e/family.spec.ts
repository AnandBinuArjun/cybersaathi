import { test, expect } from "@playwright/test";

test("local family handoff with no content or key in network requests",async({page})=>{
  const seen:string[]=[];
  page.on("request", r=>seen.push(r.url(),r.postData()||""));
  await page.goto("/");
  await page.getByRole("button",{name:"Ask a trusted person",exact:true}).click();
  const sample="EXAMPLE_CYBERSAATHI_FAMILY";
  await page.getByLabel("Remove private details before sending").fill(sample);
  await page.getByLabel("We agreed to share this text").check();
  await page.getByRole("button",{name:"Encrypt for 24 hours"}).click();
  const output=page.getByTestId("family-output");
  await expect(output).toBeVisible();
  const packet=await output.inputValue();
  expect(packet).not.toContain(sample);
  await page.getByRole("button",{name:"Show key separately"}).click();
  await expect(output).toHaveAttribute("aria-label","Separate private key");
  const key=await output.inputValue();
  expect(key).toHaveLength(43);
  await page.getByRole("button",{name:"Read a message"}).click();
  await page.getByLabel("Encrypted message",{exact:true}).fill(packet);
  await page.getByLabel("Separate private key",{exact:true}).fill(key);
  await page.getByRole("button",{name:"Open locally",exact:true}).click();
  await expect(page.getByText(sample,{exact:true})).toBeVisible();
  expect(seen.some(v=>v.includes(sample)||v.includes(key))).toBe(false);
});
