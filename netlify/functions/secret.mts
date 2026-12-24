// The secret sled. The code lives only in SLED_SECRET_CODE on Netlify, and the pictures of the dancer are sent only to someone who has given it.
import { createHash, createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import type { Config, Context } from "@netlify/functions";
import { getStore } from "../lib/blobs.mjs"; // @netlify/blobs, bundled by scripts/site.py
import { data, sheet } from "../lib/dancer.mjs"; // made by scripts/site.py, never in the public folder or in git
const NAME = "sled_secret", hash = (v: string) => createHash("sha256").update(v).digest(), same = (a: string, b: string) => timingSafeEqual(hash(a), hash(b));
const no = (status: number) => new Response(null, { status, headers: { "cache-control": "no-store" } });
// Ten tries an hour for each visitor and forty for everyone together. Every try is written down before it is counted, so sending many at once doesn't help.
async function tooMany(ip: string) {
  const store = getStore({ name: "sled-guesses", consistency: "strong" }), hour = String(Math.floor(Date.now() / 3600000)), id = randomUUID(), count = async (at: string) => { await store.set(`${hour}/${at}/${id}`, "1"); return (await store.list({ prefix: `${hour}/${at}/` })).blobs.length; };
  if ((await count("by-" + createHmac("sha256", hour).update(ip).digest("hex").slice(0, 24))) > 10) return true; const all = await count("all"); if (all === 1) for (const b of (await store.list()).blobs) if (!b.key.startsWith(hour + "/")) await store.delete(b.key); return all > 40;
}
export default async (req: Request, context: Context) => {
  const code = Netlify.env.get("SLED_SECRET_CODE") ?? "", plain = (v: string) => v.trim().toLowerCase(); if (code.length < 8) return no(503);
  const pass = createHmac("sha256", code).update("sled-hill dancer").digest("hex");
  if (req.method === "POST") {
    const said = await req.json().then((b) => b?.code, () => null); if (typeof said !== "string" || said.length > 200) return no(400);
    if (await tooMany(context.ip)) return no(429);
    if (!same(plain(said), plain(code))) { await new Promise((ok) => setTimeout(ok, 700)); return no(403); }
    context.cookies.set({ name: NAME, value: pass, path: "/sled-hill/", maxAge: 31536000, httpOnly: true, secure: true, sameSite: "Strict" });
  } else if (!same(context.cookies.get(NAME) ?? "", pass)) return no(403);
  return new Response(Buffer.from(data, "base64"), { headers: { "content-type": "image/webp", "cache-control": "private, no-store", "x-content-type-options": "nosniff", "x-sheet": sheet } });
};
export const config: Config = { path: "/sled-hill/secret", method: ["GET", "POST"] };
