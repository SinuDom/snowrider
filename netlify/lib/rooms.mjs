// Swaps the two short messages two browsers need to find each other. Nothing about the ride itself comes through here, and everything is thrown away after use.
import { randomInt, randomUUID } from "node:crypto";
const ABC = "ABCDEFGHJKMNPQRSTUVWXYZ", QUARTER = 900000, FULL = 400, STALE = 70000, text = (v) => typeof v === "string" && v.length < 12000 && v.startsWith("v=0"), uuid = (v) => typeof v === "string" && /^[0-9a-f-]{36}$/.test(v);
// Quick match: a room opened that way carries a mark that says someone is there now. Whoever presses the button next is sent to it, and the first knock takes the mark away.
const FRESH = 15000, five = (v) => typeof v === "string" && /^[A-Z]{5}$/.test(v), ver = (v) => Number.isInteger(v) && v > 0 && v < 100000;
// Rooms are filed under the quarter hour they were opened in, so old ones are easy to find and clear.
export const rooms = (store, now = Date.now) => {
  const slot = () => Math.floor(now() / QUARTER), wipe = async (at) => { for (const b of (await store.list({ prefix: at })).blobs) await store.delete(b.key); };
  const find = async (code) => { if (!five(code)) return null; for (const q of [slot(), slot() - 1]) { const at = `${q}/${code}/`, room = await store.get(at + "room", { type: "json" }); if (room) return { at, room }; } return null; };
  const mine = async (b) => { const r = await find(b.code); return r && uuid(b.key) && r.room.key === b.key ? r : null; };
  const other = async (v, no, ok = () => true) => { // someone else looking for a ride right now, with the same version of the game
    const skip = Array.isArray(no) ? no.slice(0, 30) : []; let n = 0; for (const q of [slot(), slot() - 1]) for (const b of (await store.list({ prefix: `${q}/` })).blobs) { const [, code, what] = b.key.split("/"); if (what !== "quick" || skip.includes(code) || !ok(code)) continue; if (n++ > 11) return null; const m = await store.get(b.key, { type: "json" }); if (m && m.v === v && now() - m.time < FRESH) return code; } return null;
  };
  const make = async (quick) => {
      let n = 0; for (const b of (await store.list()).blobs) { if (Number(b.key.split("/")[0]) < slot() - 1) await store.delete(b.key); else if (b.key.endsWith("/room")) n++; } if (n >= FULL) return [503];
      for (let i = 0; i < 6; i++) { const code = Array.from({ length: 5 }, () => ABC[randomInt(ABC.length)]).join(""), key = randomUUID(); if (await find(code)) continue; if ((await store.setJSON(`${slot()}/${code}/room`, quick ? { key, quick } : { key }, { onlyIfNew: true })).modified) { if (quick) await store.setJSON(`${slot()}/${code}/quick`, { v: quick, time: now() }); return [200, { code, key }]; }; } return [503];
  };
  const does = {
    async match(b) { if (!ver(b.v)) return [400]; const code = await other(b.v, b.no); return code ? [200, { join: code }] : make(b.v); },
    open: () => make(),
    async knock(b) { const r = await find(b.code); if (!r) return [404]; if (!text(b.offer)) return [400]; const at = r.at + "knock", old = await store.get(at, { type: "json" }); if (old && now() - old.time > STALE) await store.delete(at); const id = randomUUID(); if (!(await store.setJSON(at, { id, offer: b.offer, time: now() }, { onlyIfNew: true })).modified) return [409]; if (r.room.quick) await store.delete(r.at + "quick"); return [200, { id }]; },
    async wait(b) { const r = await mine(b); if (!r) return [404]; const k = await store.get(r.at + "knock", { type: "json" }); if (!k) { const v = r.room.quick; if (!v) return [200, {}]; const m = await store.get(r.at + "quick", { type: "json" }); if (m && now() - m.time < 4000) return [200, {}]; await store.setJSON(r.at + "quick", { v, time: now() }); const code = await other(v, b.no, (c) => c < b.code); return [200, code ? { join: code } : {}]; } /* two people waiting: the later letters go to the earlier ones */ await store.delete(r.at + "knock"); return [200, now() - k.time > STALE ? {} : { id: k.id, offer: k.offer }]; },
    async answer(b) { const r = await mine(b); if (!r) return [404]; if (!uuid(b.id) || !text(b.answer)) return [400]; await store.setJSON(r.at + b.id, { answer: b.answer }); return [200, {}]; },
    async fetch(b) { const r = await find(b.code); if (!r) return [404]; if (!uuid(b.id)) return [400]; const a = await store.get(r.at + b.id, { type: "json" }); if (a) await store.delete(r.at + b.id); return [200, a ? { answer: a.answer } : {}]; },
    async shut(b) { const r = await mine(b); if (r) await wipe(r.at); return [200, {}]; },
  };
  return async (b) => (b && Object.hasOwn(does, b.do) ? does[b.do](b) : [400]);
};
