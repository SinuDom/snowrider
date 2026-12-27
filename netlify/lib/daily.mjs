// The daily hill's list of best scores. Each score is a file whose name holds everything (day, score, player, name), so the whole list is read in one go. The player's id is a secret between their browser and this helper and is never sent to anyone else.
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
const DAY = 86400000, TOP = 10, FULL = 2000, KEEP = 3, FASTEST = 50, uuid = (v) => typeof v === "string" && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(v), pad = (n, l) => String(n).padStart(l, "0");
// Names are seen by everyone, children too.
const RUDE = ["fuck", "fuk", "shit", "bitch", "cunt", "nigg", "nazi", "hitler", "porn", "penis", "vagina", "dick", "cock", "pussy", "whore", "slut", "rape", "fagg", "retard", "sex", "fick", "fotze", "hure", "arschl", "wichs", "schlampe", "missgeburt", "schwuchtel", "kurva", "geci", "fasz", "picsa", "buzi", "kill yourself", "kys", "heil"];
export const named = (v) => { if (typeof v !== "string" || v.length > 80) return null; const n = v.normalize("NFKC").replace(/[^\p{L}\p{N} -]/gu, "").replace(/\s+/g, " ").trim(); if (n.length < 2 || [...n].length > 16) return null; const flat = n.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/0/g, "o").replace(/[1!]/g, "i").replace(/3/g, "e").replace(/4/g, "a").replace(/5/g, "s").replace(/7/g, "t").replace(/[ -]/g, ""); return RUDE.some((w) => flat.includes(w.replace(/ /g, ""))) ? null : n; };
export const daily = (store, now = Date.now) => {
  const dayOf = (t) => new Date(t).toISOString().slice(0, 10), key = async () => { let k = await store.get("secret", { type: "json" }); if (!k) { await store.setJSON("secret", { k: randomBytes(32).toString("hex") }, { onlyIfNew: true }); k = await store.get("secret", { type: "json" }); } return k.k; }, sign = async (day, t, id) => createHmac("sha256", await key()).update(`${day}.${t}.${id}`).digest("hex");
  const file = (day, e) => `d/${day}/${pad(e.stars, 5)}-${pad(e.m, 7)}-${e.time}/${e.id}/${Buffer.from(e.name).toString("base64url")}`;
  const parse = (k) => { const [, , score, id, name] = k.split("/"), [stars, m, time] = (score || "").split("-").map(Number); return name ? { k, stars, m, time, id, name: Buffer.from(name, "base64url").toString() } : null; };
  const order = (l) => { const seen = new Set(); return l.sort((a, b) => b.stars - a.stars || b.m - a.m || a.time - b.time).filter((e) => !seen.has(e.id) && seen.add(e.id)); }, read = async (day) => (await store.list({ prefix: `d/${day}/` })).blobs.map((b) => parse(b.key)).filter(Boolean);
  const board = async (day, l, id) => { const t = now(), i = l.findIndex((e) => e.id === id), was = order(await read(dayOf(Date.parse(day) - DAY)))[0]; return { day, now: t, n: l.length, top: l.slice(0, TOP).map((e) => ({ name: e.name, stars: e.stars, ...(e.id === id ? { me: true } : {}) })), ...(i < 0 ? {} : { me: { place: i + 1, stars: l[i].stars, name: l[i].name } }), ...(was ? { last: { name: was.name, stars: was.stars } } : {}) }; };
  // Old days are thrown away when a new one gets its first score.
  const sweep = async () => { const from = dayOf(now() - KEEP * DAY), old = (await store.list({ prefix: "d/" })).blobs.filter((b) => b.key.split("/")[1] < from).slice(0, 400); await Promise.all(old.map((b) => store.delete(b.key))); };
  const does = {
    async list(b) { const day = dayOf(now()); return [200, await board(day, order(await read(day)), b.id)]; },
    // At the start of a run: a signed note of when it began, so a score can't be better than the time allows.
    async go(b) { const day = dayOf(now()), t = now(); return b.day === day ? [200, { ticket: `${day}.${t}.${await sign(day, t, b.id)}` }] : [409, { day, now: t }]; },
    async post(b) {
      const [day, t, mac] = String(b.ticket).split("."), age = now() - Number(t), good = await sign(day, t, b.id); if (!/^[0-9a-f]{64}$/.test(mac) || !timingSafeEqual(Buffer.from(mac), Buffer.from(good))) return [403]; const { stars, m } = b; if (!(age >= 0 && age < DAY / 4)) return [410];
      if (!Number.isInteger(stars) || !Number.isInteger(m) || stars < 0 || stars > 99999 || m < 0 || m > 9999999 || stars > Math.floor(m / 25) || m > (age / 1000) * FASTEST + 60) return [400]; const name = named(b.name) || "Sledder", all = await read(day), mine = order(all.filter((e) => e.id === b.id))[0]; if (!all.length) await sweep();
      const better = !mine || stars > mine.stars || (stars === mine.stars && m > mine.m), e = { ...(better ? { stars, m, time: now() } : mine), id: b.id, name }, rest = order(all.filter((q) => q.id !== b.id)), l = order([...rest, e]);
      if ((better || mine.name !== name) && (mine || rest.length < FULL || l.indexOf(e) < FULL)) { const k = file(day, e); await store.setJSON(k, 1); await Promise.all(all.filter((q) => q.id === b.id && q.k !== k).map((q) => store.delete(q.k))); if (rest.length >= FULL) await store.delete(rest.at(-1).k); } return [200, await board(day, l, b.id)];
    },
    async name(b) { const name = named(b.name); if (!name) return [422]; const day = dayOf(now()); for (const e of (await read(day)).filter((e) => e.id === b.id && e.name !== name)) { await store.setJSON(file(day, { ...e, name }), 1); await store.delete(e.k); } return [200, { name }]; },
    async leave(b) { const day = dayOf(now()); await Promise.all((await read(day)).filter((e) => e.id === b.id).map((e) => store.delete(e.k))); return [200, {}]; },
  };
  return async (b) => (b && Object.hasOwn(does, b.do) && uuid(b.id) ? does[b.do](b) : [400]);
};
