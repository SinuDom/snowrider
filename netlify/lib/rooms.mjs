// Swaps the two short messages two browsers need to find each other. Nothing about the ride itself comes through here, and everything is thrown away after use.
import { randomInt, randomUUID } from "node:crypto";
const ABC = "ABCDEFGHJKMNPQRSTUVWXYZ", QUARTER = 900000, FULL = 400, STALE = 70000, text = (v) => typeof v === "string" && v.length < 12000 && v.startsWith("v=0"), uuid = (v) => typeof v === "string" && /^[0-9a-f-]{36}$/.test(v);
// Rooms are filed under the quarter hour they were opened in, so old ones are easy to find and clear.
export const rooms = (store, now = Date.now) => {
  const slot = () => Math.floor(now() / QUARTER), wipe = async (at) => { for (const b of (await store.list({ prefix: at })).blobs) await store.delete(b.key); };
  const find = async (code) => { if (typeof code !== "string" || !/^[A-Z]{5}$/.test(code)) return null; for (const q of [slot(), slot() - 1]) { const at = `${q}/${code}/`, room = await store.get(at + "room", { type: "json" }); if (room) return { at, room }; } return null; };
  const mine = async (b) => { const r = await find(b.code); return r && uuid(b.key) && r.room.key === b.key ? r : null; };
  const does = {
    async open() {
      let n = 0; for (const b of (await store.list()).blobs) { if (Number(b.key.split("/")[0]) < slot() - 1) await store.delete(b.key); else if (b.key.endsWith("/room")) n++; } if (n >= FULL) return [503];
      for (let i = 0; i < 6; i++) { const code = Array.from({ length: 5 }, () => ABC[randomInt(ABC.length)]).join(""), key = randomUUID(); if (await find(code)) continue; if ((await store.setJSON(`${slot()}/${code}/room`, { key }, { onlyIfNew: true })).modified) return [200, { code, key }]; } return [503];
    },
    async knock(b) { const r = await find(b.code); if (!r) return [404]; if (!text(b.offer)) return [400]; const at = r.at + "knock", old = await store.get(at, { type: "json" }); if (old && now() - old.time > STALE) await store.delete(at); const id = randomUUID(); return (await store.setJSON(at, { id, offer: b.offer, time: now() }, { onlyIfNew: true })).modified ? [200, { id }] : [409]; },
    async wait(b) { const r = await mine(b); if (!r) return [404]; const k = await store.get(r.at + "knock", { type: "json" }); if (!k) return [200, {}]; await store.delete(r.at + "knock"); return [200, now() - k.time > STALE ? {} : { id: k.id, offer: k.offer }]; },
    async answer(b) { const r = await mine(b); if (!r) return [404]; if (!uuid(b.id) || !text(b.answer)) return [400]; await store.setJSON(r.at + b.id, { answer: b.answer }); return [200, {}]; },
    async fetch(b) { const r = await find(b.code); if (!r) return [404]; if (!uuid(b.id)) return [400]; const a = await store.get(r.at + b.id, { type: "json" }); if (a) await store.delete(r.at + b.id); return [200, a ? { answer: a.answer } : {}]; },
    async shut(b) { const r = await mine(b); if (r) await wipe(r.at); return [200, {}]; },
  };
  return async (b) => (b && Object.hasOwn(does, b.do) ? does[b.do](b) : [400]);
};
