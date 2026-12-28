// The small map in a race: the whole course with its bends, the start at the bottom, the finish, and where both of you are.
import { middle } from "./hill.js";
import { FINISH } from "./race.js";
const el = document.getElementById("course"), at = (s, x = 0) => { const [X, Z, a, k] = middle(Math.min(s, FINISH + 60)), e = k * x > 0.8 ? 0.8 / k : x; return `${(X + Math.cos(a) * e).toFixed(1)} ${(Z + Math.sin(a) * e).toFixed(1)}`; };
// The course as it is now, as a line in the given picture.
export function sketch(el) {
    const l = []; for (let s = 0; s <= FINISH; s += 10) l.push(at(s)); const n = l.map((p) => p.split(" ").map(Number)), xs = n.map((p) => p[0]), ys = n.map((p) => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0, m = Math.max(w, h) * 0.07, d = "M" + l.join("L"), f = `M${at(FINISH, -34)}L${at(FINISH, 34)}`;
    el.setAttribute("viewBox", `${x0 - m} ${y0 - m} ${w + 2 * m} ${h + 2 * m}`); el.innerHTML = `<path class="edge" d="${d}"/><path class="way" d="${d}"/><path class="edge end" d="${f}"/><path class="end" d="${f}"/>`;
}
export const course = {
  draw() {
    sketch(el); el.innerHTML += `<path class="dot pal"/><path class="dot pal in"/><path class="dot me"/><path class="dot me in"/>`; this.dots = [...el.querySelectorAll(".dot")]; this.was = "";
  },
  move(s, x, fs, fx) { if (!this.dots) return; const a = `M${at(s, x)}h.01`, b = fs === null ? "" : `M${at(fs, fx)}h.01`; if (a + b === this.was) return; this.was = a + b; this.dots.forEach((e, i) => e.setAttribute("d", i < 2 ? b : a)); },
};
