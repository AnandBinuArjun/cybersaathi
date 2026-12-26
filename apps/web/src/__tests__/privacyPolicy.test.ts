import { describe, expect, it } from "vitest";
import { assertActionPermitted, isActionPermitted } from "@/lib/privacy/privacyPolicy";

describe("Central Privacy Policy enforcement", () => {
  it("blocks all remote private-content actions in PRIVATE mode", () => {
    expect(isActionPermitted("PRIVATE", "LOCAL_ANALYSIS")).toBe(true);
    expect(isActionPermitted("PRIVATE", "EXTERNAL_REPUTATION")).toBe(false);
    expect(isActionPermitted("PRIVATE", "CLOUD_AI")).toBe(false);
    expect(isActionPermitted("PRIVATE", "CLOUD_SYNC")).toBe(false);
    expect(isActionPermitted("PRIVATE", "REMOTE_OCR")).toBe(false);
    expect(() => assertActionPermitted("PRIVATE", "CLOUD_AI")).toThrow();
  });

  it("permits external reputation and sync in BALANCED mode but blocks Cloud AI", () => {
    expect(isActionPermitted("BALANCED", "EXTERNAL_REPUTATION")).toBe(true);
    expect(isActionPermitted("BALANCED", "CLOUD_SYNC")).toBe(true);
    expect(isActionPermitted("BALANCED", "CLOUD_AI")).toBe(false);
  });

  it("permits Cloud AI only in CLOUD_ASSISTED mode", () => {
    expect(isActionPermitted("CLOUD_ASSISTED", "CLOUD_AI")).toBe(true);
  });
});
