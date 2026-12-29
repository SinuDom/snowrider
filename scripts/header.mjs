// Stages the wide header from the real game: the Christmas sled in the air in front of a bridge, with the rest of the hill around it. Usage: node scripts/header.mjs <file.png> <animal> <hour> <options as JSON>
import { close, errors, open } from "./lib.mjs";
const [, , file = ".shots/header.png", animal = "fox", hour = "0.476", more = "{}"] = process.argv, p = await open({ viewport: { width: 1600, height: 600 }, deviceScaleFactor: 2 }); // drawn twice as big and made smaller afterwards
console.log(await p.evaluate(([animal, hour, o]) => {
  const g = game, O = { off: 34, up: 3.5, cam: [0.45, 0.75, 5.3, 0.02, 0.35, -2], fov: 42, turn: [0.3, -0.42, -0.14], size: 1.8, at: 0, face: 0.32, light: [2.5, 0, -4], things: [["double", -9.5, 17], ["manC", 4.8, 9, 1.3, -0.3], ["manA", -8.4, 8, 1.15, 0.6], ["fire", 8.6, 11, 1.25], ["cabin", 15.5, 17, 1, -0.5], ["pineA", -17, 15, 1.15], ["pineB", 21, 14, 0.95], ["shardA", -13.2, 9.5, 1.1], ["stumpA", 2.4, 15, 1.1]], gifts: [[-3.6, 11], [0.9, 8, 1.4, 0.9]], ...o };
  g.clock.hold = hour; g.save.skin = "xmas"; g.sled.wear("xmas"); g.play(); let r, B, s = 0;
  for (let seed = O.seed || 1; seed < 60 && !B; seed++) { g.begin(seed); r = g.run; for (s = 100; s < 1300 && !B; s += 60) { r.update(s, 0); B = r.solid.find((q) => q.kind === "bridge"); } if (B) O.seed = seed; }
  g.slide = 1; const P = g.P; s = B.s - O.off; P.s = s; P.x = 0; r.update(s, 0);
  for (const l of Object.values(g.props.pools)) l.list = l.list.filter((i) => i.s > B.s - 9 || Math.abs(i.x) > 26); // clear the hill as far as the bridge, then set it up again by hand
  r.solid = []; r.gifts = []; r.fires = []; r.balls = [];
  for (const [k, x, d, z = 1, ry = 0] of O.things) k === "double" ? r.double(x, s + d) : (r.put(k, x, s + d, { k: z, ry }), k === "fire" && g.props.add("flames", x, g.snow(x, s + d), s + d, { k: z }));
  for (const [x, d, k = 1.6, ry = 0.5] of O.gifts) g.props.add("gift", x, g.snow(x, s + d) + 0.1, s + d, { ry, k });
  P.s = s; r.fires = [{ x: O.light[0], y: g.snow(0, s) + O.up + O.light[1], s: s + O.light[2] }, ...O.things.filter((t) => t[0] === "fire").map(([, x, d]) => ({ x, y: g.snow(x, s + d) + 0.6, s: s + d }))]; g.sled.pet(animal); g.step(1 / 600);
  const m = g.sled.root, y = g.snow(0, s) + O.up, T = g.sled.tip; m.position.set(0, y, -s); m.rotation.set(...O.turn); g.fx.clear(); T.rotation.set(0, 0, 0); T.position.set(0, 0, 0); T.visible = true;
  const b = g.sled.parts.at(-1); b.scale.setScalar(O.size); b.position.set(O.at, 0.275, -0.42); b.rotation.set(0, O.face, 0); m.updateMatrixWorld(true); // the passenger is bigger than in the game, and turned to the camera
  const j = (a) => (Math.random() * 2 - 1) * a, v = m.position.clone(); for (let i = 0; i < 420; i++) { const t = Math.random(); v.set((i % 2 ? 0.7 : -0.7) * (1 + t * 0.5) + j(0.25), -0.05 - t * 0.5 + Math.random() ** 2 * 0.7 * t, 0.2 + t * 2.1); m.localToWorld(v); g.fx[i % 4 ? "shard" : "chunk"](v.x, v.y, v.z, 0, 0, 0, 0.02 + Math.random() ** 2 * 0.085, 1, 0); }
  const c = g.cam, C = O.cam; c.position.set(C[0], y + C[1], -s + C[2]); c.fov = O.fov; c.aspect = innerWidth / innerHeight; c.updateProjectionMatrix(); c.lookAt(C[3], y + C[4], -s + C[5]); c.updateMatrixWorld(); g.fx.update(0.001, c.position, 7); g.props.draw(); document.body.className = "shot"; document.querySelector("nav").style.display = "none"; g.draw();
  return `seed ${O.seed}, bridge at ${B.s.toFixed(0)}, tunnels at ${B.gates.map((q) => q.x.toFixed(1))}`;
}, [animal, +hour, JSON.parse(more)]));
await p.waitForTimeout(400); await p.screenshot({ path: file }); console.log([...new Set(errors)].join("\n")); await close();
