// The shop: gifts picked up on the hill buy other sleds.
const $ = (id) => document.getElementById(id); export const PRICE = { plank: 0, ginger: 120, donut: 140, frog: 160, brick: 200, xmas: 5000 }; const NAME = { plank: "Plank", ginger: "Gingerbread", donut: "Donut", frog: "Froggy", brick: "Brick", xmas: "Christmas" }, GONE = { dancer: 100, bee: 180, rainbow: 220, puppy: 250, hamster: 300 };
const WIPE = 1; // raise it to take every bought sled away again, once on each device; gifts stay as they are
export function shop({ save, keep, wear }) {
  for (const [k, name] of Object.entries(NAME)) $("sleds").insertAdjacentHTML("beforeend", `<div class="card"><img class="pic" data-src="${k}.webp" width="480" height="320" alt=""><h3>${name}</h3><button type="button" id="buy-${k}"></button></div>`);
  let open = false; save.spent ??= 0; save.owns ??= ["plank"]; save.skin ??= "plank"; for (const [k, paid] of Object.entries(GONE)) if (save.owns.includes(k)) { save.owns = save.owns.filter((o) => o !== k); save.spent = Math.max(0, save.spent - paid); if (save.skin === k) save.skin = "plank"; keep(); } // those sleds are gone: gifts back
  if (!(save.wiped >= WIPE)) { save.wiped = WIPE; save.owns = ["plank"]; save.skin = "plank"; keep(); } // everyone starts again with the plank sled, once
  if (!save.owns.includes(save.skin)) save.skin = "plank"; const purse = () => save.gifts - save.spent;
  function fill() { $("purse").textContent = purse(); for (const [k, price] of Object.entries(PRICE)) { const b = $("buy-" + k), own = save.owns.includes(k), on = save.skin === k, short = price - purse(); b.textContent = on ? "Riding it" : own ? "Ride this" : short > 0 ? `${short} more to go` : `Buy for ${price}`; b.disabled = on || (!own && short > 0); b.closest(".card").classList.toggle("on", on); } }
  function pick(k) { if (!save.owns.includes(k)) { if (purse() < PRICE[k]) return; save.spent += PRICE[k]; save.owns.push(k); } save.skin = k; keep(); wear(k); fill(); $("shopshut").focus(); }
  function show(v) { open = v; document.body.toggleAttribute("data-shop", v); $("shop").inert = !v; if (v) { for (const i of document.querySelectorAll("#sleds [data-src]")) { i.src = i.dataset.src; i.removeAttribute("data-src"); } fill(); $("shopshut").focus(); } else document.activeElement?.blur(); }
  for (const k of Object.keys(PRICE)) $("buy-" + k).onclick = () => pick(k); $("shopopen").onclick = () => show(true); $("shopshut").onclick = () => show(false); show(false); wear(save.skin); return { show, get open() { return open; } };
}
