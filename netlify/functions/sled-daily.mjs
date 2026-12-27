import { getStore } from "../lib/blobs.mjs"; // @netlify/blobs, bundled by scripts/site.py
import { daily } from "../lib/daily.mjs";
const say = (status, body) => new Response(body ? JSON.stringify(body) : null, { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
export default async (req) => {
  const from = req.headers.get("origin"); try { if (from && new URL(from).host !== new URL(req.url).host) return say(403); } catch { return say(403); }
  const raw = await req.text(); if (raw.length > 2000) return say(413); let b; try { b = JSON.parse(raw); } catch { return say(400); }
  return say(...(await daily(getStore({ name: "sled-daily", consistency: "strong" }))(b)));
};
export const config = { path: "/sled-hill/daily", method: "POST", rateLimit: { windowLimit: 60, windowSize: 60, aggregateBy: ["ip", "domain"] } };
