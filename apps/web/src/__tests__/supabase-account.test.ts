import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { accountRequest } from "@/lib/supabase/account";
import { isActionPermitted, writeProcessingMode } from "@/lib/privacy/privacyPolicy";

const { rpc, session } = vi.hoisted(() => ({rpc: vi.fn(), session: vi.fn()}));
vi.mock("@/lib/supabase/client", () => ({
  getSupabaseClient: () => ({auth:{getSession: session},rpc}),
}));

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_ACCOUNT_BACKEND","supabase");
  vi.stubEnv("NEXT_PUBLIC_LOCAL_ONLY","0");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL","https://project.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY","sb_publishable_test");
  session.mockResolvedValue({data:{session:{}}});
  rpc.mockResolvedValue({data:{accepted:true},error:null});
});

afterEach(() => {
  localStorage.clear();
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

it("requires opt-in even for a signed-in user and keeps analysis local", async () => {
  await expect(accountRequest("/sync/push","POST",[{}])).rejects.toThrow();
  expect(rpc).not.toHaveBeenCalled();
  writeProcessingMode("BALANCED");
  expect(isActionPermitted("BALANCED","CLOUD_AI")).toBe(false);
  expect(isActionPermitted("BALANCED","EXTERNAL_REPUTATION")).toBe(false);
  await accountRequest("/sync/push","POST",[{encrypted_payload:"fixture"}]);
  expect(rpc).toHaveBeenCalledWith("cs_account",{action:"push",payload:{encrypted_payload:"fixture"}});
});

it("restricts account operations and denies a signed-out export", async () => {
  await expect(accountRequest("/unknown","POST",{})).rejects.toThrow();
  session.mockResolvedValueOnce({data:{session:null}});
  await expect(accountRequest("/privacy/export","POST",undefined)).rejects.toThrow();
  expect(rpc).not.toHaveBeenCalled();
  await accountRequest("/privacy/export","POST",undefined);
  expect(rpc).toHaveBeenCalledWith("cs_account",{action:"export",payload:{}});
});
