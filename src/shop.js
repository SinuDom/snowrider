// The shop: gifts picked up on the hill buy other sleds.
const $ = (id) => document.getElementById(id), PRICE = { plank: 0, xmas: 100, brick: 200 };
export function shop({ save, keep, wear }) {
  let open = false; save.spent ??= 0; save.owns ??= ["plank"]; save.skin ??= "plank"; if (save.owns.includes("dancer")) { save.owns = save.owns.filter((k) => k !== "dancer"); save.spent = Math.max(0, save.spent - 100); if (save.skin === "dancer") save.skin = "plank"; keep(); } // that sled is gone: gifts back
  if (!save.owns.includes(save.skin)) save.skin = "plank"; const purse = () => save.gifts - save.spent;
  function fill() { $("purse").textContent = purse(); for (const [k, price] of Object.entries(PRICE)) { const b = $("buy-" + k), own = save.owns.includes(k), on = save.skin === k, short = price - purse(); b.textContent = on ? "Riding it" : own ? "Ride this" : short > 0 ? `${short} more to go` : `Buy for ${price}`; b.disabled = on || (!own && short > 0); b.closest(".card").classList.toggle("on", on); } }
  function pick(k) { if (!save.owns.includes(k)) { if (purse() < PRICE[k]) return; save.spent += PRICE[k]; save.owns.push(k); } save.skin = k; keep(); wear(k); fill(); $("shopshut").focus(); }
  function show(v) { open = v; document.body.toggleAttribute("data-shop", v); $("shop").inert = !v; if (v) { fill(); $("shopshut").focus(); } else document.activeElement?.blur(); }
  for (const k of Object.keys(PRICE)) $("buy-" + k).onclick = () => pick(k); $("shopopen").onclick = () => show(true); $("shopshut").onclick = () => show(false); show(false); wear(save.skin); return { show, get open() { return open; } };
}
