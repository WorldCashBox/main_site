import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const cookie = "worldcashbox_chat";

function sign(id: string) {
  return createHmac("sha256", process.env.WORLDCASHBOX_LEADS_TOKEN || "").update("chat:" + id).digest("hex");
}

export function conversation(start = false): string | undefined {
  if (!configured()) return;
  const jar = cookies();
  const [id, mac] = (jar.get(cookie)?.value || "").split(".");
  if (/^[a-f0-9-]{36}$/.test(id) && /^[a-f0-9]{64}$/.test(mac || "") &&
      timingSafeEqual(Buffer.from(mac), Buffer.from(sign(id)))) return id;
  if (!start) return;
  const fresh = randomUUID();
  jar.set(cookie, fresh + "." + sign(fresh), {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax",
    path: "/api", maxAge: 1800,
  });
  return fresh;
}

function configured() {
  return Boolean(process.env.SITES_API_ORIGIN && (process.env.WORLDCASHBOX_LEADS_TOKEN || "").length >= 32);
}

export async function record(kind: "leads" | "turns", payload: object): Promise<boolean> {
  if (!configured()) return false;
  const body = JSON.stringify({ ...payload, external_id: randomUUID() });
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const url = new URL("/api/v1/internal/worldcashbox/" + kind, process.env.SITES_API_ORIGIN);
      if (url.protocol !== "https:" && !(url.protocol === "http:" && url.hostname === "127.0.0.1")) break;
      const response = await fetch(url, {
        method: "POST", cache: "no-store", redirect: "error", signal: AbortSignal.timeout(1500),
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + process.env.WORLDCASHBOX_LEADS_TOKEN },
        body,
      });
      if (response.ok && typeof (await response.json()).created === "boolean") return true;
      if (response.status < 500) break;
    } catch { /* Retry with the same event id. */ }
  }
  console.warn("[worldcashbox] Sites delivery failed:", kind);
  return false;
}

export async function chatbotProfile(): Promise<{ name: string; welcome: string; history_enabled: boolean } | null> {
  if (!configured()) return null;
  try {
    const url = new URL("/api/v1/internal/worldcashbox/chatbot", process.env.SITES_API_ORIGIN);
    if (url.protocol !== "https:" && !(url.protocol === "http:" && url.hostname === "127.0.0.1")) return null;
    const response = await fetch(url, {
      cache: "no-store", redirect: "error", signal: AbortSignal.timeout(1200),
      headers: { Authorization: "Bearer " + process.env.WORLDCASHBOX_LEADS_TOKEN },
    });
    if (!response.ok) return null;
    const { name, welcome, history_enabled, version } = await response.json();
    if (version > 0 && typeof name === "string" && name && typeof welcome === "string" && welcome) return { name, welcome, history_enabled: history_enabled === true };
  } catch { /* Keep the bundled FAQ available during Sites outages. */ }
  return null;
}
