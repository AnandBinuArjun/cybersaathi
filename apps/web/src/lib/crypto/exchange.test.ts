// @vitest-environment node
import { expect, it } from "vitest";
import { openMessage, sealMessage, openTransfer, sealTransfer } from "./exchange";

it("reads the same bilingual sample as Android and enforces expiry",async()=>{
  const packet="CwsLCwsLCwsLCwsL.VorGE91NR0EPAhlBeteRdx1sVuUDTmtTSsU4L-1a-qyeBqEqU97zTyl_dBDIdQ2GECZNMw1sXSAY9p2SO2V5Nylfh4fN_-eKy-077hk";
  const key="BwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwc";
  expect(await openMessage(packet,key,1859999999999)).toBe("Example മലയാളം");
  await expect(openMessage(packet,key,1860000000000)).rejects.toThrow();
  const result=await sealMessage("Please check this");
  expect(await openMessage(result.packet,result.secret)).toBe("Please check this");
  await expect(openMessage(result.packet,key)).rejects.toThrow();
});

it("binds the encrypted transfer to its own record",async()=>{
  const item = {notes:"private sample"};
  const {secret,envelope}=await sealTransfer(item,"cybersaathi:sync:one");
  expect(JSON.stringify(envelope)).not.toContain(item.notes);
  expect(await openTransfer(secret,envelope,"cybersaathi:sync:one")).toEqual(item);
  await expect(openTransfer(secret,envelope,"cybersaathi:sync:two")).rejects.toThrow();
});
