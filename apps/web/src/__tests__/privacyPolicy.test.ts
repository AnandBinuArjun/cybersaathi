import { afterEach, describe, expect, it, vi } from "vitest";
import { assertActionPermitted, isActionPermitted, isLocalOnlyBuild } from "@/lib/privacy/privacyPolicy";

afterEach(() => vi.unstubAllEnvs());

describe("Central Privacy Policy enforcement", () => {
  it("blocks all remote private-content actions in PRIVATE mode", () => {
    expect(isActionPermitted("PRIVATE", "LOCAL_ANALYSIS")).toBe(true);
    expect(isActionPermitted("PRIVATE", "EXTERNAL_REPUTATION")).toBe(false);
    expect(isActionPermitted("PRIVATE", "CLOUD_AI")).toBe(false);
    expect(isActionPermitted("PRIVATE", "CLOUD_SYNC")).toBe(false);
    expect(isActionPermitted("PRIVATE", "REMOTE_OCR")).toBe(false);
    expect(() => assertActionPermitted("PRIVATE", "CLOUD_AI")).toThrow();
  });

  it("fails closed when no API or hosted account backend is configured", () => {
    vi.stubEnv("NEXT_PUBLIC_LOCAL_ONLY", "0");
    vi.stubEnv("NEXT_PUBLIC_API_URL", "");
    vi.stubEnv("NEXT_PUBLIC_ACCOUNT_BACKEND", "");
    expect(isLocalOnlyBuild()).toBe(true);
    expect(isActionPermitted("BALANCED", "LOCAL_ANALYSIS")).toBe(true);
    expect(isActionPermitted("BALANCED", "EXTERNAL_REPUTATION")).toBe(false);
    expect(isActionPermitted("CLOUD_ASSISTED", "CLOUD_AI")).toBe(false);
    expect(isActionPermitted("BALANCED", "CLOUD_SYNC")).toBe(false);
  });

  it("permits external reputation and sync in BALANCED mode but blocks Cloud AI when API is configured", () => {
    vi.stubEnv("NEXT_PUBLIC_LOCAL_ONLY", "0");
    vi.stubEnv("NEXT_PUBLIC_API_URL", "https://api.example.test");
    vi.stubEnv("NEXT_PUBLIC_ACCOUNT_BACKEND", "");
    expect(isActionPermitted("BALANCED", "EXTERNAL_REPUTATION")).toBe(true);
    expect(isActionPermitted("BALANCED", "CLOUD_SYNC")).toBe(true);
    expect(isActionPermitted("BALANCED", "CLOUD_AI")).toBe(false);
  });

  it("permits Cloud AI only in CLOUD_ASSISTED mode when API is configured", () => {
    vi.stubEnv("NEXT_PUBLIC_LOCAL_ONLY", "0");
    vi.stubEnv("NEXT_PUBLIC_API_URL", "https://api.example.test");
    vi.stubEnv("NEXT_PUBLIC_ACCOUNT_BACKEND", "");
    expect(isActionPermitted("CLOUD_ASSISTED", "CLOUD_AI")).toBe(true);
  });

  it("fails closed when the Supabase backend flag is set without client configuration", () => {
    vi.stubEnv("NEXT_PUBLIC_LOCAL_ONLY", "0");
    vi.stubEnv("NEXT_PUBLIC_API_URL", "https://api.example.test");
    vi.stubEnv("NEXT_PUBLIC_ACCOUNT_BACKEND", "supabase");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "");
    expect(isLocalOnlyBuild()).toBe(true);
    expect(isActionPermitted("BALANCED", "CLOUD_SYNC")).toBe(false);
    expect(isActionPermitted("BALANCED", "EXTERNAL_REPUTATION")).toBe(false);
  });

  it("allows only encrypted sync in BALANCED mode for the Supabase account backend", () => {
    vi.stubEnv("NEXT_PUBLIC_LOCAL_ONLY", "0");
    vi.stubEnv("NEXT_PUBLIC_API_URL", "");
    vi.stubEnv("NEXT_PUBLIC_ACCOUNT_BACKEND", "supabase");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://project.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test");
    expect(isLocalOnlyBuild()).toBe(false);
    expect(isActionPermitted("BALANCED", "CLOUD_SYNC")).toBe(true);
    expect(isActionPermitted("BALANCED", "EXTERNAL_REPUTATION")).toBe(false);
    expect(isActionPermitted("CLOUD_ASSISTED", "CLOUD_AI")).toBe(false);
  });
});
