import { accountRequest, hostedAccounts } from "./supabase/account";
import { getSupabaseClient } from "./supabase/client";
import { assertActionPermitted, readProcessingMode } from "./privacy/privacyPolicy";
import { openTransfer, sealTransfer } from "./crypto/exchange";
import type { SavedVaultEntry } from "./vault/vaultService";

export async function request<T>(path: string, method = "GET", body?: unknown, auth = true): Promise<T> {
  if (process.env.NEXT_PUBLIC_LOCAL_ONLY === "1") throw new Error("Online service disabled");
  if (hostedAccounts) return accountRequest<T>(path, method, body);
  const apiBase = process.env.NEXT_PUBLIC_API_URL;
  if (!apiBase) throw new Error("Online service is not configured for this build");
  const url = new URL(apiBase + path, location.origin);
  if (url.protocol !== "https:" && !["localhost","127.0.0.1"].includes(url.hostname)) throw new Error("HTTPS required");
  const headers = new Headers();
  const accountControl = method === "POST" && (path === "/privacy/export" || path === "/privacy/delete");
  if (accountControl && !auth) throw new Error("Sign in required");
  if (auth) {
    if (!accountControl) assertActionPermitted(readProcessingMode(), "CLOUD_SYNC");
    const session = (await getSupabaseClient()?.auth.getSession())?.data.session;
    if (!session) throw new Error("Sign in required");
    headers.set("Authorization", "Bearer " + session.access_token);
    if (!accountControl) assertActionPermitted(readProcessingMode(), "CLOUD_SYNC");
  }
  if (body) headers.set("Content-Type","application/json");
  const res = await fetch(url, {method, headers, body: body ? JSON.stringify(body) : undefined,
    cache:"no-store", redirect:"error", credentials:"omit", referrerPolicy:"no-referrer"});
  if (!res.ok) throw new Error("Request failed");
  return res.json();
}

export type CloudItem = {
  id:string; client_object_id:string; encrypted_payload:string; iv_b64:string; aad_b64:string;
  encryption_format_version:string; deleted:boolean; created_at:string;
};

export async function upload(entry: SavedVaultEntry) {
  const id = crypto.randomUUID();
  const copy = {...entry, assessment:{...entry.assessment, access_token:"", official_resources:[]}};
  const {secret,envelope} = await sealTransfer(copy,"cybersaathi:sync:" + id);
  if (envelope.ciphertext.length > 262144) throw new Error("Oversized record");
  await request("/sync/push", "POST", [{client_object_id:id, encrypted_payload:envelope.ciphertext,
    iv_b64:envelope.iv, aad_b64:envelope.aad, encryption_format_version:"transfer-v1"}]);
  return {id, secret};
}

export async function listTransfers() {
  const all: CloudItem[] = [];
  let cursor = 0;
  for (;;) {
    const page = await request<{objects:CloudItem[]; next_cursor:number|null}>("/sync/pull?limit=100&cursor="+cursor);
    all.push(...page.objects.filter(x => !x.deleted && x.encryption_format_version === "transfer-v1"));
    if (page.next_cursor === null) return all.reverse();
    if (!Number.isInteger(page.next_cursor) || page.next_cursor <= cursor || page.next_cursor > 10000)
      throw new Error("Invalid cursor");
    cursor = page.next_cursor;
  }
}

export async function preview(item: CloudItem, key: string) {
  const entry = await openTransfer<SavedVaultEntry>(key,{
    version:"v1",alg:"AES-256-GCM",iv:item.iv_b64,aad:item.aad_b64,ciphertext:item.encrypted_payload
  },"cybersaathi:sync:"+item.client_object_id);
  if (typeof entry.notes !== "string" || typeof entry.assessment?.summary !== "string" ||
      typeof entry.resolved !== "boolean" || !Array.isArray(entry.assessment.indicators)) throw new Error("Invalid entry");
  entry.assessment.access_token = "";
  entry.assessment.official_resources = [];
  return entry;
}
