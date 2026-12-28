// Everything the model room shows, and its code. A code never changes and is never used twice: a new model gets the next free number of its group, and the number of one that is gone stays empty.
// at: [x, s] in the room, in metres; r: how much room it takes up; kind: a shape from models.js.
import { PETS } from "./pets.js";
export const GROUPS = { T: "Trees", R: "Rocks", I: "Ice and snow", B: "Buildings and wood", F: "Fences and signs", G: "Presents", C: "Race", S: "Sleds", A: "Animals", E: "Effects" };
export const HALF = 100, FROM = -40, TO = 690, WAY = 12; // half the width of the room, where it begins and ends, and half the width of the way down the middle
export const PIT = [30, 90, 225, 270], POND = [-60, 248, 27, 22]; // x from, x to, s from, s to; and x, s, half width, half length
const PET = { penguin: "Penguin", bunny: "Bunny", fox: "Fox", bear: "Polar bear", deer: "Reindeer", kitten: "Kitten" }, big = (k) => PET[k] || k[0].toUpperCase() + k.slice(1);
// A row across the room: things go right and left in turn, from the middle outwards, with a lot of space between them.
const row = (s, list, gap = 15) => { const out = [WAY + 4, WAY + 4]; return list.map(([code, name, r, o], i) => { const k = i % 2, x = out[k] + r; out[k] = x + r + gap; return { code, name, r, at: [k ? -x : x, s], ...o }; }); }, p = (kind, more) => ({ kind, ...more });
export const LIST = [
  { code: "C705", name: "Start line", r: 4, at: [0, 0], make: "start" },
  ...row(45, [["T101", "Pine tree", 2.2, p("pineA")], ["T102", "Pine tree, small", 2, p("pineB")], ["T103", "Pine tree, tall", 2.5, p("pineC")], ["T104", "Dead tree 1", 2, p("bareA")], ["T105", "Dead tree 2", 2, p("bareB")], ["T106", "Stump 1", 1, p("stumpA")], ["T107", "Stump 2", 1, p("stumpB")], ["T108", "Fallen log", 2.4, p("fallen")]]),
  ...row(88, [["I301", "Snowman 1", 1.1, p("manA")], ["I302", "Snowman 2", 1.1, p("manB")], ["I303", "Snowman with a scarf", 1.1, p("manC")], ["I304", "Ice spikes, big", 1.2, p("shardA")], ["I305", "Ice spikes, small", 1.1, p("shardB")], ["I306", "Rolling snowball", 6, { make: "roll" }]]),
  { code: "R209", name: "Bridge with tunnels", r: 9, at: [0, 132], make: "bridge" },
  ...row(182, [["R201", "Small rock", 1, p("rockA")], ["R202", "Flat rock", 1.6, p("rockB")], ["R203", "Long rock, low", 3.4, p("ledgeA", { deep: 8 })], ["R204", "Long rock, middle", 3.4, p("ledgeB", { deep: 8 })], ["R205", "Long rock, high", 3.4, p("ledgeC", { deep: 8 })], ["R206", "Double rock", 3, p("double", { deep: 5 })], ["R207", "Rock pillar 1", 2.2, p("pillar")], ["R208", "Rock pillar 2", 2.2, p("pillarB")]], 13),
  { code: "I307", name: "Frozen lake", r: 24, at: [POND[0], POND[1]], make: "pond", deep: POND[3] }, { code: "R212", name: "Islands over the gap", r: 27, at: [(PIT[0] + PIT[1]) / 2, (PIT[2] + PIT[3]) / 2], make: "pit", deep: 22.5 },
  ...row(315, [["B401", "Cabin", 4, p("cabin", { deep: 4 })], ["B402", "Cabin you can jump on", 4, p("hut", { deep: 4 })], ["B403", "Campfire", 1.5, p("fire")], ["B404", "Barrel", 0.6, p("barrel")], ["B405", "Wooden frame", 2, p("frame")]]),
  ...row(355, [["F501", "Fence", 1.6, p("fence")], ["F502", "Fence, broken post", 0.5, p("post")], ["F503", "Fence, broken board", 1, p("board")], ["F504", "Warning sign", 1, p("warning")], ["F505", "Arrow sign, left", 1.1, p("arrowL")], ["F506", "Arrow sign, right", 1.1, p("arrowR")], ["F507", "Best score sign", 2.3, { make: "score" }], ["G601", "Present, red", 0.8, p("gift")], ["G602", "Present, blue (a friend took it)", 0.8, p("giftB")]], 12),
  { code: "C704", name: "Finish arch", r: 6, at: [0, 400], make: "finish" },
  ...row(436, [["C701", "Speed strip", 3.6, { make: "pad", deep: 5.5 }], ["R210", "Rock wall across the cliff", 16, { make: "wall", deep: 3 }], ["C702", "Big arrow in a bend", 3, { make: "bend" }], ["C703", "Red flags at a crack", 13, { make: "flags" }]]),
  ...row(478, [["S801", "Plank", 1.6, { sled: "plank" }], ["S802", "Gingerbread", 1.6, { sled: "ginger" }], ["S803", "Donut", 1.6, { sled: "donut" }], ["S804", "Froggy", 1.6, { sled: "frog" }], ["S805", "Brick", 1.6, { sled: "brick" }], ["S806", "Christmas", 1.6, { sled: "xmas" }], ["S807", "Ghost", 1.6, { sled: "plank", ghost: true }]]),
  ...[0, 1].flatMap((n) => row(515 + n * 28, Object.keys(PETS).map((k, i) => [`A${901 + i}`, `${big(k)} (3 times as big as on the sled)`, 0.8, { pet: k }]).slice(n * 11, n * 11 + 11), 12)),
  ...row(575, [["E001", "Snow off the sled", 0.6, { puff: "shard" }], ["E002", "Confetti", 0.6, { puff: "party" }], ["E003", "Blue burst (a friend's present)", 0.6, { puff: "blue" }], ["E004", "Falling snow (all around you)", 0.6, {}]]),
  ...row(618, [["I308", "Crystals, blue", 1.2, p("crystalA")], ["I309", "Crystals, purple", 1.2, p("crystalB")], ["I310", "Ice column of the cave", 2.6, p("column")], ["I311", "Icicles of the cave roof", 1, p("icicle", { up: 3.6 })], ["F508", "Street lamp", 0.6, p("lamp")], ["T109", "Big Christmas tree", 3.4, p("xtree")]]),
  ...row(658, [["B406", "Market stall, red", 2.4, p("stallA")], ["B407", "Market stall, green", 2.4, p("stallB")], ["B408", "Market stall, blue", 2.4, p("stallC")], ["B409", "Christmas pyramid", 2.6, p("pyramid", { fan: 6.4 })], ["B410", "Wheel of the pyramid", 1.8, p("fan", { up: 0.6 })], ["B411", "Gate of the market", 8.4, p("gate")]]),
  { code: "R211", name: "Cliff", r: 4, at: [HALF + 3, 90], make: "cliff" },
];
// Lines of fences across the way down the middle, to crash through.
export const GATES = [24, 66, 110, 205, 290, 335, 376, 457, 497];
