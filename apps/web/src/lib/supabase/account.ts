import { getSupabaseClient } from "./client";
import { assertActionPermitted, readProcessingMode } from "../privacy/privacyPolicy";

export const hostedAccounts = process.env.NEXT_PUBLIC_ACCOUNT_BACKEND === "supabase"
  && process.env.NEXT_PUBLIC_LOCAL_ONLY !== "1";

function operation(path: string, method: string, body: unknown): [string, unknown] {
  if (path === "/sync/push" && method === "POST" && Array.isArray(body) && body.length === 1)
    return ["push", body[0]];
  if (path === "/sync/pull?limit=100&cursor=0" && method === "GET") return ["pull", {}];
  const remove = /^\/vault\/objects\/([a-f0-9-]{36})$/.exec(path);
  if (remove && method === "DELETE") return ["remove", { id: remove[1] }];
  if (path === "/community" && method === "POST") return ["report", body];
  if (path === "/community" && method === "GET") return ["counts", {}];
  if (path === "/privacy/export" && method === "POST") return ["export", {}];
  if (path === "/privacy/delete" && method === "POST") return ["erase", body];
  throw new Error("Unsupported account action");
}

export async function accountRequest<T>(path: string, method: string, body: unknown): Promise<T> {
  const [action, payload] = operation(path, method, body);
  const checkMode = () => {
    if (action !== "export" && action !== "erase")
      assertActionPermitted(readProcessingMode(), "CLOUD_SYNC");
  };
  checkMode();
  const client = getSupabaseClient();
  if (!client || !(await client.auth.getSession()).data.session) throw new Error("Sign in required");
  checkMode();
  const { data, error } = await client.rpc("cs_account", { action, payload });
  if (error || !data || (action === "remove" && !data.deleted)) throw new Error("Account request failed");
  return data as T;
}
