import { describe, expect, it } from "vitest";
import en from "../../messages/en.json";
import ml from "../../messages/ml.json";

function collectKeys(obj: Record<string, unknown>, prefix = ""): string[] {
  const keys: string[] = [];
  for (const [k, v] of Object.entries(obj)) {
    const full = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === "object" && !Array.isArray(v)) {
      keys.push(...collectKeys(v as Record<string, unknown>, full));
    } else {
      keys.push(full);
    }
  }
  return keys.sort();
}

describe("Translation key parity (en vs ml)", () => {
  it("has identical translation keys in English and Malayalam", () => {
    const enKeys = collectKeys(en as Record<string, unknown>);
    const mlKeys = collectKeys(ml as Record<string, unknown>);
    expect(mlKeys).toEqual(enKeys);
  });
});
