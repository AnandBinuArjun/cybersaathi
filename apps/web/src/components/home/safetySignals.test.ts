import { describe, expect, it } from "vitest";
import en from "../../../messages/en.json";
import ml from "../../../messages/ml.json";
import { findSignals, paymentDetails } from "./safetySignals";

describe("conversation review", () => {
  for (const {safetyTools: t} of [en, ml]) {
    it("preserves line order across scripts", () => {
      const matches = findSignals("Hello\r\nACT   NOW\nഒടിപി അയക്കൂ\npanam ayakku", t.rules);
      expect(matches.map(m => [m.line, m.rule])).toEqual([[2,0],[3,3],[4,4]]);
      expect(findSignals("See you tomorrow", t.rules)).toEqual([]);
      expect(findSignals("act now\n".repeat(100), t.rules)).toHaveLength(20);
      expect(t.lessons.every(x => !!x.options[x.answer])).toBe(true);
    });
  }
});

it("rejects conflicting or malformed payment fields", () => {
  expect(paymentDetails("upi://pay?pa=test@demo&pn=Example+Shop&am=12.40")?.pn).toBe("Example Shop");
  for (const suffix of ["&PA=second@demo", "&am=NaN", "&tn=%E2%80%AE", "&pn=%ZZ"]) {
    expect(paymentDetails("upi://pay?pa=test@demo" + suffix)).toBeNull();
  }
});
