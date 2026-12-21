import {
  lots,
  point,
  local,
  mail,
  catalog,
  dist,
  clamp,
  random,
  landmarks,
  rides,
  indoor,
  parcel,
} from "./data.js";

export const walls = [];
export const stations = [];
for (let h of lots) {
  const add = (u, v, w, d, type = "wall", height = 3.7) =>
    walls.push({ ...point(h, u, v), w, d, type, i: h.i, height });
  add(-7.65, 3, 4.7, 0.26);
  add(-0.25, 3, 4.5, 0.26);
  add(2, -1, 0.26, 8);
  add(10, -1, 0.26, 8);
  add(-10, -1, 0.26, 8);
  add(-7.65, -5, 4.7, 0.26);
  add(3.75, -5, 12.5, 0.26);
  add(-7.91, -1, 4.18, 0.21, "partition", 2.8);
  add(-0.47, -1, 4.94, 0.21, "partition", 2.8);
  for (const side of [-1, 1]) {
    add(side * 13.83, -6, 0.15, 15, "rail", 1.08);
    add(side * 13.83, 9, 0.15, 6, "rail", 1.08);
  }
  add(0, -13.85, 27.8, 0.16, "rail", 1.08);
  const station = (u, v, k) =>
    stations.push({ ...point(h, u, v), owner: h.i, k });
  station(3, 12.9, "Mailbox");
  station(9, 1, "Workbench");
  station(3.4, 0.1, "Breaker");
  station(-9.15, -0.3, "Cellar");
  station(1, -3.94, "Attic");
  station(-3.9, -4.4, "Back door");
  station(-9, 3.9, "Gutter");
}
for (const [k, x, z] of landmarks) stations.push({ k, x, z, owner: -1 });
for (const s of [-1, 1]) {
  walls.push({ x: 48 * s, z: 0, w: 7, d: 12, height: 5, type: "store" });
  for (const f of [-1, 1])
    walls.push({ x: s * 47, z: 19 * f, w: 9, d: 10, height: 4, type: "npc" });
}
export function spawn(g, k, pos, owner = -1, extras = {}) {
  if (!catalog[k] || g.items.length >= 260) return null;
  const o = {
    id: g.serial++,
    k,
    owner,
    x: pos.x,
    z: pos.z,
    y: 0,
    a: 0,
    level: pos.level || 0,
    life: 100,
    vx: 0,
    vz: 0,
    vy: 0,
    user: -1,
    active: 0,
    cool: 0,
    last: -1,
    ...extras,
  };
  g.items.push(o);
  return o;
}
export const item = (g, id) =>
  id >= 0 ? g.items.find((o) => o.id === id) : null;
export function furnish(g) {
  for (const h of lots) {
    const add = (k, u, v, extras = {}) =>
      spawn(g, k, point(h, u, v), h.i, { a: h.f < 0 ? Math.PI : 0, ...extras });
    add("mower", -1, 7, { life: 0 });
    add("truck", 6, 9.1, { life: 80, tint: h.i });
    add("hose", -6.5, 4.1);
    add("can", 10.5, 10.8);
    add("gnome", -10.9, 5.2);
    add("chair", -8, -8);
    add("grill", 5, -7);
    add("sofa", -8, 1.1);
    add("tv", -1.1, 0.72);
    add("table", -6.7, 1.45);
    add("bed", -7.6, -3.4);
    add("clock", -0.6, -3);
    add("barrow", 7.6, -2.7);
    add("scrap", 6.4, -1);
    add("chair", -6, -2, { level: 1 });
    add("table", -3, 1, { level: 1 });
    add("scrap", 0, -2, { level: 1 });
    add("box", -1, 0, { level: 2 });
    add("gnome", -6, -2, { level: 2 });
    add("leaves", -9, 10);
    add("leaves", 0.5, 11.5);
    add("trash", 10.5, 6);
    add("flag", 1, 4);
  }
  for (let s of [-1, 1]) {
    for (let f of [-1, 1]) {
      spawn(g, "box", { x: s * 40, z: f * 2.1 });
      spawn(g, "scrap", { x: s * 35, z: f * 24 });
      spawn(g, "trash", { x: s * 37, z: f * 16 });
    }
    spawn(g, "ladder", { x: -38, z: s * 3 });
    spawn(g, "cart", { x: 38, z: s * 4.2 });
  }
  for (let [i, k] of [
    "drill",
    "blower",
    "scrap",
    "scrap",
    "wheel",
    "cord",
    "fertilizer",
  ].entries())
    spawn(g, k, { x: -42 + i * 2, z: 35 });
  for (let [i, k] of [
    "trampoline",
    "duck",
    "chair",
    "flamingo",
    "stand",
  ].entries())
    spawn(g, k, { x: -7 + i * 3.5, z: -37 });
}
export function tile(h, p) {
  let [x, z] = local(h, p);
  return x >= -12 && x < 2 && z >= 4 && z < 14
    ? Math.floor((x + 12) / 2) + 7 * Math.floor((z - 4) / 2)
    : -1;
}
export const atTile = (h, k) =>
  point(h, (k % 7) * 2 - 11, 5 + Math.floor(k / 7) * 2);
const hit = (b, x, z, r) =>
  Math.abs(b.x - x) < b.w / 2 + r && Math.abs(b.z - z) < b.d / 2 + r;
const solid = ["shed", "tall", "fence", "wall", "garage"];
export function footprint(o) {
  let w = catalog[o.k][3],
    d = ["fence", "wall", "tall"].includes(o.k) ? 0.35 : w;
  return Math.abs(Math.sin(o.a)) > 0.7
    ? { x: o.x, z: o.z, w: d, d: w, height: o.k === "tall" ? 2.8 : 1.3 }
    : { x: o.x, z: o.z, w, d, height: o.k === "tall" ? 2.8 : 1.3 };
}
export function blocked(g, p, x, z, r = 0.38, top = p.y || 0) {
  if (Math.abs(x) > 53 - r || Math.abs(z) > 43 - r) return true;
  if (p.level) {
    const h = lots[p.house];
    return (
      !h ||
      Math.abs(x - (h.x - 4 * h.s)) > 5.8 - r ||
      Math.abs(z - h.z + h.f) > 3.86 - r
    );
  }
  for (const b of walls) if (b.height > top && hit(b, x, z, r)) return true;
  for (const b of g.blocks || [])
    if (b.height > top && hit(b, x, z, r)) return true;
  return false;
}
export const rebuild = (g) => {
  g.blocks = g.items
    .filter((o) => o.user < 0 && o.life > 0 && !o.level && solid.includes(o.k))
    .map(footprint);
  for (const h of lots)
    if (g.yards[h.i].lock > 0)
      g.blocks.push({ ...point(h, 6, 3), w: 8, d: 0.28, height: 3 });
};
export function visible(g, a, b, top = 1.45) {
  if ((a.level || 0) !== (b.level || 0)) return false;
  if (a.level) return a.house === b.house || (!b.house && b.house !== 0);
  const n = Math.ceil(dist(a, b) * 3.2);
  const edge =
    b.k === "tall" || b.k === "shed" || b.k === "garage"
      ? Math.ceil(catalog[b.k][3] * 1.6)
      : 0;
  for (let j = 1; j < n - edge; j++)
    if (
      blocked(
        g,
        a,
        a.x + ((b.x - a.x) * j) / n,
        a.z + ((b.z - a.z) * j) / n,
        0.07,
        top,
      )
    )
      return false;
  return true;
}
export function slide(g, p, dx, dz, r = 0.4, bounce = 0) {
  let hits = 0;
  for (let [key, d] of [
    ["x", dx],
    ["z", dz],
  ]) {
    const x = p.x + (key === "x" ? d : 0),
      z = p.z + (key === "z" ? d : 0);
    if (!blocked(g, p, x, z, r) || blocked(g, p, p.x, p.z, r - 0.02))
      p[key] += d;
    else {
      p["v" + key] *= -bounce;
      hits++;
    }
  }
  p.x = clamp(p.x, -52.55, 52.55);
  p.z = clamp(p.z, -42.55, 42.55);
  return hits;
}
export function ahead(p, d = 2) {
  return { x: p.x + Math.sin(p.a) * d, z: p.z + Math.cos(p.a) * d };
}
export function clearSpace(g, p, d = 1.4, r = 0.28) {
  for (let i = 0; i < 16; i++) {
    const q = ahead(
      { ...p, a: p.a + Math.ceil(i / 2) * (i % 2 ? -1 : 1) * 0.393 },
      d,
    );
    if (
      !blocked(g, p, q.x, q.z, r, 0) &&
      visible(g, p, { ...q, level: p.level }, 0.5)
    )
      return q;
  }
  return { x: p.x, z: p.z };
}
export function plan(g, p, k) {
  const r = catalog[k][3] / 2;
  const q = { ...ahead(p, 1.1 + r), a: p.a };
  q.x = Math.round(q.x * 2) / 2;
  q.z = Math.round(q.z * 2) / 2;
  let error = p.level
    ? "Build outside"
    : !parcel(q) || parcel(q).i !== p.i
      ? "Place it on your lot"
      : indoor(lots[p.i], q) || blocked(g, p, q.x, q.z, r, 0)
        ? "Too close to a wall"
        : g.items.some(
              (o) =>
                o.user < 0 &&
                !o.level &&
                dist(o, q) < (catalog[o.k][3] * 0.5 + r) * 0.74,
            )
          ? "Move away from other objects"
          : stations.some((s) => dist(s, q) < r + 1)
            ? "Keep access clear"
            : "";
  return { ...q, error };
}
// Local steering uses a bounded breadth-first search only when an obstacle blocks the direct line.
const stride = 109,
  idx = (x, z) => (Math.round(z) + 44) * stride + Math.round(x) + 54;
const prev = new Int16Array(stride * 89),
  queue = new Int16Array(prev.length);
export function steer(g, p, t) {
  const start = idx(p.x, p.z),
    end = idx(t.x, t.z);
  if (start === end || visible(g, p, t, 0)) return t;
  prev.fill(-1);
  prev[start] = start;
  queue[0] = start;
  let n = 1,
    best = start,
    bestCost = Infinity;
  outer: for (let j = 0; j < n; j++) {
    let c = queue[j];
    for (const step of [1, -1, stride, -stride]) {
      let k = c + step;
      if (prev[k] !== -1) continue;
      let x = (k % stride) - 54,
        z = Math.floor(k / stride) - 44;
      if (blocked(g, p, x, z, 0.41, 0)) continue;
      prev[k] = c;
      queue[n++] = k;
      const cost = (x - t.x) ** 2 + (z - t.z) ** 2;
      if (cost < bestCost) {
        bestCost = cost;
        best = k;
      }
      if (cost < 0.48) break outer;
    }
  }
  while (prev[best] !== start && best !== start) best = prev[best];
  return { x: (best % stride) - 54, z: Math.floor(best / stride) - 44 };
}
export function moveToward(g, p, t, rate, dt) {
  let w = p.way;
  if (!w || g.time > w.until || dist(w, p) < 0.25) {
    w = p.way = { ...steer(g, p, t), until: g.time + 0.38 };
  }
  let dx = w.x - p.x,
    dz = w.z - p.z,
    d = Math.hypot(dx, dz) || 1;
  p.a = Math.atan2(dx, dz);
  slide(g, p, (dx / d) * rate * dt, (dz / d) * rate * dt, 0.36);
}
