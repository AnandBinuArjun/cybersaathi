import {
  decryptJsonPayload, encryptJsonPayload, fromBase64Url, generateRecoveryKey, toBase64Url,
  type EncryptedEnvelopeV1
} from "./vaultCrypto";

const family = "cybersaathi:family:v1";
const day = 86400000;

async function transferKey(secret: string) {
  if (!/^[A-Za-z0-9_-]{43}$/.test(secret)) throw new Error("Invalid key");
  const raw = fromBase64Url(secret);
  try {
    if (raw.length !== 32 || toBase64Url(raw) !== secret) throw new Error("Invalid key");
    return await crypto.subtle.importKey("raw", raw as BufferSource, "AES-GCM", false, ["encrypt","decrypt"]);
  } finally { raw.fill(0); }
}

export async function sealTransfer(data: unknown, context: string) {
  const secret = generateRecoveryKey();
  const envelope = await encryptJsonPayload(await transferKey(secret), data, context);
  return {secret, envelope};
}

export async function openTransfer<T>(secret: string, envelope: EncryptedEnvelopeV1, context: string) {
  const expected = toBase64Url(new TextEncoder().encode(context));
  if (envelope.aad !== expected || envelope.iv.length !== 16 || envelope.ciphertext.length > 262144)
    throw new Error("Invalid transfer");
  return decryptJsonPayload<T>(await transferKey(secret), envelope);
}

export async function sealMessage(text: string, now = Date.now()) {
  if (!text.trim() || text.length > 3000) throw new Error("Invalid length");
  const {secret, envelope} = await sealTransfer({text, expires: now + day}, family);
  return {secret, packet: envelope.iv + "." + envelope.ciphertext};
}

export async function openMessage(packet: string, secret: string, now = Date.now()) {
  if (packet.length > 32000 || !/^[\w-]{16}\.[\w-]+$/.test(packet)) throw new Error("Invalid packet");
  const [iv,ciphertext] = packet.split(".");
  const message = await openTransfer<{text:string;expires:number}>(secret, {
    version: "v1", alg: "AES-256-GCM", aad: toBase64Url(new TextEncoder().encode(family)), iv, ciphertext
  }, family);
  if (typeof message.text !== "string" || !message.text.trim() || message.text.length > 3000 ||
      !Number.isSafeInteger(message.expires) || message.expires <= now || message.expires > now + day)
    throw new Error("Invalid or expired message");
  return message.text;
}
