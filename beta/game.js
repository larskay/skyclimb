"use strict";

// ---------- Tuning ----------
const T = 24; // world pixels per cell
const W = 24; // world width in cells
const H = 230; // world height in cells
// Every screen sees the same number of rows, so the climb is equally hard on every phone.
// The width varies with the screen; a narrow screen scrolls sideways.
const VIEW_H = 30;
const FOLLOW_TOP = 11; // the view scrolls up to keep this many rows above the player
const AUTO_RISE = 0; // rows per second the view rises on its own; 0 = only when you climb
const AUTO_RISE_DELAY = 10;

const GRAVITY = 32;
const MAX_FALL = 18;
const JUMP = 11.5;
const SPEED = 5.5;
const CLIMB = 4.5;
const REACH = 4.5; // placing ladders and pads
const MINE_REACH = 2.2; // mining: the cells right around you, two up and one down
const STEP = 0.45; // longest move per collision check, so fast moves can't pass through a cell

const ROCKET_FUEL = 3; // seconds of thrust in the rocket pack's one tank
const THRUST = 55;
const MAX_RISE = 9;
const HOOK_RANGE = 9;
const HOOK_SPEED = 16;
const BOUNCE = 34; // launch speed off a bounce pad: about 18 rows high
const GLIDE_FALL = 2.2;
const GLIDE_SPEED = 1.35; // sideways speed multiplier while gliding
const WIND_LIFT = 8;
const BALLOON_FUEL = 10; // seconds of burner: about 30 rows
const BALLOON_RISE = 3;
const BALLOON_SIDE = 3;
const HELI_FUEL = 40;
const HELI_UP = 6;
const HELI_DOWN = 4;
const HELI_SIDE = 6;
const HINT_SECONDS = 7;
const BUILD_EVERY = 0.2; // seconds between ladders while you hold on the screen
const SWIM_FACTOR = 0.35; // you paddle at this share of walking speed
const CURRENT = -2.2; // the lake's current pulls toward the start shore faster than you can paddle
const BOAT_SPEED = 4;
const WATER_TICK = 0.08; // seconds between water flow steps
const BREATH = 8; // seconds you last in the water before you drown; twice as fast with your head under
const LAKE = { x0: 6, x1: 13 }; // the lake on the ground, between the start and the materials
const SAFE_FALL = 10; // once the camera follows you down, a longer fall than this is fatal
const LAUNCH_TIME = 2.6; // seconds of lift-off before the win screen
const MAX_HEARTS = 3;
const HURT_GRACE = 1.2; // seconds you can't be hit again after a hit
const KNOCK_SPEED = 8; // sideways speed of a knockback
const KNOCK_TIME = 0.25;
const SWING_COOLDOWN = 0.55;
const SWOOP_RANGE = 3.2; // flying monsters dive at double speed from this close
const SWING_REACH = 2.2; // a sword only reaches a monster this close
const GLINT_EVERY = 9; // seconds between the faint glints of a buried ship part: rare, so it takes a patient eye
const GLINT_TIME = 0.25; // how long one glint lasts

// ---------- Cells ----------
const C = {
  AIR: 0, GRASS: 1, DIRT: 2, STONE: 3, WOOD: 4, LEAVES: 5, BUSH: 6, VINE: 7,
  IRON: 8, CRYSTAL: 9, LADDER: 10, FIXED_LADDER: 11, SHIP: 12, PAD: 13, WIND: 14,
  CRATE_SEAT: 15, CRATE_ROTOR: 16, CRATE_ENGINE: 17, CRATE_TANK: 18,
  BURIED_THRUSTER: 19, BURIED_FUELCELL: 20, BURIED_NAVCORE: 21, BURIED_HULL: 22, WATER: 23,
};

// hard = seconds to mine; drop = item; chance = drop probability
const CELL = {
  [C.GRASS]: { solid: true, hard: 0.45, drop: "dirt", color: "#7a5232" },
  [C.DIRT]: { solid: true, hard: 0.4, drop: "dirt", color: "#7a5232" },
  [C.STONE]: { solid: true, hard: 1.0, drop: "stone", color: "#6b7388" },
  [C.WOOD]: { solid: false, hard: 0.6, drop: "wood", color: "#8a5a2e" },
  [C.LEAVES]: { solid: false, hard: 0.15, drop: "fiber", chance: 0.5, color: "#3f8f3a" },
  [C.BUSH]: { solid: false, hard: 0.15, drop: "fiber", color: "#5fb04f" },
  [C.VINE]: { solid: false, hard: 0.15, drop: "fiber", color: "#4f9f45" },
  [C.IRON]: { solid: true, hard: 1.4, drop: "iron", color: "#6b7388" },
  [C.CRYSTAL]: { solid: true, hard: 1.6, drop: "crystal", color: "#6b7388" },
  [C.LADDER]: { solid: false, hard: 0.3, drop: "ladder", ladder: true, color: "#b07a3e" },
  [C.FIXED_LADDER]: { solid: false, ladder: true, color: "#9c6a34" },
  [C.SHIP]: { solid: false, color: "#c8d2e0" },
  [C.PAD]: { solid: false, hard: 0.4, drop: "pad", color: "#e0a23a" },
  [C.WIND]: { solid: false, wind: true },
  [C.WATER]: { solid: false, water: true },
  [C.CRATE_SEAT]: { solid: false, hard: 0.5, drop: "seat", crate: "🪑", color: "#a57442" },
  [C.CRATE_ROTOR]: { solid: false, hard: 0.5, drop: "rotor", crate: "🌀", color: "#a57442" },
  [C.CRATE_ENGINE]: { solid: false, hard: 0.5, drop: "engine", crate: "⚙️", color: "#a57442" },
  [C.CRATE_TANK]: { solid: false, hard: 0.5, drop: "tank", crate: "🛢️", color: "#a57442" },
  // Ship parts flung out in the crash, buried in the dirt and rock; they look like the cells around them.
  [C.BURIED_THRUSTER]: { solid: true, hard: 1.1, drop: "thruster", buried: true, color: "#c9a66b" },
  [C.BURIED_FUELCELL]: { solid: true, hard: 1.1, drop: "fuelcell", buried: true, color: "#c9a66b" },
  [C.BURIED_NAVCORE]: { solid: true, hard: 1.1, drop: "navcore", buried: true, color: "#c9a66b" },
  [C.BURIED_HULL]: { solid: true, hard: 1.1, drop: "hull", buried: true, color: "#c9a66b" },
};

// Materials live in the backpack sheet; gear (with an icon) lives in the bar.
const ITEMS = {
  wood: { label: "Wood", color: "#8a5a2e" },
  fiber: { label: "Fiber", color: "#5fb04f" },
  stone: { label: "Stone", color: "#6b7388" },
  dirt: { label: "Dirt", color: "#7a5232" },
  iron: { label: "Iron", color: "#c98a4b" },
  crystal: { label: "Crystal", color: "#7ee8f0" },
  rope: { label: "Rope", color: "#c9a66b" },
  cloth: { label: "Cloth", color: "#e6dcc8" },
  spring: { label: "Spring", color: "#9aa7b8" },
  seat: { label: "Seat", color: "#d9a441" },
  rotor: { label: "Rotor", color: "#d9a441" },
  engine: { label: "Engine", color: "#d9a441" },
  tank: { label: "Fuel tank", color: "#d9a441" },
  thruster: { label: "Thruster", color: "#e07a3f" },
  fuelcell: { label: "Fuel cell", color: "#9be86b" },
  navcore: { label: "Nav core", color: "#7ee8f0" },
  hull: { label: "Hull plate", color: "#c8d2e0" },
  ladder: { label: "Ladder", icon: "🪜", use: "place" },
  pad: { label: "Bounce pad", icon: "🔼", use: "place" },
  balloon: { label: "Balloon", icon: "🎈", use: "ride" },
  heli: { label: "Helicopter", icon: "🚁", use: "ride" },
  boat: { label: "Boat", icon: "🛶", use: "ride" },
};
const MATERIALS = Object.keys(ITEMS).filter((k) => !ITEMS[k].icon);

const RECIPES = [
  { group: "gear", id: "ladder", unlock: 0, name: "Ladder ×4", needs: { wood: 2, fiber: 1 }, gives: { ladder: 4 },
    hint: "Select it, then tap an empty cell next to something." },
  { group: "gear", id: "boat", unlock: 0, name: "Boat", needs: { wood: 3, fiber: 2 }, gives: { boat: 1 },
    hint: "Tap it in the bar at the water's edge. ◀ ▶ to row, Jump at the shore to step out." },
  { group: "gear", id: "sword", unlock: 1, gear: "sword", name: "Wooden sword", needs: { wood: 2, fiber: 1 },
    hint: "Bats live higher up. Tap a monster, or press ⚔ / F, to hit it." },
  { group: "gear", id: "jetpack", unlock: 2, gear: "jetpack", name: "Rocket pack", needs: { iron: 3, crystal: 2, wood: 2 },
    hint: "One tank. Hold Jump in the air to fly." },
  { group: "gear", id: "hook", unlock: 3, gear: "hook", name: "Grappling hook", needs: { rope: 2, iron: 1 },
    hint: `Select it, then tap a block up to ${HOOK_RANGE} cells away. Aim at an island's edge to pull yourself up onto it.` },
  { group: "gear", id: "ironsword", unlock: 4, gear: "ironsword", name: "Iron sword", needs: { iron: 2, wood: 1 },
    hint: "Hits twice as hard. Hornets and crawlers take four hits from a wooden sword." },
  { group: "gear", id: "pad", unlock: 4, name: "Bounce pad", needs: { spring: 1, cloth: 1, wood: 1 }, gives: { pad: 1 },
    hint: "Place it on the ground and step on it to launch high. Mine it to take it back." },
  { group: "gear", id: "glider", unlock: 5, gear: "glider", name: "Glider", needs: { cloth: 2, wood: 2 },
    hint: "Hold Jump while falling to glide. Glide into the wind to ride it up." },
  { group: "gear", id: "balloon", unlock: 6, name: "Hot-air balloon", needs: { cloth: 3, rope: 2, wood: 2, crystal: 1 }, gives: { balloon: 1 },
    hint: "Tap it in the bar to board. It rises while the burner lasts. Steer with ◀ ▶, Jump to get off." },
  { group: "gear", id: "heli", unlock: 7, name: "Helicopter", needs: { seat: 1, rotor: 1, engine: 1, tank: 1, iron: 2 }, gives: { heli: 1 },
    hint: "The four parts are in crates on the islands. Tap it in the bar to fly: ▲ up, ▼ down." },
  { group: "ship", id: "ship", unlock: 0, name: "Your ship", needs: { thruster: 1, fuelcell: 1, navcore: 1, hull: 1 },
    hint: "It crashed on the summit, and four parts flew out and buried themselves in the islands: watch for a faint glint in the dirt and rock. Bring them all to the ship to fly home." },
  { group: "parts", id: "rope", unlock: 3, name: "Rope", needs: { fiber: 2 }, gives: { rope: 1 } },
  { group: "parts", id: "cloth", unlock: 4, name: "Cloth", needs: { fiber: 3 }, gives: { cloth: 1 } },
  { group: "parts", id: "spring", unlock: 4, name: "Spring", needs: { iron: 2 }, gives: { spring: 1 } },
];

// ---------- Seeded randomness ----------
function mulberry32(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- World ----------
const world = new Uint8Array(W * H);
const shade = new Float32Array(W * H);

const inside = (x, y) => x >= 0 && x < W && y >= 0 && y < H;
const get = (x, y) => (inside(x, y) ? world[y * W + x] : C.AIR);
const set = (x, y, c) => { if (inside(x, y)) world[y * W + x] = c; };

function isSolid(x, y) {
  if (x < 0 || x >= W || y >= H) return true; // side walls and the floor
  if (y < 0) return false;
  return CELL[get(x, y)]?.solid === true;
}
const isLadder = (x, y) => CELL[get(x, y)]?.ladder === true;
const isWind = (x, y) => CELL[get(x, y)]?.wind === true;
const isWater = (x, y) => CELL[get(x, y)]?.water === true;
// Cells you can place a ladder or pad into.
const isOpen = (x, y) => inside(x, y) && (get(x, y) === C.AIR || isWind(x, y));

function buildIsland(rng, { cx, top, hw }) {
  for (let x = cx - hw; x <= cx + hw; x++) {
    set(x, top, C.GRASS); set(x, top + 1, C.DIRT); set(x, top + 2, C.DIRT);
  }
  // Tapering rock underneath, like a hanging mountain.
  let left = cx - hw, right = cx + hw, y = top + 3;
  while (right >= left) {
    for (let x = left; x <= right; x++) set(x, y, C.STONE);
    left += rng() < 0.65 ? 1 : rng() < 0.5 ? 0 : 2;
    right -= rng() < 0.65 ? 1 : rng() < 0.5 ? 0 : 2;
    y++;
  }
  for (let x = cx - hw + 1; x <= cx + hw - 1; x++) {
    if (rng() > 0.4) continue;
    let yy = top + 1;
    while (isSolid(x, yy + 1) && yy < H - 1) yy++;
    const len = 2 + Math.floor(rng() * 4);
    for (let i = 1; i <= len && get(x, yy + i) === C.AIR; i++) set(x, yy + i, C.VINE);
  }
}

// Loot (ore and ship parts) lands somewhere new every game; the islands keep their shape.
let loot = Math.random;
const pickFrom = (spots) => spots.splice(Math.floor(loot() * spots.length), 1)[0];

function cellsIn(x0, x1, y0, y1, ok) {
  const spots = [];
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (ok(get(x, y))) spots.push([x, y]);
  return spots;
}

function addOre(rng, { cx, top, hw }, cell, count, fromRow, toRow) {
  const spots = cellsIn(cx - hw, cx + hw, top + fromRow, top + toRow, (c) => c === C.STONE);
  for (let i = 0; i < count && spots.length; i++) {
    rng(); // still drawn from the terrain sequence, so the islands after this one keep their shape
    const [x, y] = pickFrom(spots);
    set(x, y, cell);
  }
}

// One ship part per stretch of the climb, in a random dirt or rock cell of a random island there.
const PART_ZONES = [
  [C.BURIED_THRUSTER, () => [LEVELS[0]]],
  [C.BURIED_FUELCELL, () => [L1, L2, L3]],
  [C.BURIED_NAVCORE, () => [L4, L5, L6]],
  [C.BURIED_HULL, () => [L7, SUMMIT]],
];
const PART_DEPTH = 6; // rows under the grass a part may lie: deep enough to hide, shallow enough to dig
function hideParts() {
  for (const [cell, zone] of PART_ZONES) {
    const spots = zone().flatMap(({ cx, top, hw }) =>
      cellsIn(cx - hw, cx + hw, top + 1, top + PART_DEPTH, (c) => c === C.DIRT || c === C.STONE));
    const [x, y] = pickFrom(spots);
    set(x, y, cell);
  }
}

function addTree(x, groundRow, h) {
  const top = groundRow - h;
  for (let y = groundRow - 1; y >= top; y--) set(x, y, C.WOOD);
  for (let dy = -2; dy <= 1; dy++)
    for (let dx = -2; dx <= 2; dx++) {
      if (Math.abs(dx) === 2 && (dy === -2 || dy === 1)) continue;
      if (get(x + dx, top + dy) === C.AIR) set(x + dx, top + dy, C.LEAVES);
    }
}

const addBushes = (row, xs) => xs.forEach((x) => set(x, row - 1, C.BUSH));
function fill(x0, x1, y0, y1, c) {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, c);
}

const GROUND = 225;
// Each island's hint shows the first time you stand on it.
const LEVELS = [
  { name: "Ground", cx: 12, top: GROUND, hw: 12, hint: "The ladder is broken, and the current is too strong to swim." },
  { name: "Island 1", cx: 8, top: 210, hw: 6, hint: "Mine bushes, vines and leaves for fiber. Trees give wood. Bats live above here: a sword keeps them off." },
  { name: "Island 2", cx: 18, top: 194, hw: 5, hint: "The fixed ladders end here." },
  { name: "Island 3", cx: 6, top: 176, hw: 6, hint: "Ladders blow away above here." },
  { name: "Island 4", cx: 17, top: 166, hw: 5, hint: "Your hook can't reach anything from here." },
  { name: "Island 5", cx: 7, top: 150, hw: 6, hint: "A bounce pad won't get you past the island above." },
  { name: "Island 6", cx: 6, top: 128, hw: 5, hint: "No wind here to ride." },
  { name: "Island 7", cx: 17, top: 102, hw: 5, hint: "A balloon's burner won't lift you this far." },
  { name: "Summit", cx: 6, top: 70, hw: 6, hint: "Your ship! It crashed here." },
];
const [, L1, L2, L3, L4, L5, L6, L7, SUMMIT] = LEVELS;

function buildWorld() {
  world.fill(C.AIR);
  const rng = mulberry32(1337);
  loot = mulberry32((Math.random() * 2 ** 32) >>> 0);
  for (let i = 0; i < shade.length; i++) shade[i] = rng();

  for (let x = 0; x < W; x++) {
    set(x, GROUND, C.GRASS);
    for (let y = GROUND + 1; y < H; y++) set(x, y, y < GROUND + 3 ? C.DIRT : C.STONE);
  }
  // Iron on the far shore, in the rock under it.
  const [ix, iy] = pickFrom(cellsIn(LAKE.x1 + 2, W - 1, GROUND + 3, H - 1, (c) => c === C.STONE));
  set(ix, iy, C.IRON);
  // The start shore has just enough for a boat; the materials for the ladder are across the lake.
  fill(LAKE.x0, LAKE.x1, GROUND, GROUND + 1, C.WATER);
  addTree(4, GROUND, 3);
  addBushes(GROUND, [2]);
  addTree(17, GROUND, 5);
  addTree(21, GROUND, 4);
  addBushes(GROUND, [15, 19, 23]);

  // Fixed ladders up to island 1 and island 2
  buildIsland(rng, L1);
  addTree(4, L1.top, 4);
  addBushes(L1.top, [7, 10, 12]);
  addOre(rng, L1, C.IRON, 1, 3, 5);
  // The old ladder up: its bottom rungs are gone, so the gap needs crafted ladders.
  fill(1, 1, L1.top, L1.top + 6, C.FIXED_LADDER);

  buildIsland(rng, L2);
  addTree(17, L2.top, 5);
  addTree(21, L2.top, 5);
  addBushes(L2.top, [14, 15, 19, 23]);
  addOre(rng, L2, C.IRON, 3, 3, 4);
  addOre(rng, L2, C.CRYSTAL, 2, 4, 7);
  fill(12, 12, L2.top, L1.top - 1, C.FIXED_LADDER);

  // Island 3: ladders or a rocket pack
  buildIsland(rng, L3);
  addTree(9, L3.top, 4);
  addBushes(L3.top, [2, 5, 11]);
  addOre(rng, L3, C.IRON, 2, 3, 5);

  // Island 4: the grappling hook reaches its left edge from island 3
  buildIsland(rng, L4);
  addTree(20, L4.top, 5);
  addBushes(L4.top, [15, 18, 22]);
  addOre(rng, L4, C.IRON, 2, 3, 4);
  addOre(rng, L4, C.CRYSTAL, 1, 4, 6);
  set(16, L4.top - 1, C.CRATE_SEAT);

  // Island 5: a bounce pad at column 14 of island 4 launches you past its edge
  buildIsland(rng, L5);
  addTree(3, L5.top, 4);
  addBushes(L5.top, [6, 9, 12]);
  addOre(rng, L5, C.IRON, 2, 3, 5);
  set(10, L5.top - 1, C.CRATE_ROTOR);

  // Island 6: a wind column beside island 5 rises above it; glide in, then over
  buildIsland(rng, L6);
  addTree(3, L6.top, 4);
  addBushes(L6.top, [5, 8, 10]);
  addOre(rng, L6, C.IRON, 1, 3, 5);
  addOre(rng, L6, C.CRYSTAL, 1, 3, 6);
  set(9, L6.top - 1, C.CRATE_ENGINE);
  fill(15, 16, L6.top - 8, L5.top - 1, C.WIND);

  // Island 7: the balloon's burner lasts long enough to get here from island 6
  buildIsland(rng, L7);
  addTree(21, L7.top, 4);
  addBushes(L7.top, [14, 16]);
  addOre(rng, L7, C.IRON, 2, 3, 5);
  set(19, L7.top - 1, C.CRATE_TANK);

  // Summit: only the helicopter gets this high
  buildIsland(rng, SUMMIT);
  addTree(9, SUMMIT.top, 4);
  set(3, SUMMIT.top - 1, C.SHIP);

  // Ship parts, buried where only a careful eye finds them.
  hideParts();
}

// ---------- Flowing water ----------
// Water falls into empty space below it, and spreads sideways when water presses on it from
// above or it can pour over an edge. It never grows: the lake drains into the holes you dig.
const waterMoved = new Uint8Array(W * H);
let waterClock = 0, waterFlip = 1;
function updateWater(dt) {
  if ((waterClock += dt) < WATER_TICK) return;
  waterClock = 0;
  waterFlip = -waterFlip;
  const y0 = Math.max(0, Math.floor(camTop) - 6), y1 = Math.min(H - 2, Math.floor(camTop + VIEW_H) + 6);
  waterMoved.fill(0, y0 * W, (y1 + 2) * W);
  for (let y = y1; y >= y0; y--)
    for (let i = 0; i < W; i++) {
      const x = waterFlip > 0 ? i : W - 1 - i;
      if (get(x, y) !== C.WATER || waterMoved[y * W + x]) continue;
      flowCell(x, y);
    }
}
function flowCell(x, y) {
  const move = (nx, ny) => { set(nx, ny, C.WATER); set(x, y, C.AIR); waterMoved[ny * W + nx] = 1; };
  if (get(x, y + 1) === C.AIR && inside(x, y + 1)) { move(x, y + 1); return; }
  // Slide along the surface to the nearest spot where it can fall, so a pool levels out
  // instead of standing in steps.
  const drop = (dir) => {
    for (let nx = x + dir, k = 1; inside(nx, y) && get(nx, y) === C.AIR; nx += dir, k++)
      if (inside(nx, y + 1) && get(nx, y + 1) === C.AIR) return k;
    return Infinity;
  };
  const dl = drop(-1), dr = drop(1);
  if (dl !== Infinity || dr !== Infinity) {
    const dir = dl < dr || (dl === dr && Math.random() < 0.5) ? -1 : 1;
    move(x + dir, y); // one cell per step, so it visibly runs along
    return;
  }
  const pressed = isWater(x, y - 1);
  for (const dir of Math.random() < 0.5 ? [1, -1] : [-1, 1]) {
    const nx = x + dir;
    if (!inside(nx, y) || get(nx, y) !== C.AIR) continue;
    if (pressed || (get(nx, y + 1) === C.AIR && inside(nx, y + 1))) { move(nx, y); return; }
  }
}

// ---------- Monsters ----------
// flying ones chase you when you come close; crawlers patrol an island's top.
const MONSTER_TYPES = {
  bat: { hp: 2, speed: 3.2, range: 6, w: 0.8, h: 0.5, fly: true, drop: "fiber" },
  hornet: { hp: 4, speed: 4.4, range: 7, w: 0.7, h: 0.55, fly: true, drop: "fiber" },
  crawler: { hp: 4, speed: 1.4, w: 0.9, h: 0.6, fly: false, drop: "iron" },
};
const SPAWNS = [
  ["bat", 17, L2.top - 5], ["bat", 9, L2.top - 2], ["bat", 13, L3.top + 6],
  ["bat", 3, L3.top - 4], ["crawler", 19, L4.top], ["hornet", 17, L5.top + 4],
  ["crawler", 4, L5.top], ["hornet", 13, L6.top + 8], ["hornet", 11, L7.top + 10],
  ["crawler", 15, L7.top], ["hornet", 10, SUMMIT.top + 12],
];
let monsters = [];
function spawnMonsters() {
  monsters = SPAWNS.map(([type, x, y]) => {
    const def = MONSTER_TYPES[type];
    return { type, def, x: x + 0.5, y: def.fly ? y + 0.5 : y - def.h / 2, homeX: x + 0.5, homeY: y + 0.5,
      hp: def.hp, vx: def.fly ? 0 : def.speed, vy: 0, t: x * 1.7, flee: 0, flash: 0, dead: false };
  });
}

// ---------- State ----------
let state; // "ready" | "playing" | "dead" | "won"
let player, inv, camTop, camX, elapsed, mining, particles, toasts, invDirty, selected, seenLevels, hintTimer;
let building = null; // { last, wait }: a held press that keeps placing ladders
let shipFound; // you reached the ship with parts missing: the view now follows you back down to look
let launchT; // seconds since lift-off, or null before it

function reset() {
  buildWorld();
  player = {
    x: 2.9, y: GROUND - 1.7, w: 0.7, h: 1.7, vx: 0, vy: 0,
    onGround: false, climbing: false, face: 1,
    gear: { jetpack: false, hook: false, glider: false, sword: false, ironsword: false },
    fuel: 0, thrusting: false, gliding: false, launched: false,
    breath: BREATH,
    hearts: MAX_HEARTS, hurtT: 0, knockT: 0, knockVx: 0, swingT: 0, swingCd: 0,
    fallFrom: null, // the row a fall started from, to judge the landing
    hook: null, // { x, y, hanging }
    ride: null, // { type: "balloon" | "heli", fuel }
  };
  inv = Object.fromEntries(Object.keys(ITEMS).map((k) => [k, 0]));
  camTop = H - VIEW_H;
  camX = targetCamX();
  elapsed = 0;
  mining = null;
  particles = [];
  toasts = [];
  selected = null;
  seenLevels = new Set();
  hintTimer = 0;
  shipFound = false;
  launchT = null;
  spawnMonsters();
  invDirty = true;
  state = "ready";
  closeSheet();
  showHint("");
  showOverlay("Skyclimb",
    "You crash-landed on a strange planet. Your ship lies broken on the summit, high above the floating islands. Climb up, fix it, and fly home.",
    isTouch ? "Tap to start" : "Press any key or click to start");
}

// ---------- Input ----------
const keys = new Set();
const pressed = new Set();
// aim: the pointer in view pixels; visible = draw the target box; held = mining
const aim = { x: -1, y: -1, visible: false, held: false, id: null };
let isTouch = matchMedia("(pointer: coarse)").matches;

function useTouchUi(on) {
  isTouch = on;
  document.body.toggleAttribute("data-touch", on);
  document.getElementById("touch").hidden = !on;
}
useTouchUi(isTouch);

addEventListener("keydown", (e) => {
  if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) e.preventDefault();
  if (!keys.has(e.code)) pressed.add(e.code);
  keys.add(e.code);
  if (e.code === "KeyR") { reset(); return; }
  if (e.code === "KeyC" || e.code === "KeyE") { toggleSheet(); return; }
  if (e.code === "KeyX") { endRide(); return; }
  if (e.code === "KeyF") return; // read as a press in the frame loop
  if (/^Digit[1-9]$/.test(e.code)) { const k = slotKeys[Number(e.code.slice(5)) - 1]; if (k) useSlot(k); return; }
  if (state === "ready") start();
});
addEventListener("keyup", (e) => keys.delete(e.code));
addEventListener("blur", releaseAll);
document.addEventListener("visibilitychange", () => { if (document.hidden) releaseAll(); });

function releaseAll() {
  keys.clear();
  building = null;
  aim.held = false;
  aim.id = null;
  document.querySelectorAll("#touch [data-down]").forEach((b) => b.removeAttribute("data-down"));
}

// ---------- The canvas, sized for any screen ----------
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
let viewW = W; // visible columns
let VW_PX = W * T, VH_PX = VIEW_H * T; // view size in world pixels
let pixelScale = 1;

function resize() {
  const r = canvas.getBoundingClientRect();
  const dpr = Math.min(3, devicePixelRatio || 1);
  canvas.width = Math.round(r.width * dpr);
  canvas.height = Math.round(r.height * dpr);
  viewW = (r.width / r.height) * VIEW_H;
  VW_PX = viewW * T;
  pixelScale = canvas.height / VH_PX;
  ctx.imageSmoothingEnabled = false;
  if (player) camX = targetCamX();
}
addEventListener("resize", resize);
new ResizeObserver(resize).observe(canvas); // the touch strip switching on or off resizes the view too
resize();

function updateAim(e) {
  const r = canvas.getBoundingClientRect();
  aim.x = ((e.clientX - r.left) / r.width) * VW_PX;
  aim.y = ((e.clientY - r.top) / r.height) * VH_PX;
}

canvas.addEventListener("contextmenu", (e) => e.preventDefault());
canvas.addEventListener("pointermove", (e) => {
  if (aim.id !== null && e.pointerId !== aim.id) return;
  updateAim(e);
  aim.visible = e.pointerType === "mouse" || aim.held;
});
canvas.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") aim.visible = false; });
canvas.addEventListener("pointerdown", (e) => {
  useTouchUi(e.pointerType === "touch");
  updateAim(e);
  if (state === "ready") { start(); return; }
  if (state !== "playing" || aim.id !== null) return;
  const cell = aimCell();
  const target = e.button === 0 && monsterAt(aim.x / T + camX, aim.y / T + camTop);
  if (target) { swingAt(target); return; }
  if (selected === "hook" && e.button === 0) { fireHook(cell); return; }
  // Tap an empty cell to place; hold on a block to mine it.
  if (e.button === 2 || (e.button === 0 && isOpen(cell.x, cell.y))) {
    const item = placeItem(cell);
    // Holding after placing a ladder keeps building: where you drag, or on up the column.
    if (item === "ladder" && e.button === 0) {
      try { canvas.setPointerCapture(e.pointerId); } catch { /* not capturable */ }
      aim.id = e.pointerId;
      building = { last: get(cell.x, cell.y) === C.LADDER ? cell : null, wait: BUILD_EVERY * 2 };
    }
    return;
  }
  if (e.button !== 0) return;
  if (CELL[get(cell.x, cell.y)]?.hard !== undefined && !inReach(cell.x, cell.y, MINE_REACH)) toast("Too far away. Get closer", cell.x, cell.y);
  // Capture can fail (the pointer is already gone); mining still works without it.
  try { canvas.setPointerCapture(e.pointerId); } catch { /* not capturable */ }
  aim.id = e.pointerId;
  aim.held = true;
  aim.visible = true;
});
function endAim(e) {
  if (e.pointerId !== aim.id) return;
  aim.id = null;
  building = null;
  aim.held = false;
  if (e.pointerType !== "mouse") aim.visible = false;
}
canvas.addEventListener("pointerup", endAim);
canvas.addEventListener("pointercancel", endAim);
// Without this a lost capture (alt-tab, a system gesture) left the game thinking the
// pointer was still down, and it ignored every tap after that.
canvas.addEventListener("lostpointercapture", endAim);

document.getElementById("overlay").addEventListener("pointerdown", (e) => {
  useTouchUi(e.pointerType === "touch");
  if (state === "ready") start();
  else if (state === "dead" || state === "won") reset();
});

// On-screen buttons press the same keys as the keyboard.
for (const btn of document.querySelectorAll("#touch [data-key]")) {
  const code = btn.dataset.key;
  btn.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    btn.setPointerCapture(e.pointerId);
    btn.setAttribute("data-down", "");
    if (!keys.has(code)) pressed.add(code);
    keys.add(code);
    if (state === "ready") start();
  });
  const up = () => { btn.removeAttribute("data-down"); keys.delete(code); };
  btn.addEventListener("pointerup", up);
  btn.addEventListener("pointercancel", up);
  btn.addEventListener("lostpointercapture", up);
  btn.addEventListener("contextmenu", (e) => e.preventDefault());
}

document.getElementById("btn-restart").addEventListener("click", () => reset());
document.getElementById("btn-craft").addEventListener("click", () => toggleSheet());
document.getElementById("btn-close").addEventListener("click", () => closeSheet());

const sheet = document.getElementById("sheet");
function toggleSheet() { sheet.hidden = !sheet.hidden; if (!sheet.hidden) invDirty = true; }
function closeSheet() { sheet.hidden = true; }

// Pull the backpack down to close it, as on phones. Only from the top of its list, so a pull
// while the list is scrolled down scrolls it back up instead.
const SWIPE_START = 10; // px before a pull counts, so a tap on a button stays a tap
const SWIPE_CLOSE = 80; // px of pull that closes it
const SWIPE_FLICK = 0.6; // px per ms: a quick flick closes it with less pull
let swipe = null;
sheet.addEventListener("touchstart", (e) => {
  if (e.touches.length !== 1) { swipe = null; return; }
  swipe = { y0: e.touches[0].clientY, t0: performance.now(), dy: 0, dragging: false, fromTop: sheet.scrollTop <= 0 };
}, { passive: true });
sheet.addEventListener("touchmove", (e) => {
  if (!swipe) return;
  const dy = e.touches[0].clientY - swipe.y0;
  if (!swipe.dragging) {
    if (!swipe.fromTop || sheet.scrollTop > 0 || dy < SWIPE_START) return;
    swipe.dragging = true;
    sheet.toggleAttribute("data-dragging", true);
  }
  e.preventDefault();
  swipe.dy = Math.max(0, dy - SWIPE_START);
  sheet.style.transform = `translateY(${swipe.dy}px)`;
}, { passive: false });
function endSwipe() {
  const s = swipe;
  swipe = null;
  if (!s?.dragging) return;
  sheet.toggleAttribute("data-dragging", false);
  sheet.style.transform = "";
  if (s.dy > SWIPE_CLOSE || s.dy / (performance.now() - s.t0) > SWIPE_FLICK) closeSheet();
}
sheet.addEventListener("touchend", endSwipe);
sheet.addEventListener("touchcancel", endSwipe);

const down = (...codes) => codes.some((c) => keys.has(c));
const hit = (...codes) => codes.some((c) => pressed.has(c));

function readInput() {
  return {
    left: down("KeyA", "ArrowLeft"), right: down("KeyD", "ArrowRight"),
    up: down("KeyW", "ArrowUp"), dn: down("KeyS", "ArrowDown"),
    jump: hit("Space"), jumpHeld: down("Space"),
  };
}

// ---------- Collision ----------
const centerCol = () => Math.floor(player.x + player.w / 2);

function boxHitsSolid(x0, y0, x1, y1) {
  for (let y = Math.floor(y0); y <= Math.floor(y1 - 1e-4); y++)
    for (let x = Math.floor(x0); x <= Math.floor(x1 - 1e-4); x++) if (isSolid(x, y)) return true;
  return false;
}

function overlapsLadder() {
  const col = centerCol();
  for (let y = Math.floor(player.y + 0.2); y <= Math.floor(player.y + player.h - 0.05); y++)
    if (isLadder(col, y)) return true;
  return false;
}

function overlaps(test) {
  const p = player;
  for (let y = Math.floor(p.y); y <= Math.floor(p.y + p.h - 1e-4); y++)
    for (let x = Math.floor(p.x); x <= Math.floor(p.x + p.w - 1e-4); x++) if (test(x, y)) return true;
  return false;
}

function moveX(dx) {
  const steps = Math.max(1, Math.ceil(Math.abs(dx) / STEP));
  for (let i = 0; i < steps; i++) if (!stepX(dx / steps)) return false;
  return true;
}

function stepX(dx) {
  const p = player;
  p.x += dx;
  const top = Math.floor(p.y), bottom = Math.floor(p.y + p.h - 1e-4);
  const col = dx > 0 ? Math.floor(p.x + p.w - 1e-4) : Math.floor(p.x);
  for (let y = top; y <= bottom; y++) {
    if (!isSolid(col, y)) continue;
    p.x = dx > 0 ? col - p.w : col + 1;
    p.vx = 0;
    return false;
  }
  return true;
}

function moveY(dy, dropThrough) {
  player.onGround = false;
  const steps = Math.max(1, Math.ceil(Math.abs(dy) / STEP));
  for (let i = 0; i < steps; i++) if (!stepY(dy / steps, dropThrough)) return false;
  return true;
}

function stepY(dy, dropThrough) {
  const p = player;
  const prevBottom = p.y + p.h;
  p.y += dy;
  const left = Math.floor(p.x), right = Math.floor(p.x + p.w - 1e-4);
  if (dy > 0) {
    const row = Math.floor(p.y + p.h - 1e-4);
    for (let x = left; x <= right; x++) {
      // The top rung of a ladder works as a platform unless you climb down.
      const platform = !dropThrough && isLadder(x, row) && !isLadder(x, row - 1) && prevBottom <= row + 1e-4;
      if (isSolid(x, row) || platform) { p.y = row - p.h; p.vy = 0; p.onGround = true; return false; }
    }
  } else if (dy < 0) {
    const row = Math.floor(p.y);
    for (let x = left; x <= right; x++) if (isSolid(x, row)) { p.y = row + 1; p.vy = 0; return false; }
  }
  return true;
}

function standingOn(test) {
  const row = Math.floor(player.y + player.h + 0.02);
  for (let x = Math.floor(player.x); x <= Math.floor(player.x + player.w - 1e-4); x++) if (test(x, row)) return true;
  return false;
}
const groundBelow = () => standingOn((x, y) => isSolid(x, y) || (isLadder(x, y) && !isLadder(x, y - 1)));

// ---------- Player ----------
function updatePlayer(dt) {
  const input = readInput();
  if (input.left !== input.right) player.face = input.right ? 1 : -1;
  for (const k of ["hurtT", "knockT", "swingT", "swingCd"]) player[k] = Math.max(0, player[k] - dt);
  if (hit("KeyF")) swingNearest();
  if (player.ride) updateRide(dt, input);
  else if (player.hook) updateHook(dt, input);
  else updateWalk(dt, input);
  if (overlaps((x, y) => get(x, y) === C.SHIP)) reachShip();
  checkLevel();
}

function updateWalk(dt, input) {
  const p = player;
  if (overlaps(isWater) && p.vy >= -3) { updateSwim(dt, input); return; }
  p.breath = Math.min(BREATH, p.breath + dt * 4); // a jump out of the water is not swimming
  const onLadder = overlapsLadder();
  const ladderBelow = isLadder(centerCol(), Math.floor(p.y + p.h + 0.05));
  if ((onLadder && (input.up || input.dn)) || (p.onGround && input.dn && ladderBelow)) p.climbing = true;
  if (!onLadder && !(input.dn && ladderBelow)) p.climbing = false;

  const inWind = overlaps(isWind);
  p.thrusting = false;
  p.gliding = false;
  let speed = SPEED;

  if (p.climbing) {
    p.vy = input.up ? -CLIMB : input.dn ? CLIMB : 0;
    if (input.left === input.right) {
      const target = centerCol() + 0.5 - p.w / 2;
      p.x += (target - p.x) * Math.min(1, dt * 12);
    }
    if (input.jump) { p.climbing = false; p.vy = -JUMP * 0.8; }
  } else {
    if (input.jump && p.onGround) p.vy = -JUMP;
    p.vy = Math.min(MAX_FALL, p.vy + GRAVITY * dt);
    const airborne = !p.onGround;
    if (p.gear.jetpack && input.jumpHeld && airborne && p.fuel > 0) {
      p.thrusting = true;
      p.fuel -= dt;
      p.vy = Math.max(-MAX_RISE, p.vy - THRUST * dt);
      if (Math.random() < 0.8) spawnFlame(p.x + p.w / 2, p.y + p.h * 0.75);
      if (p.fuel <= 0) { p.gear.jetpack = false; toast("The rocket pack is empty", p.x, p.y - 0.5); invDirty = true; }
    } else if (p.gear.glider && input.jumpHeld && airborne && (p.vy > 0 || inWind)) {
      p.gliding = true;
      speed *= GLIDE_SPEED;
      p.vy = inWind ? Math.max(-WIND_LIFT, p.vy - 60 * dt) : Math.min(p.vy, GLIDE_FALL);
    } else if (inWind) {
      p.vy = Math.min(p.vy, 5); // the wind slows a fall, but you need wings to ride it
    }
  }

  // Straight up for the first part of a pad launch, so you clear the island above.
  if (p.launched && p.vy > -BOUNCE * 0.4) p.launched = false;
  p.vx = p.knockT > 0 ? p.knockVx : p.launched ? 0 : (input.right - input.left) * speed;
  moveX(p.vx * dt);
  moveY(p.vy * dt, p.climbing || input.dn);
  if (!p.onGround && p.vy === 0 && !p.climbing) p.onGround = groundBelow();
  if (judgeFall()) return;

  // Walk or drop onto a pad and it throws you up.
  let padX = -1;
  if (p.vy >= 0 && overlaps((x, y) => get(x, y) === C.PAD && ((padX = x), true))) {
    p.x = padX + 0.5 - p.w / 2; // launch straight up from the pad's own column
    p.vy = -BOUNCE;
    p.launched = true;
    p.onGround = false;
    spawnDebris(p.x, p.y + p.h - 1, "#ffe08a", 12);
  }
}

// You can paddle and stay afloat, but the current always wins: it carries you back to the start shore.
function updateSwim(dt, input) {
  const p = player;
  p.climbing = false; p.fallFrom = null; p.onGround = false;
  const atWall = boxHitsSolid(p.x - 0.1, p.y, p.x + p.w + 0.1, p.y + p.h - 0.2);
  const headDry = !isWater(centerCol(), Math.floor(p.y + 0.2));
  if (input.jump && headDry && atWall) p.vy = -JUMP; // climb out at the bank
  else if (input.jumpHeld || input.up) {
    // Paddle toward floating depth: the body under water, only the head above the surface.
    const col = centerCol();
    let surf = Math.floor(p.y + p.h);
    while (isWater(col, surf - 1)) surf--;
    p.vy = Math.max(-3, Math.min(2, (surf - 0.45 - p.y) * 4));
  }
  else p.vy = Math.min(2, p.vy + GRAVITY * 0.3 * dt);
  p.vx = (input.right - input.left) * SPEED * SWIM_FACTOR + CURRENT;
  if (!p.swimWarned) { p.swimWarned = true; toast("The current is too strong to swim", p.x, p.y - 2); }
  const before = p.breath;
  p.breath -= dt * (headDry ? 1 : 2);
  if (before > 3 && p.breath <= 3) toast("Get out of the water!", p.x, p.y - 2);
  if (p.breath <= 0) { lose("You drowned", "You stayed in the water too long."); return; }
  moveX(p.vx * dt);
  moveY(p.vy * dt, true);
}

// Once the view follows you down, a long fall is fatal; returns true if it was.
function judgeFall() {
  const p = player;
  if (p.onGround || p.climbing) {
    p.swimWarned = false;
    const fell = p.fallFrom === null ? 0 : p.y - p.fallFrom;
    p.fallFrom = null;
    if (shipFound && fell > SAFE_FALL) {
      lose("You fell too far", "That drop was too long. Fly or glide down instead.");
      return true;
    }
    return false;
  }
  if (p.gliding) p.fallFrom = p.y; // gliding down: the fall starts over
  else if (p.fallFrom === null && p.vy > 0) p.fallFrom = p.y;
  return false;
}

// ---------- Monsters: moving, hurting, being hit ----------
const weaponDamage = () => (player.gear.ironsword ? 2 : player.gear.sword ? 1 : 0);
const monsterBox = (m) => [m.x - m.def.w / 2, m.y - m.def.h / 2, m.x + m.def.w / 2, m.y + m.def.h / 2];
const playerMid = () => [player.x + player.w / 2, player.y + player.h / 2];

function monsterAt(wx, wy) {
  return monsters.find((m) => !m.dead && Math.abs(m.x - wx) < m.def.w / 2 + 0.45 && Math.abs(m.y - wy) < m.def.h / 2 + 0.45);
}

function updateMonsters(dt) {
  for (const m of monsters) {
    if (m.dead || Math.abs(m.y - (camTop + VIEW_H / 2)) > VIEW_H) continue; // asleep off screen
    m.t += dt;
    m.flash = Math.max(0, m.flash - dt);
    m.flee = Math.max(0, m.flee - dt);
    if (m.def.fly) moveFlyer(m, dt); else moveCrawler(m, dt);
    if (touchesPlayer(m)) hurt(m);
  }
}

function moveFlyer(m, dt) {
  const [px, py] = playerMid();
  const dx = px - m.x, dy = py - m.y, d = Math.hypot(dx, dy) || 1;
  let tx, ty;
  if (m.flee > 0) { tx = -dx / d; ty = -dy / d - 0.5; } // back off after a hit
  else if (d < m.def.range && state === "playing") { tx = dx / d; ty = dy / d; }
  else { // wander around home
    const hx = m.homeX + Math.sin(m.t * 0.7) * 3 - m.x, hy = m.homeY + Math.sin(m.t * 1.3) * 1.5 - m.y;
    const hd = Math.hypot(hx, hy) || 1;
    tx = hx / hd * Math.min(1, hd); ty = hy / hd * Math.min(1, hd);
  }
  if (m.detourT > 0) { m.detourT -= dt; [tx, ty] = m.detour; }
  const swoop = m.flee <= 0 && d < SWOOP_RANGE ? 2 : 1;
  const k = Math.min(1, dt * (swoop > 1 ? 6 : 3));
  m.vx += (tx * m.def.speed * swoop - m.vx) * k;
  m.vy += (ty * m.def.speed * swoop - m.vy) * k;
  const nx = m.x + m.vx * dt, ny = m.y + m.vy * dt;
  let blocked = false;
  if (!isSolid(Math.floor(nx), Math.floor(m.y))) m.x = nx; else { m.vx = 0; blocked = true; }
  if (!isSolid(Math.floor(m.x), Math.floor(ny))) m.y = ny; else { m.vy = 0; blocked = true; }
  // Bumped into rock: fly around it for a moment instead of pressing against it.
  if (blocked && !(m.detourT > 0)) { m.detour = openDirection(m, tx, ty); m.detourT = DETOUR_TIME; }
}

const DETOUR_TIME = 0.6; // seconds a flyer steers around rock before heading for its target again
const DIRECTIONS = Array.from({ length: 8 }, (_, i) => [Math.cos((i * Math.PI) / 4), Math.sin((i * Math.PI) / 4)]);
// The open direction closest to where it wanted to go, so it slides along the rock.
function openDirection(m, tx, ty) {
  let best = [0, 1], score = -Infinity;
  for (const [dx, dy] of DIRECTIONS) {
    if ([0.6, 1.2, 1.8].some((r) => isSolid(Math.floor(m.x + dx * r), Math.floor(m.y + dy * r)))) continue;
    const sc = dx * tx + dy * ty;
    if (sc > score) { score = sc; best = [dx, dy]; }
  }
  return best;
}

function moveCrawler(m, dt) {
  const ahead = m.x + Math.sign(m.vx) * (m.def.w / 2 + 0.1);
  const footRow = Math.floor(m.y + m.def.h / 2 + 0.1), bodyRow = Math.floor(m.y);
  // turn at an edge or a wall
  if (!isSolid(Math.floor(ahead), footRow) || isSolid(Math.floor(ahead), bodyRow)) m.vx = -m.vx;
  else m.x += m.vx * dt;
  if (!isSolid(Math.floor(m.x), footRow)) m.dead = true; // its ground was mined away
}

function touchesPlayer(m) {
  const [a0, b0, a1, b1] = monsterBox(m), p = player;
  return a1 > p.x && a0 < p.x + p.w && b1 > p.y && b0 < p.y + p.h;
}

function hurt(m) {
  const p = player;
  if (p.hurtT > 0 || state !== "playing") return;
  p.hearts--;
  p.hurtT = HURT_GRACE;
  m.flee = 1.2;
  spawnDebris(p.x, p.y, "#ff6b6b", 8);
  if (p.hearts <= 0) { lose("Knocked out", `The ${m.type}s got you. A sword helps.`); return; }
  if (p.ride) return; // the vehicle takes the bump
  const dir = Math.sign(p.x + p.w / 2 - m.x) || 1;
  p.knockT = KNOCK_TIME; p.knockVx = dir * KNOCK_SPEED;
  p.vy = Math.min(p.vy, -6);
  p.climbing = false; p.hook = null; p.onGround = false;
}

function swingNearest() {
  const [px, py] = playerMid();
  let best = null, bestD = SWING_REACH;
  for (const m of monsters) {
    if (m.dead) continue;
    const d = Math.hypot(m.x - px, m.y - py);
    if (d < bestD) { best = m; bestD = d; }
  }
  if (best) swingAt(best);
  else if (weaponDamage()) { player.swingT = 0.2; player.swingCd = SWING_COOLDOWN; }
}

function swingAt(m) {
  const p = player;
  if (!weaponDamage()) { toast("Craft a sword to fight back", m.x, m.y - 0.5); return; }
  if (p.swingCd > 0) return;
  const [px, py] = playerMid();
  if (Math.hypot(m.x - px, m.y - py) > SWING_REACH) { toast("Too far to hit. Get closer", m.x, m.y - 0.5); return; }
  p.face = m.x > px ? 1 : -1;
  p.swingT = 0.2; p.swingCd = SWING_COOLDOWN;
  m.hp -= weaponDamage();
  m.flash = 0.15; m.flee = 0.35; // a hit only makes it back off for a moment
  const d = Math.hypot(m.x - px, m.y - py) || 1;
  if (m.def.fly) { m.vx = (m.x - px) / d * 6; m.vy = (m.y - py) / d * 6; }
  if (m.hp > 0) return;
  m.dead = true;
  spawnDebris(m.x - 0.5, m.y - 0.5, m.type === "crawler" ? "#6b7388" : "#4b3a6b", 12);
  give(m.def.drop, 1, m.x, m.y);
}

// ---------- Grappling hook ----------
function fireHook({ x, y }) {
  const p = player;
  const sx = p.x + p.w / 2, sy = p.y + p.h * 0.35;
  const tx = x + 0.5, ty = y + 0.5;
  const dist = Math.hypot(tx - sx, ty - sy);
  if (dist > HOOK_RANGE + 0.5) { toast("Too far for the hook", x, y); return; }
  // The hook catches the first solid cell on its way.
  const n = Math.ceil(dist / 0.1);
  for (let i = 1; i <= n; i++) {
    const cx = Math.floor(sx + ((tx - sx) * i) / n), cy = Math.floor(sy + ((ty - sy) * i) / n);
    if (!isSolid(cx, cy) || !inside(cx, cy)) continue;
    p.hook = { x: cx, y: cy, hanging: false };
    p.climbing = false;
    p.vy = 0;
    return;
  }
  toast("Nothing to hook onto", x, y);
}

// The top of the hooked column, if it is close and has room to stand.
function ledgeTop(x, y) {
  let top = y;
  while (isSolid(x, top - 1) && y - top < 3) top--;
  if (isSolid(x, top - 1) || isSolid(x, top - 2)) return null;
  return top;
}

function updateHook(dt, input) {
  const p = player, h = p.hook;
  if (!isSolid(h.x, h.y) || input.jump || (h.hanging && input.dn)) {
    p.hook = null;
    if (input.jump) p.vy = -JUMP * 0.7;
    return;
  }
  p.fallFrom = null;
  if (h.hanging) { p.vx = 0; p.vy = 0; return; }
  const dx = h.x + 0.5 - (p.x + p.w / 2), dy = h.y + 0.5 - (p.y + p.h / 2);
  const d = Math.hypot(dx, dy);
  const ox = p.x, oy = p.y;
  moveX((dx / d) * HOOK_SPEED * dt);
  moveY((dy / d) * HOOK_SPEED * dt, true);
  const moved = Math.hypot(p.x - ox, p.y - oy);
  if (d > 1.2 && moved > HOOK_SPEED * dt * 0.3) return;
  // Arrived: climb onto the ledge if there is one, else hang there.
  const top = ledgeTop(h.x, h.y);
  const nx = h.x + 0.5 - p.w / 2, ny = top === null ? 0 : top - p.h;
  if (top !== null && !boxHitsSolid(nx, ny, nx + p.w, ny + p.h)) {
    p.x = nx; p.y = ny; p.vy = 0; p.hook = null; p.onGround = true;
  } else {
    h.hanging = true;
  }
}

// ---------- Balloon and helicopter ----------
// The vehicle reaches above and around the player; it must not pass through rock either.
function vehicleBox(type, x, y) {
  const p = player;
  return type === "balloon"
    ? [x - 0.65, y - 3.3, x + p.w + 0.65, y + p.h]
    : [x - 0.9, y - 0.9, x + p.w + 0.9, y + p.h];
}

function startRide(type) {
  const p = player;
  if (p.ride || inv[type] <= 0 || state !== "playing") return;
  if (type === "boat") { launchBoat(); return; }
  if (boxHitsSolid(...vehicleBox(type, p.x, p.y))) { toast("No room here", p.x, p.y - 0.5); return; }
  inv[type]--;
  invDirty = true;
  p.ride = { type, fuel: type === "balloon" ? BALLOON_FUEL : HELI_FUEL };
  p.hook = null;
  p.climbing = false;
  selected = null;
}

// The boat goes in next to you at the water's edge; you sit in it at the surface.
function launchBoat() {
  const p = player;
  const row = Math.floor(p.y + p.h + 0.05);
  const col = [0, p.face, -p.face].map((dx) => centerCol() + dx).find((c) => isWater(c, row));
  if (col === undefined) { toast("Launch it at the water's edge", p.x, p.y - 0.5); return; }
  p.x = col + 0.5 - p.w / 2;
  p.y = row + 0.35 - p.h;
  p.vx = p.vy = 0;
  inv.boat--;
  invDirty = true;
  p.ride = { type: "boat", fuel: Infinity };
  p.hook = null; p.climbing = false;
  selected = null;
}

// Is there water in this column at or below row y, before the ground?
function waterBelow(x, y) {
  for (; inside(x, y) && !isSolid(x, y); y++) if (isWater(x, y)) return true;
  return false;
}

// The boat rests on the water's surface and sinks with it when the lake drains; with no
// water left under it, it runs aground and you climb out.
function settleBoat(dt) {
  const p = player, col = centerCol();
  const row = Math.floor(p.y + p.h);
  if (isWater(col, row) && !isWater(col, row - 1)) { p.y = row + 0.35 - p.h; p.vy = 0; return; }
  if (isWater(col, row - 1)) { p.y = row - 1 + 0.35 - p.h; p.vy = 0; return; } // the water rose
  p.vy = Math.min(MAX_FALL, p.vy + GRAVITY * dt);
  moveY(p.vy * dt, true);
  const r2 = Math.floor(p.y + p.h);
  if (isWater(col, r2)) { p.y = r2 + 0.35 - p.h; p.vy = 0; return; }
  if (p.onGround) { endRide(); toast("The boat ran aground", p.x, p.y - 0.5); }
}

function rowBoat(input) {
  const p = player;
  if (input.jump) {
    if (!boxHitsSolid(p.x - 0.15, p.y, p.x + p.w + 0.15, p.y + p.h)) { toast("Row to the shore first", p.x, p.y - 0.5); return; }
    endRide(); p.vy = -JUMP; return;
  }
  const ox = p.x;
  p.vx = (input.right - input.left) * BOAT_SPEED;
  return ox;
}

function endRide() {
  if (!player.ride) return;
  if (player.ride.type === "boat") inv.boat++; // you pull it out of the water
  player.ride = null;
  invDirty = true;
}

function updateRide(dt, input) {
  const p = player, r = p.ride;
  if (r.type === "boat") {
    p.breath = Math.min(BREATH, p.breath + dt * 4);
    const ox = rowBoat(input);
    if (ox === undefined) return;
    moveX(p.vx * dt);
    if (!waterBelow(centerCol(), Math.floor(p.y + p.h))) p.x = ox; // never row out over dry land
    settleBoat(dt);
    return;
  }
  r.fuel = Math.max(0, r.fuel - dt);
  let vyTarget;
  if (r.type === "balloon") {
    if (input.jump) { endRide(); p.vy = -JUMP * 0.5; return; }
    vyTarget = r.fuel > 0 ? (input.dn ? 1.5 : -BALLOON_RISE) : 1.2;
    p.vx = (input.right - input.left) * BALLOON_SIDE;
    if (r.fuel > 0 && Math.random() < 0.5) spawnFlame(p.x + p.w / 2, p.y - 0.4);
  } else {
    const up = input.up || input.jumpHeld;
    vyTarget = r.fuel > 0 ? (up ? -HELI_UP : input.dn ? HELI_DOWN : 0.3) : 2.5;
    p.vx = (input.right - input.left) * HELI_SIDE;
  }
  p.vy += (vyTarget - p.vy) * Math.min(1, dt * 4);

  const ox = p.x;
  moveX(p.vx * dt);
  if (boxHitsSolid(...vehicleBox(r.type, p.x, p.y))) p.x = ox;
  const oy = p.y;
  moveY(p.vy * dt, true);
  if (boxHitsSolid(...vehicleBox(r.type, p.x, p.y))) { p.y = oy; p.vy = 0; }
  // A balloon that has burnt out ends its trip when it lands.
  if (r.type === "balloon" && r.fuel <= 0 && p.onGround) endRide();
}

// ---------- Mining and placing ----------
function aimCell() {
  return { x: Math.floor(aim.x / T + camX), y: Math.floor(aim.y / T + camTop) };
}

function inReach(x, y, reach = REACH) {
  const px = player.x + player.w / 2, py = player.y + player.h * 0.35;
  return Math.hypot(x + 0.5 - px, y + 0.5 - py) <= reach;
}

function canMine(x, y) {
  const def = CELL[get(x, y)];
  return def && def.hard !== undefined && inReach(x, y, MINE_REACH);
}

function updateMining(dt) {
  if (!aim.held) { mining = null; return; }
  const { x, y } = aimCell();
  if (!canMine(x, y)) { mining = null; return; }
  if (!mining || mining.x !== x || mining.y !== y) mining = { x, y, progress: 0 };
  const def = CELL[get(x, y)];
  mining.progress += dt / def.hard;
  if (Math.random() < 0.25) spawnDebris(x, y, def.color, 1);
  if (mining.progress < 1) return;
  breakCell(x, y);
  mining = null;
}

function breakCell(x, y) {
  const def = CELL[get(x, y)];
  set(x, y, C.AIR);
  spawnDebris(x, y, def.color, 10);
  if (def.drop && (def.chance === undefined || Math.random() < def.chance)) give(def.drop, 1, x, y);
  // Things standing on the cell lose their footing.
  const above = get(x, y - 1);
  if (above === C.BUSH || CELL[above]?.crate) breakCell(x, y - 1);
  if (def === CELL[C.WOOD] && above === C.WOOD) fellTree(x, y - 1);
}

// Cutting a trunk brings the tree down: the wood above drops, and the leaves no other trunk
// holds fall with it. Mining only reaches the cells around you, so the top would be lost otherwise.
const CANOPY = 2; // how far leaves spread from a trunk (addTree)
function fellTree(x, y) {
  let top = y;
  for (; get(x, top) === C.WOOD; top--) {
    set(x, top, C.AIR);
    spawnDebris(x, top, CELL[C.WOOD].color, 6);
    give("wood", 1, x, top);
  }
  top++;
  for (let yy = top - CANOPY; yy <= top + CANOPY + 1; yy++)
    for (let xx = x - CANOPY; xx <= x + CANOPY; xx++)
      if (get(xx, yy) === C.LEAVES && !nearTrunk(xx, yy)) breakCell(xx, yy);
}
function nearTrunk(x, y) {
  for (let dy = -CANOPY; dy <= CANOPY; dy++)
    for (let dx = -CANOPY; dx <= CANOPY; dx++) if (get(x + dx, y + dy) === C.WOOD) return true;
  return false;
}

function placeItem(cell) {
  const item = ITEMS[selected]?.use === "place" ? selected : inv.ladder > 0 ? "ladder" : inv.pad > 0 ? "pad" : "ladder";
  if (item === "pad") placePad(cell); else placeLadder(cell);
  return item;
}

function updateBuilding(dt) {
  if (!building || (building.wait -= dt) > 0) return;
  building.wait = BUILD_EVERY;
  const aimed = aimCell();
  const up = building.last && { x: building.last.x, y: building.last.y - 1 };
  const spot = [aimed, up].find((c) => c && !ladderProblem(c.x, c.y));
  if (!spot) return; // quietly wait: climb closer, or drag to a new spot
  placeLadder(spot, true);
  building.last = spot;
}

// Above island 3 the wind takes ladders: each island needs a new idea from here on.
const LADDER_CEILING = L3.top;
// A ladder leans on rock beside it or stands on or hangs from another ladder; ladders
// chained sideways would bridge the lake.
const anchoredAt = (x, y) =>
  [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => isSolid(x + dx, y + dy)) || isLadder(x, y + 1) || isLadder(x, y - 1);

// Why a ladder can't go here, or null if it can. Every refusal is shown, so a tap never does nothing.
function ladderProblem(x, y) {
  if (player.ride) return "Get out first";
  if (inv.ladder <= 0) return "Craft ladders first";
  if (!isOpen(x, y)) return "Something is in the way";
  if (y < LADDER_CEILING) return "Too windy up here. Ladders blow away";
  if (!inReach(x, y)) return "Too far away. Climb closer";
  if (!anchoredAt(x, y)) return "A ladder needs something to hold on to";
  return null;
}

function placeLadder({ x, y }, quiet = false) {
  if (state !== "playing") return;
  const problem = ladderProblem(x, y);
  if (problem) { if (!quiet) toast(problem, x, y); return; }
  set(x, y, C.LADDER);
  inv.ladder--;
  invDirty = true;
}

function placePad({ x, y }) {
  if (state !== "playing" || player.ride) return;
  if (!isOpen(x, y)) return;
  if (!inReach(x, y)) { toast("Too far away", x, y); return; }
  if (!isSolid(x, y + 1)) { toast("A bounce pad goes on the ground", x, y); return; }
  set(x, y, C.PAD);
  inv.pad--;
  if (inv.pad <= 0 && selected === "pad") selected = null;
  invDirty = true;
}

function give(item, n, x, y) {
  inv[item] += n;
  invDirty = true;
  toast(`+${n} ${ITEMS[item].label.toLowerCase()}`, x, y);
}

// Better, more technical things unlock as you climb higher.
const highestLevel = () => Math.max(0, ...seenLevels);
const unlocked = (r) => highestLevel() >= r.unlock;

const hasAll = (r) => Object.entries(r.needs).every(([k, n]) => inv[k] >= n);
const SHIP_RECIPE = RECIPES.find((r) => r.id === "ship");

function canCraft(r) {
  if (!unlocked(r) || r === SHIP_RECIPE) return false; // the ship is fixed at the ship
  if (r.gear && player.gear[r.gear]) return false;
  return Object.entries(r.needs).every(([k, n]) => inv[k] >= n);
}

function craft(r) {
  if (!canCraft(r) || state !== "playing") return;
  for (const [k, n] of Object.entries(r.needs)) inv[k] -= n;
  for (const [k, n] of Object.entries(r.gives ?? {})) inv[k] += n;
  if (r.gear) {
    player.gear[r.gear] = true;
    if (r.gear === "jetpack") player.fuel = ROCKET_FUEL;
    if (r.gear === "hook") selected = "hook";
  }
  if (r.id === "ladder" && !selected) selected = "ladder";
  if (r.id === "pad") selected = "pad";
  toast(`${r.name} ready`, player.x, player.y - 0.5);
  invDirty = true;
}

// ---------- Island hints ----------
function checkLevel() {
  const p = player;
  if (!p.onGround) return;
  const feet = p.y + p.h, mid = p.x + p.w / 2;
  LEVELS.forEach((lv, i) => {
    if (seenLevels.has(i) || Math.abs(feet - lv.top) > 0.05) return;
    if (mid < lv.cx - lv.hw || mid > lv.cx + lv.hw + 1) return;
    seenLevels.add(i);
    p.hearts = MAX_HEARTS; // a new island is a safe place to catch your breath
    const fresh = RECIPES.some((r) => r.unlock === i && r.group === "gear");
    showHint(fresh ? `${lv.hint} Something new to craft in the backpack.` : lv.hint);
    invDirty = true;
  });
}

const hintEl = document.getElementById("hint");
function showHint(text) {
  hintEl.textContent = text;
  hintEl.hidden = !text;
  hintTimer = text ? HINT_SECONDS : 0;
}

// ---------- Particles and toasts ----------
function spawnDebris(x, y, color, n) {
  for (let i = 0; i < n; i++)
    particles.push({
      x: x + Math.random(), y: y + Math.random(), vx: (Math.random() - 0.5) * 6, vy: -Math.random() * 6,
      life: 0.5 + Math.random() * 0.4, color, size: 3, gravity: true,
    });
}

function spawnFlame(x, y) {
  particles.push({
    x: x + (Math.random() - 0.5) * 0.3, y, vx: (Math.random() - 0.5) * 1.5, vy: 4 + Math.random() * 3,
    life: 0.35, color: Math.random() < 0.5 ? "#ffb35c" : "#ffe08a", size: 4, gravity: false,
  });
}

function toast(text, x, y) {
  toasts.push({ text, x, y, life: 1.4 });
}

function updateEffects(dt) {
  for (const p of particles) {
    p.life -= dt;
    if (p.gravity) p.vy += GRAVITY * 0.6 * dt;
    p.x += p.vx * dt; p.y += p.vy * dt;
  }
  particles = particles.filter((p) => p.life > 0);
  for (const t of toasts) { t.life -= dt; t.y -= dt * 0.8; }
  toasts = toasts.filter((t) => t.life > 0);
  if (hintTimer > 0 && (hintTimer -= dt) <= 0) hintEl.hidden = true;
}

// ---------- The view ----------
// Narrow screens follow the player sideways; wide screens centre the world.
function targetCamX() {
  if (viewW >= W) return -(viewW - W) / 2;
  const want = player.x + player.w / 2 - viewW / 2;
  return Math.max(0, Math.min(W - viewW, want));
}

function updateCamera(dt) {
  if (shipFound) { // follow the player both ways, with room to see where you land
    const want = Math.max(0, Math.min(H - VIEW_H, player.y - VIEW_H * 0.35));
    camTop += (want - camTop) * Math.min(1, dt * 6);
    camX += (targetCamX() - camX) * Math.min(1, dt * 8);
    return;
  }
  if (AUTO_RISE > 0 && elapsed > AUTO_RISE_DELAY) camTop -= AUTO_RISE * dt;
  // The view only ever moves up.
  camTop = Math.max(0, Math.min(camTop, player.y - FOLLOW_TOP));
  camX += (targetCamX() - camX) * Math.min(1, dt * 8);
  if (player.y + player.h / 2 > camTop + VIEW_H) lose();
}

// ---------- Game flow ----------
const overlay = document.getElementById("overlay");
function showOverlay(title, text, hint) {
  document.getElementById("overlay-title").textContent = title;
  document.getElementById("overlay-text").textContent = text;
  document.getElementById("overlay-hint").textContent = hint;
  overlay.hidden = false;
}

function start() { state = "playing"; overlay.hidden = true; }
function lose(title = "Left behind", text = "You fell out of the view. The way up only goes up.") {
  state = "dead";
  showOverlay(title, text, isTouch ? "Tap to try again" : "Press R or click to try again");
}
function win() {
  state = "won";
  showOverlay("Lift-off!", `You fixed your ship and left the planet. Time ${formatTime(elapsed)}.`, isTouch ? "Tap to play again" : "Press R or click to play again");
}

// At the ship: with every part it flies you home; without, it only says something is missing,
// and from then on the view follows you back down to look for it.
function reachShip() {
  if (launchT !== null) return;
  if (hasAll(SHIP_RECIPE)) { launch(); return; }
  if (shipFound) return;
  shipFound = true;
  // Don't name what is missing: finding out is part of the game.
  showHint("Your ship won't start. It is missing something.");
  hintTimer = HINT_SECONDS * 2;
}

function launch() {
  const p = player;
  for (const k of Object.keys(SHIP_RECIPE.needs)) inv[k] -= 1;
  p.ride = null; p.hook = null;
  launchT = 0;
  state = "launching";
  invDirty = true;
  showHint("");
}

// Lift-off: the ship rises out of view, then the win screen.
function updateLaunch(dt) {
  launchT += dt;
  if (launchT > 0.6) spawnDebris(3.2 + Math.random() * 0.6, SUMMIT.top - 1 - launchOffset(), "#ffb347", 2);
  if (launchT >= LAUNCH_TIME) win();
}
const launchOffset = () => (launchT === null || launchT < 0.6 ? 0 : (launchT - 0.6) ** 2 * 3); // rows risen: slow enough to watch it go

const formatTime = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

// ---------- Gear bar and backpack sheet ----------
// Rows are built once and updated in place: rebuilding them on every change replaced a
// button between press and release, and the click was lost.
const gearEl = document.getElementById("gear");
const gearEmpty = document.getElementById("gear-empty");
const craftBtn = document.getElementById("btn-craft");
const matRows = new Map();
const recipeRows = new Map();
let slotKeys = [];
let slotSignature = "";
const slotEls = new Map();

function buildSheet() {
  const mats = document.getElementById("mats");
  for (const k of MATERIALS) {
    const li = document.createElement("li");
    const sw = document.createElement("span"); sw.className = "swatch"; sw.style.background = ITEMS[k].color;
    const label = document.createElement("span"); label.className = "label"; label.textContent = ITEMS[k].label;
    const count = document.createElement("span"); count.className = "count";
    li.append(sw, label, count);
    mats.append(li);
    matRows.set(k, { li, count });
  }
  for (const r of RECIPES) {
    const box = document.createElement("div"); box.className = "recipe";
    const name = document.createElement("div"); name.className = "name"; name.textContent = r.name;
    const needs = document.createElement("div"); needs.className = "needs";
    const parts = Object.keys(r.needs).map((k, i) => {
      if (i) needs.append(" · ");
      const b = document.createElement("b");
      needs.append(b);
      return [k, b];
    });
    const btn = document.createElement("button");
    holdToRepeat(btn, () => craft(r));
    box.append(name, needs, btn);
    if (r.hint) { const hint = document.createElement("div"); hint.className = "hint"; hint.textContent = r.hint; box.append(hint); }
    document.getElementById(`recipes-${r.group}`).append(box);
    recipeRows.set(r, { box, parts, btn });
  }
}

const REPEAT_DELAY = 400; // ms a press is held before it starts repeating
const REPEAT_EVERY = 160;

// Press to run once; hold to keep running. Keyboard and script clicks (detail 0) run once.
function holdToRepeat(btn, run) {
  let timer = null;
  const stop = () => { clearTimeout(timer); timer = null; };
  const tick = () => { if (btn.disabled) { stop(); return; } run(); timer = setTimeout(tick, REPEAT_EVERY); };
  btn.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || btn.disabled) return;
    e.preventDefault();
    run();
    timer = setTimeout(tick, REPEAT_DELAY);
  });
  for (const ev of ["pointerup", "pointerleave", "pointercancel"]) btn.addEventListener(ev, stop);
  btn.addEventListener("click", (e) => { if (e.detail === 0) run(); });
}

function missingText(r) {
  const miss = Object.entries(r.needs).filter(([k, n]) => inv[k] < n)
    .map(([k, n]) => `${n - inv[k]} ${ITEMS[k].label.toLowerCase()}`);
  return `Need ${miss.join(", ")}`;
}

// Gear shown in the bar: what you can place, aim or ride.
function visibleSlots() {
  const keys = [];
  if (inv.ladder > 0) keys.push("ladder");
  if (inv.pad > 0) keys.push("pad");
  if (player.gear.hook) keys.push("hook");
  if (inv.balloon > 0 || player.ride?.type === "balloon") keys.push("balloon");
  if (inv.heli > 0 || player.ride?.type === "heli") keys.push("heli");
  if (inv.boat > 0 || player.ride?.type === "boat") keys.push("boat");
  return keys;
}

const SLOT_INFO = { hook: { label: "Grappling hook", icon: "🪝" } };
const slotInfo = (k) => SLOT_INFO[k] ?? ITEMS[k];

function useSlot(k) {
  if (state !== "playing") return;
  if (ITEMS[k]?.use === "ride") {
    if (player.ride?.type === k) endRide(); else startRide(k);
  } else {
    selected = selected === k ? null : k;
  }
  invDirty = true;
}

function renderBar() {
  if (selected && !visibleSlots().includes(selected)) selected = null;
  slotKeys = visibleSlots();
  const sig = slotKeys.join();
  if (sig !== slotSignature) {
    slotSignature = sig;
    for (const el of slotEls.values()) el.remove();
    slotEls.clear();
    for (const k of slotKeys) {
      const btn = document.createElement("button");
      btn.className = "slot";
      btn.textContent = slotInfo(k).icon;
      const count = document.createElement("span"); count.className = "count";
      btn.append(count);
      btn.addEventListener("click", () => useSlot(k));
      gearEl.append(btn);
      slotEls.set(k, btn);
    }
  }
  gearEmpty.hidden = slotKeys.length > 0;
  for (const [k, btn] of slotEls) {
    const riding = player.ride?.type === k;
    btn.toggleAttribute("data-selected", selected === k || riding);
    btn.querySelector(".count").textContent = riding ? "exit" : k === "hook" ? "" : inv[k];
    btn.setAttribute("aria-label", riding ? `Get out of the ${slotInfo(k).label.toLowerCase()}` : slotInfo(k).label);
  }
}

function renderSheet() {
  for (const [k, { li, count }] of matRows) {
    li.toggleAttribute("data-empty", !inv[k]);
    count.textContent = inv[k];
  }
  craftBtn.toggleAttribute("data-ready", RECIPES.some((r) => r.group !== "parts" && canCraft(r)));
  for (const [r, { box, parts, btn }] of recipeRows) {
    box.toggleAttribute("data-locked", !unlocked(r));
    for (const [k, b] of parts) {
      const n = r.needs[k];
      b.toggleAttribute("data-ok", inv[k] >= n);
      b.textContent = `${Math.min(inv[k], n)}/${n} ${ITEMS[k].label.toLowerCase()}`;
    }
    const owned = r.gear && player.gear[r.gear];
    btn.disabled = !canCraft(r);
    btn.textContent = !unlocked(r) ? `Unlocks on ${LEVELS[r.unlock].name.toLowerCase()}`
      : r === SHIP_RECIPE ? (hasAll(r) ? "Take them to the ship" : missingText(r))
      : owned ? "You have it" : canCraft(r) ? "Craft" : missingText(r);
  }
}
buildSheet();

const hudHeight = document.getElementById("hud-height");
const hudTime = document.getElementById("hud-time");
const hudFuel = document.getElementById("hud-fuel");
const hudFuelIcon = document.getElementById("hud-fuel-icon");
const hudFuelBar = document.getElementById("hud-fuel-bar");

const hudHearts = document.getElementById("hud-hearts");
const hitBtn = document.getElementById("btn-hit");
function renderHud() {
  const p = player;
  hudHearts.textContent = "❤".repeat(Math.max(0, p.hearts)) + "♡".repeat(Math.max(0, MAX_HEARTS - p.hearts));
  hitBtn.hidden = !weaponDamage();
  hudHeight.textContent = `${Math.max(0, Math.round(GROUND - (p.y + p.h)))} m`;
  hudTime.textContent = formatTime(elapsed);
  let fuel = null;
  if (p.ride?.type === "boat") fuel = null;
  else if (p.breath < BREATH) fuel = ["🫧", p.breath / BREATH];
  else if (p.ride) fuel = [p.ride.type === "balloon" ? "🔥" : "⛽", p.ride.fuel / (p.ride.type === "balloon" ? BALLOON_FUEL : HELI_FUEL)];
  else if (p.gear.jetpack) fuel = ["🚀", p.fuel / ROCKET_FUEL];
  hudFuel.hidden = !fuel;
  if (fuel) { hudFuelIcon.textContent = fuel[0]; hudFuelBar.style.transform = `scaleX(${Math.max(0, fuel[1])})`; }
}

// ---------- Drawing ----------
const farIslands = (() => {
  const rng = mulberry32(7);
  return Array.from({ length: 30 }, () => ({
    x: rng() * W * T * 1.5, y: rng() * (VIEW_H * T + H * T * 0.4) - 100,
    w: 30 + rng() * 70, depth: 0.15 + rng() * 0.25,
  }));
})();
const clouds = (() => {
  const rng = mulberry32(99);
  return Array.from({ length: 20 }, () => ({ x: rng() * W * T, y: rng() * (VIEW_H * T + H * T * 0.2), w: 60 + rng() * 90, speed: 4 + rng() * 8 }));
})();

function lerpColor(a, b, t) {
  const pa = a.match(/\w\w/g).map((h) => parseInt(h, 16));
  const pb = b.match(/\w\w/g).map((h) => parseInt(h, 16));
  return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * t)).join(",")})`;
}

function drawSky(now) {
  const t = 1 - camTop / (H - VIEW_H); // 0 at the ground, 1 at the top
  const g = ctx.createLinearGradient(0, 0, 0, VH_PX);
  g.addColorStop(0, lerpColor("#6fa8dc", "#1e2a5e", t));
  g.addColorStop(1, lerpColor("#cdeef2", "#8a7fd0", t));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VW_PX, VH_PX);

  if (t > 0.6) { // stars near the top
    ctx.fillStyle = `rgba(255,255,255,${(t - 0.6) * 1.5})`;
    for (let i = 0; i < 40; i++) ctx.fillRect((i * 97) % VW_PX, (i * 53 + camTop * 2) % VH_PX, 2, 2);
  }

  for (const c of clouds) {
    const y = c.y - camTop * T * 0.2;
    if (y < -60 || y > VH_PX + 60) continue;
    const x = ((c.x + now * 0.001 * c.speed) % (VW_PX + 200)) - 100;
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    ctx.beginPath();
    ctx.ellipse(x, y, c.w / 2, 10, 0, 0, Math.PI * 2);
    ctx.ellipse(x + c.w * 0.2, y - 7, c.w / 3, 10, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  for (const f of farIslands) {
    const y = f.y - camTop * T * f.depth;
    if (y < -80 || y > VH_PX + 20) continue;
    const fx = f.x - (camX + W) * T * f.depth;
    ctx.fillStyle = `rgba(60, 90, 130, ${0.15 + f.depth * 0.5})`;
    ctx.beginPath();
    ctx.moveTo(fx - f.w / 2, y);
    ctx.lineTo(fx + f.w / 2, y);
    ctx.lineTo(fx + f.w * 0.25, y + f.w * 0.35);
    ctx.lineTo(fx + f.w * 0.05, y + f.w * 0.75);
    ctx.lineTo(fx - f.w * 0.2, y + f.w * 0.4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = `rgba(90, 150, 110, ${0.15 + f.depth * 0.5})`;
    ctx.fillRect(fx - f.w / 2, y - 3, f.w, 4);
  }
}

function drawStoneBase(px, py, s) {
  ctx.fillStyle = CELL[C.STONE].color;
  ctx.fillRect(px, py, T, T);
  ctx.fillStyle = "rgba(0,0,0,0.18)";
  ctx.fillRect(px + 3 + s * 10, py + 4 + s * 6, 5, 3);
  ctx.fillRect(px + 14 - s * 6, py + 15, 4, 3);
}

function drawCell(c, x, y, px, py, now) {
  const s = shade[y * W + x];
  const def = CELL[c];
  if (def.crate) { drawCrate(def.crate, px, py); return; }
  if (def.buried) { drawBuried(x, y, px, py, s, now); return; }
  switch (c) {
    case C.GRASS:
    case C.DIRT:
    case C.STONE:
    case C.IRON:
    case C.CRYSTAL:
      drawTerrain(c, x, y, px, py, s, now);
      return;
    case C.WOOD: {
      const top = get(x, y - 1) !== C.WOOD, foot = isSolid(x, y + 1);
      ctx.fillStyle = "#8a5a2e";
      ctx.beginPath();
      ctx.roundRect(px + 5, py, T - 10, T, [top ? 5 : 0, top ? 5 : 0, 0, 0]);
      if (foot) ctx.roundRect(px + 2, py + T - 6, T - 4, 6, [4, 4, 0, 0]); // roots
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.12)";
      ctx.fillRect(px + 7, py, 2, T);
      ctx.fillStyle = "rgba(0,0,0,0.18)";
      ctx.beginPath(); ctx.roundRect(px + 13, py + 3 + s * 6, 2, 9, 1); ctx.fill();
      break;
    }
    case C.LEAVES: // drawn after everything else, in front of the trunks
      break;
    case C.BUSH:
      ctx.fillStyle = "#5fb04f";
      ctx.beginPath();
      ctx.ellipse(px + 7, py + T - 6, 6, 6, 0, 0, Math.PI * 2);
      ctx.ellipse(px + 16, py + T - 7, 7, 7, 0, 0, Math.PI * 2);
      ctx.ellipse(px + 12, py + T - 11, 6, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#e8f0a0";
      ctx.fillRect(px + 10, py + T - 13, 2, 2);
      break;
    case C.VINE: {
      ctx.strokeStyle = "#4f9f45";
      ctx.lineWidth = 3;
      ctx.beginPath();
      const sway = Math.sin(now / 900 + x) * 2;
      ctx.moveTo(px + 12, py);
      ctx.quadraticCurveTo(px + 12 + sway * 2, py + 12, px + 12 + sway, py + T);
      ctx.stroke();
      ctx.fillStyle = "#62b856";
      ctx.fillRect(px + 13 + sway, py + 8, 4, 3);
      break;
    }
    case C.LADDER:
    case C.FIXED_LADDER:
      ctx.fillStyle = def.color;
      ctx.beginPath();
      ctx.roundRect(px + 4, py, 3.5, T, 2); ctx.roundRect(px + T - 7.5, py, 3.5, T, 2);
      for (let r = 4; r < T; r += 8) ctx.roundRect(px + 5, py + r, T - 10, 3, 1.5);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.18)";
      ctx.fillRect(px + 4.5, py, 1, T); ctx.fillRect(px + T - 7, py, 1, T);
      break;
    case C.PAD:
      ctx.fillStyle = "#59606e";
      ctx.fillRect(px + 2, py + T - 5, T - 4, 5);
      ctx.strokeStyle = "#b8c0cc";
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < 4; i++) { ctx.moveTo(px + 6, py + 18 - i * 3); ctx.lineTo(px + T - 6, py + 16 - i * 3); }
      ctx.stroke();
      ctx.fillStyle = def.color;
      ctx.fillRect(px + 1, py + 4, T - 2, 4);
      break;
    case C.WIND: {
      ctx.fillStyle = "rgba(255,255,255,0.07)";
      ctx.fillRect(px, py, T, T);
      ctx.strokeStyle = "rgba(255,255,255,0.45)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = 0; i < 2; i++) {
        const off = (now / 12 + s * 40 + i * 12) % T;
        const lx = px + 5 + i * 12 + Math.sin(now / 300 + y + i) * 2;
        ctx.moveTo(lx, py + T - off);
        ctx.lineTo(lx, py + T - off - 7);
      }
      ctx.stroke();
      break;
    }
    case C.SHIP:
      drawShip(px, py, now);
      break;
  }
}

const ROUND = 9; // corner radius where terrain meets open air on two sides

// Solid ground: rounded where it is exposed, with soft light from above and pebbles inside.
function drawTerrain(c, x, y, px, py, s, now) {
  const open = (dx, dy) => !isSolid(x + dx, y + dy);
  const up = open(0, -1), dn = open(0, 1), lf = open(-1, 0), rt = open(1, 0);
  const rad = [up && lf ? ROUND : 0, up && rt ? ROUND : 0, dn && rt ? ROUND : 0, dn && lf ? ROUND : 0];
  const stony = c === C.STONE || c === C.IRON || c === C.CRYSTAL;
  ctx.save();
  // Half a pixel of overlap toward solid neighbours hides the seams between cells.
  const x0 = px - (lf ? 0 : 0.5), y0 = py - (up ? 0 : 0.5), x1 = px + T + (rt ? 0 : 0.5), y1 = py + T + (dn ? 0 : 0.5);
  ctx.beginPath();
  ctx.roundRect(x0, y0, x1 - x0, y1 - y0, rad);
  ctx.clip();
  ctx.fillStyle = stony ? "#6f7890" : "#80573a";
  ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  // pebbles
  ctx.fillStyle = stony ? "rgba(0,0,0,0.16)" : "rgba(0,0,0,0.14)";
  ctx.beginPath();
  ctx.ellipse(px + 6 + s * 10, py + 9 + s * 6, stony ? 4 : 2.5, stony ? 2.5 : 2, 0, 0, Math.PI * 2);
  ctx.ellipse(px + 17 - s * 6, py + 17, stony ? 3 : 2, 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.08)";
  ctx.beginPath(); ctx.ellipse(px + 15 - s * 8, py + 6 + s * 4, 2.5, 1.5, 0, 0, Math.PI * 2); ctx.fill();
  if (c === C.IRON) {
    for (const [ox, oy, r] of [[7, 8, 3], [16, 13, 3.5], [10, 18, 2.5]]) {
      ctx.fillStyle = "#c98a4b";
      ctx.beginPath(); ctx.arc(px + ox, py + oy, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#f0c08a";
      ctx.beginPath(); ctx.arc(px + ox - 1, py + oy - 1, r * 0.4, 0, Math.PI * 2); ctx.fill();
    }
  }
  if (c === C.CRYSTAL) {
    const glow = 0.6 + Math.sin(now / 400 + s * 6) * 0.2;
    ctx.fillStyle = `rgba(126,232,240,${glow})`;
    ctx.beginPath();
    ctx.moveTo(px + 12, py + 3); ctx.lineTo(px + 19, py + 12); ctx.lineTo(px + 12, py + 21); ctx.lineTo(px + 5, py + 12);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.6)";
    ctx.beginPath(); ctx.moveTo(px + 12, py + 5); ctx.lineTo(px + 15, py + 11); ctx.lineTo(px + 12, py + 11); ctx.closePath(); ctx.fill();
  }
  if (c === C.GRASS) { // a soft green cap with a wavy lower edge
    ctx.fillStyle = "#5cae4a";
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px + T, py);
    ctx.lineTo(px + T, py + 6);
    for (let i = 3; i >= 0; i--) ctx.arc(px + i * 6 + 3, py + 6, 3, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#86d06a";
    ctx.fillRect(px, py, T, 2.5);
  }
  // soft light from above and shade below
  if (up && c !== C.GRASS) { ctx.fillStyle = "rgba(255,255,255,0.12)"; ctx.fillRect(px, py, T, 3); }
  ctx.fillStyle = "rgba(0,0,0,0.22)";
  if (dn) ctx.fillRect(px, py + T - 5, T, 5);
  ctx.fillStyle = "rgba(0,0,0,0.1)";
  if (lf) ctx.fillRect(px, py, 3, T);
  if (rt) ctx.fillRect(px + T - 3, py, 3, T);
  ctx.restore();
  if (c === C.GRASS && up) { // tufts
    ctx.fillStyle = "#79c860";
    for (let i = 0; i < 3; i++) {
      const tx = px + 4 + i * 8 + s * 3;
      ctx.beginPath(); ctx.ellipse(tx, py, 2, 3.5, 0, Math.PI, 0); ctx.fill();
    }
  }
}

// Leaves are drawn as overlapping round clumps: a dark pass for all of them, then light tops.
function drawLeaf(x, y, px, py, s, now, pass) {
  const sway = Math.sin(now / 1200 + x * 0.7) * 1.2;
  // Each clump sits a little off-centre and varies in size, so a canopy reads as one bushy mass.
  const s2 = shade[((y * 7 + x * 13) % H) * W + ((x * 5 + y) % W)];
  const cx = px + T / 2 + sway + (s - 0.5) * 7, cy = py + T / 2 + (s2 - 0.5) * 6;
  if (pass === 0) {
    ctx.fillStyle = s2 > 0.5 ? "#3a8636" : "#367f33";
    ctx.beginPath(); ctx.arc(cx, cy, T * (0.6 + s2 * 0.18), 0, Math.PI * 2); ctx.fill();
    return;
  }
  if (get(x, y - 1) === C.LEAVES) return;
  ctx.fillStyle = "#58ad4b";
  ctx.beginPath(); ctx.arc(cx - 2 + s * 3, cy - 4, T * 0.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.12)";
  ctx.beginPath(); ctx.arc(cx - 4 + s * 3, cy - 7, T * 0.16, 0, Math.PI * 2); ctx.fill();
}

// Drawn as the dirt or rock around it, with a faint glint every few seconds.
function drawBuried(x, y, px, py, s, now) {
  const earthy = [[0, -1], [-1, 0], [1, 0], [0, 1]].some(([dx, dy]) => [C.GRASS, C.DIRT].includes(get(x + dx, y + dy)));
  drawCell(earthy ? C.DIRT : C.STONE, x, y, px, py, now);
  const t = (now / 1000 + s * GLINT_EVERY) % GLINT_EVERY;
  if (t > GLINT_TIME) return;
  const a = Math.sin((t / GLINT_TIME) * Math.PI) * 0.6;
  const gx = px + 7 + s * 10, gy = py + 7 + s * 8;
  ctx.fillStyle = `rgba(255,250,220,${a})`;
  ctx.fillRect(gx - 0.75, gy - 3, 1.5, 6);
  ctx.fillRect(gx - 3, gy - 0.75, 6, 1.5);
}

function drawCrate(icon, px, py) {
  ctx.fillStyle = "#a57442";
  ctx.beginPath(); ctx.roundRect(px + 1, py + 3, T - 2, T - 3, 4); ctx.fill();
  ctx.strokeStyle = "#6e4a26";
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(px + 2.5, py + 4.5, T - 5, T - 6, 3); ctx.stroke();
  ctx.font = "14px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(icon, px + T / 2, py + T / 2 + 2);
  ctx.textBaseline = "alphabetic";
}

function drawWorld(now) {
  const r0 = Math.max(0, Math.floor(camTop) - 1);
  const r1 = Math.min(H - 1, Math.floor(camTop + VIEW_H) + 1);
  const off = camTop * T;
  const c0 = Math.max(0, Math.floor(camX)), c1 = Math.min(W - 1, Math.ceil(camX + viewW));
  for (let y = r0; y <= r1; y++)
    for (let x = c0; x <= c1; x++) {
      const c = get(x, y);
      if (c !== C.AIR) drawCell(c, x, y, x * T, Math.round(y * T - off), now);
    }
  for (const pass of [0, 1])
    for (let y = r0; y <= r1; y++)
      for (let x = c0; x <= c1; x++)
        if (get(x, y) === C.LEAVES) drawLeaf(x, y, x * T, Math.round(y * T - off), shade[y * W + x], now, pass);
  // Mist beyond the edges of the world on wide screens.
  ctx.fillStyle = "rgba(15,23,36,0.55)";
  if (camX < 0) ctx.fillRect(camX * T, 0, -camX * T, VH_PX);
  if (camX + viewW > W) ctx.fillRect(W * T, 0, (camX + viewW - W) * T, VH_PX);
}

function drawTarget() {
  if (state !== "playing") return;
  const off = camTop * T;
  if (selected === "hook") { // the hook's range
    ctx.strokeStyle = "rgba(255,255,255,0.18)";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.arc((player.x + player.w / 2) * T, (player.y + player.h * 0.35) * T - off, HOOK_RANGE * T, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  if (!aim.visible) return;
  const { x, y } = aimCell();
  if (!inside(x, y)) return;
  const px = x * T, py = Math.round(y * T - off);
  if (mining && mining.x === x && mining.y === y) {
    ctx.fillStyle = `rgba(0,0,0,${mining.progress * 0.45})`;
    ctx.fillRect(px, py, T, T);
    ctx.strokeStyle = "rgba(0,0,0,0.6)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    const p = mining.progress;
    ctx.moveTo(px + 12, py + 12); ctx.lineTo(px + 12 - 10 * p, py + 12 - 9 * p);
    ctx.moveTo(px + 12, py + 12); ctx.lineTo(px + 12 + 9 * p, py + 12 + 3 * p);
    ctx.moveTo(px + 12, py + 12); ctx.lineTo(px + 12 + 2 * p, py + 12 + 10 * p);
    ctx.stroke();
  }
  if (selected === "ladder" && isOpen(x, y) && !ladderProblem(x, y)) {
    ctx.globalAlpha = 0.45;
    drawCell(C.LADDER, x, y, px, py, 0);
    ctx.globalAlpha = 1;
  }
  const active = selected === "hook" ? isSolid(x, y) : (canMine(x, y) || (inReach(x, y) && isOpen(x, y)));
  ctx.strokeStyle = active ? "rgba(255,255,255,0.85)" : "rgba(255,255,255,0.2)";
  ctx.lineWidth = 2;
  ctx.strokeRect(px + 1, py + 1, T - 2, T - 2);
}

function drawPlayer(now) {
  const p = player;
  if (launchT !== null) return; // aboard the ship
  if (p.hurtT > 0 && Math.floor(now / 80) % 2) return; // blink after a hit
  const px = p.x * T, py = p.y * T - camTop * T, w = p.w * T, h = p.h * T;
  if (p.hook) { // rope
    ctx.strokeStyle = "#d9c6a0";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px + w / 2, py + h * 0.35);
    ctx.lineTo((p.hook.x + 0.5) * T, (p.hook.y + 0.5) * T - camTop * T);
    ctx.stroke();
  }
  if (p.ride?.type === "balloon") drawBalloon(px, py, w, h);
  if (p.gliding) {
    ctx.fillStyle = "#e6dcc8";
    ctx.beginPath();
    ctx.moveTo(px + w / 2, py - 10);
    ctx.lineTo(px - 22, py - 2);
    ctx.lineTo(px + w + 22, py - 2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#8a5a2e";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(px + w / 2, py - 8); ctx.lineTo(px + w / 2, py + 6); ctx.stroke();
  }
  if (p.gear.jetpack) {
    ctx.fillStyle = "#8d96a8";
    const bx = p.face > 0 ? px - 5 : px + w - 3;
    ctx.fillRect(bx, py + h * 0.3, 8, h * 0.35);
    ctx.fillStyle = "#5a6275";
    ctx.fillRect(bx + 1, py + h * 0.62, 6, 4);
  }
  const walk = p.onGround && p.vx ? Math.sin(now / 80) * 3 : 0;
  const rr = (x, y, ww, hh, r, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(x, y, ww, hh, r); ctx.fill(); };
  ctx.fillStyle = "rgba(0,0,0,0.18)"; // shadow at the feet
  if (p.onGround) { ctx.beginPath(); ctx.ellipse(px + w / 2, py + h, w * 0.6, 2.5, 0, 0, Math.PI * 2); ctx.fill(); }
  // A small alien in a flight suit.
  rr(px + 2, py + h * 0.6, w / 2 - 2.5, h * 0.4 + walk * 0.3, 3, "#4b3f8f"); // legs
  rr(px + w / 2 + 0.5, py + h * 0.6, w / 2 - 2.5, h * 0.4 - walk * 0.3, 3, "#4b3f8f");
  rr(px - 0.5, py + h * 0.3, w + 1, h * 0.36, 5, "#7a6ae0"); // suit
  rr(px + 1, py + h * 0.3, w - 2, 3, 1.5, "rgba(255,255,255,0.2)");
  ctx.fillStyle = "#ffd56b"; // badge
  ctx.beginPath(); ctx.arc(px + w / 2, py + h * 0.42, 1.8, 0, Math.PI * 2); ctx.fill();
  const fx = p.face > 0 ? 1 : -1, hx = px + w / 2;
  ctx.strokeStyle = "#7cc35a"; // antennae
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(hx - 3, py + 1); ctx.lineTo(hx - 6 + fx, py - 7);
  ctx.moveTo(hx + 3, py + 1); ctx.lineTo(hx + 6 + fx, py - 7);
  ctx.stroke();
  ctx.fillStyle = "#c6f08a";
  ctx.beginPath(); ctx.arc(hx - 6 + fx, py - 7, 2, 0, Math.PI * 2); ctx.arc(hx + 6 + fx, py - 7, 2, 0, Math.PI * 2); ctx.fill();
  rr(px - 1, py - 1, w + 2, h * 0.34, 8, "#8fd16a"); // head
  ctx.fillStyle = "#1b1b1b"; // one big eye
  ctx.beginPath(); ctx.ellipse(hx + fx * 3, py + 7.5, 3.6, 4.2, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.beginPath(); ctx.arc(hx + fx * 3 + 1.2, py + 6, 1.3, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(40,70,30,0.6)"; // smile
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(hx + fx * 3, py + 12, 2.2, 0.2, Math.PI - 0.2); ctx.stroke();
  if (p.ride?.type === "heli") drawHeli(px, py, w, h, now);
  if (p.ride?.type === "boat") drawBoat(px, py, w, h);
  drawSword(px, py, w, h);
  drawAir(px, py, w, now);
}

// Air bubbles over the head while you are short of breath: one per second left, popping as it runs out.
function drawAir(px, py, w, now) {
  const p = player;
  if (p.breath >= BREATH) return;
  const n = Math.ceil(BREATH), left = Math.max(0, p.breath);
  const R = 6, gap = 14, x0 = px + w / 2 - ((n - 1) * gap) / 2, y = py - 20;
  const warn = left <= 3 && Math.floor(now / 180) % 2;
  ctx.fillStyle = "rgba(10,20,40,0.6)"; // a dark pill so the bubbles stand out on sky and water
  ctx.beginPath(); ctx.roundRect(x0 - R - 5, y - R - 4, (n - 1) * gap + 2 * R + 10, 2 * R + 8, R + 4); ctx.fill();
  for (let i = 0; i < n; i++) {
    const fill = Math.min(1, Math.max(0, left - i)); // the bubble being used shrinks
    const bx = x0 + i * gap;
    ctx.strokeStyle = "rgba(255,255,255,0.4)";
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(bx, y, R, 0, Math.PI * 2); ctx.stroke();
    if (fill <= 0) continue;
    ctx.fillStyle = warn ? "#ff7a6e" : "#9fdcff";
    ctx.beginPath(); ctx.arc(bx, y, R * fill, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    ctx.beginPath(); ctx.arc(bx - R * 0.35, y - R * 0.35, R * 0.28 * fill, 0, Math.PI * 2); ctx.fill();
  }
}

function drawMonsters(now) {
  const off = camTop * T;
  for (const m of monsters) {
    if (m.dead) continue;
    const x = m.x * T, y = m.y * T - off;
    if (y < -40 || y > VH_PX + 40) continue;
    if (m.type === "crawler") drawCrawler(m, x, y, now); else drawFlyer(m, x, y, now);
  }
}

function drawFlyer(m, x, y, now) {
  const flap = Math.sin(now / (m.type === "bat" ? 70 : 30) + m.t) * 7;
  const body = m.flash > 0 ? "#fff" : m.type === "bat" ? "#4b3a6b" : "#e8b830";
  ctx.fillStyle = m.flash > 0 ? "#fff" : m.type === "bat" ? "#2f2445" : "rgba(220,240,255,0.7)";
  ctx.beginPath(); // wings
  ctx.moveTo(x - 3, y); ctx.lineTo(x - 14, y - 4 - flap); ctx.lineTo(x - 9, y + 3);
  ctx.moveTo(x + 3, y); ctx.lineTo(x + 14, y - 4 - flap); ctx.lineTo(x + 9, y + 3);
  ctx.fill();
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.ellipse(x, y, m.type === "bat" ? 6 : 7, 5, 0, 0, Math.PI * 2); ctx.fill();
  if (m.type === "hornet" && m.flash <= 0) { // stripes and sting
    ctx.fillStyle = "#2a2a2a";
    ctx.fillRect(x - 2, y - 5, 2, 10); ctx.fillRect(x + 3, y - 4, 2, 8);
    ctx.beginPath(); ctx.moveTo(x - 7, y - 1); ctx.lineTo(x - 11, y); ctx.lineTo(x - 7, y + 1); ctx.fill();
  }
  ctx.fillStyle = "#ff5a5a"; // eyes
  ctx.fillRect(x + 1, y - 2, 2, 2); ctx.fillRect(x + 4, y - 2, 2, 2);
}

function drawCrawler(m, x, y, now) {
  const step = Math.sin(now / 90 + m.t) * 2;
  ctx.fillStyle = "#3d4250"; // legs
  for (const lx of [-8, -3, 3, 8]) ctx.fillRect(x + lx - 1, y + 3, 2, 5 + (lx % 2 ? step : -step) * 0.5);
  ctx.fillStyle = m.flash > 0 ? "#fff" : "#7a8296";
  ctx.beginPath(); ctx.ellipse(x, y + 1, 11, 7, 0, Math.PI, 0); ctx.fill();
  ctx.fillRect(x - 11, y, 22, 4);
  ctx.fillStyle = "#5d6578";
  ctx.fillRect(x - 6, y - 4, 3, 3); ctx.fillRect(x + 2, y - 5, 3, 3);
  ctx.fillStyle = "#ffd56b"; // eyes
  const ex = m.vx > 0 ? 6 : -8;
  ctx.fillRect(x + ex, y - 1, 2, 2); ctx.fillRect(x + ex + 3, y - 1, 2, 2);
}

function drawSword(px, py, w, h) {
  const p = player;
  if (!weaponDamage()) return;
  const cx = px + w / 2, cy = py + h * 0.45;
  const swing = p.swingT > 0 ? 1 - p.swingT / 0.2 : -1; // -1 = resting at the side
  const a = swing < 0 ? Math.PI * 0.35 : -Math.PI * 0.6 + swing * Math.PI * 0.9;
  const dir = p.face;
  ctx.save();
  ctx.translate(cx + dir * 5, cy);
  ctx.scale(dir, 1);
  ctx.rotate(a);
  ctx.fillStyle = p.gear.ironsword ? "#d8dee8" : "#c09060";
  ctx.fillRect(0, -1.5, 16, 3);
  ctx.fillStyle = "#6e4a26";
  ctx.fillRect(-4, -1.5, 5, 3); ctx.fillRect(0, -4, 2, 8);
  ctx.restore();
  if (p.swingT > 0) { // the arc
    ctx.strokeStyle = `rgba(255,255,255,${p.swingT * 3})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx + dir * 5, cy, 18, dir > 0 ? -1.2 : Math.PI - 0.6, dir > 0 ? 0.6 : Math.PI + 1.2);
    ctx.stroke();
  }
}

function drawWater(now) {
  const off = camTop * T;
  const r0 = Math.max(0, Math.floor(camTop) - 1), r1 = Math.min(H - 1, Math.floor(camTop + VIEW_H) + 1);
  // One path for all the water, filled once: cell by cell, the see-through edges left seams.
  ctx.beginPath();
  for (let y = r0; y <= r1; y++)
    for (let x = 0; x < W; x++) if (isWater(x, y)) ctx.rect(x * T, Math.round(y * T - off), T, T);
  ctx.fillStyle = "rgba(48,120,190,0.62)";
  ctx.fill();
  for (let y = r0; y <= r1; y++)
    for (let x = 0; x < W; x++) {
      if (!isWater(x, y) || isWater(x, y - 1)) continue;
      const px = x * T, py = Math.round(y * T - off);
      ctx.fillStyle = "rgba(190,230,255,0.7)"; // the surface, drifting with the current
      const o = (now / 60 + x * 7) % T;
      ctx.fillRect(px, py, T, 2);
      ctx.fillRect(px + T - o, py + 4, 6, 1.5);
    }
}

function drawBoat(px, py, w, h) {
  const cx = px + w / 2, y = py + h - 10;
  ctx.fillStyle = "#8a5a2e";
  ctx.beginPath();
  ctx.moveTo(cx - 20, y); ctx.lineTo(cx + 20, y); ctx.lineTo(cx + 14, y + 12); ctx.lineTo(cx - 14, y + 12);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#b07a3e";
  ctx.fillRect(cx - 20, y, 40, 3);
  ctx.fillStyle = "#6e4a26"; // oar
  ctx.fillRect(cx + 4, y - 14, 2, 20);
}

// The crashed ship: a small rocket, tilted and smoking until it is whole again, then lifting off.
function drawShip(px, py, now) {
  const rising = launchT !== null;
  const cx = px + T / 2, base = py + T - launchOffset() * T;
  ctx.save();
  ctx.translate(cx, base);
  if (!rising) ctx.rotate(-0.22);
  else if (launchT < 0.6) ctx.translate(Math.sin(now / 20) * 1.5, 0); // the engine shakes it first
  if (rising) { // flame
    const f = 14 + Math.sin(now / 40) * 4;
    ctx.fillStyle = "#ffb347";
    ctx.beginPath(); ctx.moveTo(-7, 0); ctx.quadraticCurveTo(0, f * 2, 7, 0); ctx.fill();
    ctx.fillStyle = "#fff3c4";
    ctx.beginPath(); ctx.moveTo(-4, 0); ctx.quadraticCurveTo(0, f, 4, 0); ctx.fill();
  }
  ctx.fillStyle = "#d8573f"; // fins
  ctx.beginPath(); ctx.moveTo(-10, -4); ctx.lineTo(-19, 2); ctx.lineTo(-10, -20); ctx.fill();
  ctx.beginPath(); ctx.moveTo(10, -4); ctx.lineTo(19, 2); ctx.lineTo(10, -20); ctx.fill();
  ctx.fillStyle = "#c8d2e0"; // body
  ctx.beginPath(); ctx.roundRect(-11, -50, 22, 48, [11, 11, 4, 4]); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.35)";
  ctx.fillRect(-7, -44, 3, 36);
  ctx.fillStyle = "#d8573f"; // nose
  ctx.beginPath(); ctx.moveTo(-11, -40); ctx.quadraticCurveTo(0, -66, 11, -40); ctx.fill();
  ctx.fillStyle = "#3d5a80"; // window
  ctx.beginPath(); ctx.arc(0, -30, 6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#7ee8f0";
  ctx.beginPath(); ctx.arc(-1.5, -31.5, 2.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#4a5266"; // nozzle
  ctx.fillRect(-6, -3, 12, 4);
  ctx.restore();
  if (rising) return;
  for (let i = 0; i < 3; i++) { // smoke from the wreck
    const t = ((now / 1000 + i / 3) % 1);
    ctx.fillStyle = `rgba(120,120,130,${0.35 * (1 - t)})`;
    ctx.beginPath(); ctx.arc(cx + 8 + t * 10, base - 40 - t * 30, 3 + t * 6, 0, Math.PI * 2); ctx.fill();
  }
}

function drawBalloon(px, py, w, h) {
  const cx = px + w / 2;
  ctx.strokeStyle = "#6e4a26";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(cx - 12, py + h * 0.55); ctx.lineTo(cx - 14, py - 20);
  ctx.moveTo(cx + 12, py + h * 0.55); ctx.lineTo(cx + 14, py - 20);
  ctx.stroke();
  const g = ctx.createLinearGradient(cx - 26, 0, cx + 26, 0);
  g.addColorStop(0, "#e07a3f"); g.addColorStop(0.5, "#ffd56b"); g.addColorStop(1, "#e07a3f");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(cx, py - 44, 26, 30, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#8a5a2e"; // basket
  ctx.fillRect(cx - 13, py + h * 0.55, 26, h * 0.45);
}

function drawHeli(px, py, w, h, now) {
  const cx = px + w / 2;
  ctx.fillStyle = "rgba(126,200,240,0.35)"; // canopy
  ctx.beginPath();
  ctx.ellipse(cx, py + h * 0.45, 20, h * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#3d7bb0";
  ctx.fillRect(cx - 20, py + h * 0.7, 40, 10);
  ctx.fillRect(cx + 18, py + h * 0.45, 26, 5); // tail
  ctx.fillStyle = "#2d3a4f";
  ctx.fillRect(cx - 18, py + h + 2, 36, 3); // skids
  ctx.fillRect(cx - 2, py - 10, 4, 10); // mast
  const spin = Math.abs(Math.sin(now / 40));
  ctx.fillRect(cx - 34 * spin, py - 12, 68 * spin, 3);
}

function drawEffects() {
  const off = camTop * T;
  for (const p of particles) {
    ctx.globalAlpha = Math.min(1, p.life * 2);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x * T, p.y * T - off, p.size, p.size);
  }
  ctx.globalAlpha = 1;
  ctx.font = "600 13px system-ui, sans-serif";
  ctx.textAlign = "center";
  for (const t of toasts) {
    ctx.globalAlpha = Math.min(1, t.life * 1.5);
    ctx.fillStyle = "rgba(10,16,28,0.6)";
    const tw = ctx.measureText(t.text).width + 12;
    const lo = camX * T + tw / 2, hi = (camX + viewW) * T - tw / 2;
    const x = Math.min(hi, Math.max(lo, t.x * T + 12));
    const y = t.y * T - off;
    ctx.fillRect(x - tw / 2, y - 14, tw, 19);
    ctx.fillStyle = "#fff";
    ctx.fillText(t.text, x, y);
  }
  ctx.globalAlpha = 1;
}

// A warm glow at the bottom edge when you are close to falling out of the view.
function drawEdgeWarning(now) {
  if (shipFound) return;
  const dist = camTop + VIEW_H - (player.y + player.h);
  const a = Math.max(0, Math.min(1, (6 - dist) / 6)) * (0.45 + Math.sin(now / 200) * 0.1);
  if (a <= 0) return;
  const g = ctx.createLinearGradient(0, VH_PX - 140, 0, VH_PX);
  g.addColorStop(0, "rgba(255,140,60,0)");
  g.addColorStop(1, `rgba(255,140,60,${a})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, VH_PX - 140, VW_PX, 140);
}

// ---------- Loop ----------
let last = performance.now();
function frame(now) {
  const dt = Math.min(1 / 30, (now - last) / 1000);
  last = now;
  if (state === "playing") {
    elapsed += dt;
    updatePlayer(dt);
    if (state === "playing") updateMonsters(dt);
    updateMining(dt);
    updateBuilding(dt);
    updateWater(dt);
    if (state === "playing") updateCamera(dt);
  }
  if (state === "launching") updateLaunch(dt);
  updateEffects(dt);
  pressed.clear();

  ctx.setTransform(pixelScale, 0, 0, pixelScale, 0, 0);
  drawSky(now);
  ctx.translate(-camX * T, 0);
  drawWorld(now);
  drawTarget();
  drawMonsters(now);
  drawPlayer(now);
  drawWater(now);
  drawEffects();
  ctx.setTransform(pixelScale, 0, 0, pixelScale, 0, 0);
  drawEdgeWarning(now);
  if (invDirty) { renderSheet(); invDirty = false; }
  renderBar();
  renderHud();
  requestAnimationFrame(frame);
}

reset();
requestAnimationFrame(frame);
