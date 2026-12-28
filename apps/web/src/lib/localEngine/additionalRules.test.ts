// @vitest-environment node
import {it,expect} from "vitest";
import {evaluateMessageLocal} from "./riskEngine";

it("distinguishes an instruction from advice",()=>{
  const hits=(text:string)=>evaluateMessageLocal(text,"en","IN").indicators.map(i=>i.type);
  expect(hits("Please grant me remote access now")).toContain("REMOTE_SUPPORT_REQUEST");
  expect(hits("Never grant a caller remote access")).not.toContain("REMOTE_SUPPORT_REQUEST");
  expect(hits("ഉറപ്പായ ലാഭം ലഭിക്കും")).toContain("ADVANCE_OR_RETURN");
});
