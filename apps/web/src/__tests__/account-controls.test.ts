import { afterEach, expect, it, vi } from "vitest";
import { request } from "@/lib/exchangeApi";

vi.mock("@/lib/supabase/client", () => ({
  getSupabaseClient: () => ({ auth: { getSession: async () => ({
    data: { session: { access_token: "fictional-test-session" } },
  }) } }),
}));

afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

it("allows deliberate authenticated data controls with sync off", async () => {
  vi.stubEnv("NEXT_PUBLIC_LOCAL_ONLY", "0");
  vi.stubEnv("NEXT_PUBLIC_API_URL", "https://example.invalid/api/v1");
  const send = vi.fn(async () => Response.json({}));
  vi.stubGlobal("fetch", send);
  await request("/privacy/export", "POST");
  await request("/privacy/delete", "POST", { confirmation: "DELETE_APP_DATA" });
  await expect(request("/sync/push", "POST")).rejects.toThrow();
  await expect(request("/privacy/export", "POST", undefined, false)).rejects.toThrow();
  expect(send).toHaveBeenCalledTimes(2);
});

it("keeps data controls offline on a local-only deployment", async () => {
  vi.stubEnv("NEXT_PUBLIC_LOCAL_ONLY", "1");
  const send = vi.fn();
  vi.stubGlobal("fetch", send);
  await expect(request("/privacy/export", "POST")).rejects.toThrow();
  expect(send).not.toHaveBeenCalled();
});
