// The daily hill: one hill a day, the same for everyone, and a list of the best. The day changes at midnight UTC.
const $ = (id) => document.getElementById(id), DAY = 86400000, nap = (ms) => new Promise((ok) => setTimeout(ok, ms)), any = (l) => l[Math.floor(Math.random() * l.length)];
const invent = () => `${any(["Frosty", "Snowy", "Speedy", "Sleepy", "Fluffy", "Jolly", "Chilly", "Brave", "Lucky", "Tiny"])} ${any(["Fox", "Owl", "Bear", "Yeti", "Moose", "Otter", "Lynx", "Seal", "Hare", "Wolf"])} ${10 + Math.floor(Math.random() * 90)}`;
const uuid = () => { const b = crypto.getRandomValues(new Uint8Array(16)); b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128; const h = [...b].map((v) => v.toString(16).padStart(2, "0")).join(""); return [h.slice(0, 8), h.slice(8, 12), h.slice(12, 16), h.slice(16, 20), h.slice(20)].join("-"); };
export const nth = (n) => n + (n % 100 > 10 && n % 100 < 14 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th"), seedOf = (day) => { let h = 2166136261; for (const c of "sled " + day) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) % 1e9; };
export function dailyHill({ save, keep, play }) {
  let open = false, on = null, skew = 0, ticket = null, turn = 0; const now = () => Date.now() + skew, today = () => new Date(now()).toISOString().slice(0, 10), rank = $("rank"), best = () => (save.day?.day === (on || today()) ? save.day.best : 0);
  const ask = async (body) => { const stop = new AbortController(), t = setTimeout(() => stop.abort(), 9000); try { const r = await fetch("daily", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: (save.id ??= uuid()), ...body }), signal: stop.signal }), m = await r.json().catch(() => ({})); if (m.now) skew = Math.abs(m.now - Date.now()) > 5000 ? m.now - Date.now() : 0; if (!r.ok) throw Object.assign(new Error("status " + r.status), { status: r.status }); return m; } finally { clearTimeout(t); } };
  const row = (place, e) => { const li = document.createElement("li"); if (e.me) li.className = "me"; for (const v of [place + ".", e.name, e.stars]) { const s = document.createElement("span"); s.textContent = v; li.append(s); } return li; };
  function fill(m) {
    const l = $("dayl"); l.replaceChildren(...m.top.map((e, i) => row(i + 1, e))); if (m.me && m.me.place > m.top.length) l.append(row(m.me.place, { ...m.me, me: true })); $("daysay").textContent = m.top.length ? "" : "Nobody has been down today. Be the first!"; $("daylast").textContent = m.last ? `Best yesterday: ${m.last.name}, ${m.last.stars}` : "";
  }
  function when() { const min = Math.max(1, Math.ceil((DAY - (now() % DAY)) / 60000)), h = Math.floor(min / 60); $("daywhen").textContent = `${new Date(now()).toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "UTC" })}. New hill in ${h ? h + " h " : ""}${min % 60} min.`; }
  async function load() { const my = ++turn; when(); if (!$("dayl").children.length) $("daysay").textContent = "Getting the list…"; try { const m = await ask({ do: "list" }); if (my === turn && open) { when(); fill(m); } } catch { if (my === turn) $("daysay").textContent = "The list can't be reached right now. You can still slide."; } }
  function show(v) { open = v; document.body.toggleAttribute("data-daily", v); $("daily").inert = !v; if (v) { if (!save.name) save.name = made = invent(); $("dayname").value = save.name; $("dayoops").textContent = ""; keep(); load(); $("daygo").focus(); } else { turn++; document.activeElement?.blur(); } }
  let busy = false, made = ""; async function start() {
    if (busy) return; const name = $("dayname").value.trim(), no = (t = "Please pick another name, 2 to 16 letters or numbers.") => { $("dayoops").textContent = t; $("dayname").focus(); }; if (name.length < 2) return no(); busy = true;
    if (name !== save.held) for (let i = 0, n = name; i < 6; i++) try { save.name = save.held = (await ask({ do: "name", name: n, old: save.held })).name; keep(); break; } catch (e) { if (e.status === 422) { busy = false; return no(); } if (e.status === 409) { if (name === made) { n = invent(); continue; } busy = false; return no("Someone already has that name. Pick another one."); } save.name = name; break; } /* no connection: slide anyway */
    busy = false; if (!open) return; show(false); on = today(); play();
  }
  // A run on today's hill begins.
  function seed() { on = today(); rank.textContent = ""; const day = on; ticket = ask({ do: "go", day }).catch(() => null); return seedOf(day); }
  // It is over: put it on the list. Only your best run of the day counts there.
  async function done(stars, m) {
    const day = on, had = best(), t = ticket; ticket = null; if (stars > had || save.day?.day !== day) { save.day = { day, best: stars }; keep(); } const my = ++turn, put = (s) => my === turn && on && (rank.textContent = s); put("Daily hill"); const pass = (await t)?.ticket;
    if (pass) for (let i = 0; i < 4; i++) { try { const l = await ask({ do: "post", ticket: pass, stars, m: Math.floor(m), name: save.name }); if (l.me && l.me.name !== save.name) { save.name = save.held = l.me.name; keep(); } return put(l.me ? `Daily hill: you're ${nth(l.me.place)} of ${l.n}${l.me.place === 1 && l.n > 1 ? "!" : ""}` : "Daily hill"); } catch (e) { if (e.status && e.status < 500 && e.status !== 429) break; await nap(1500 * (i + 1)); } }
    put("Daily hill: the list can't be reached");
  }
  $("dailyopen").onclick = () => show(true); $("dayshut").onclick = () => show(false); $("dayform").onsubmit = (e) => { e.preventDefault(); start(); }; show(false);
  return { show, seed, done, get best() { return best(); }, get open() { return open; }, get on() { return on; }, off() { on = null; ticket = null; rank.textContent = ""; } };
}
