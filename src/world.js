import {
  rng,
  clamp,
  maps,
  bin,
  propertyID,
  propID,
  vehicleID,
} from "./catalog.js";
export const R = 0.4,
  W = 61,
  H = 51;
export const cell = (x, z) => (Math.round(z) + 25) * W + Math.round(x) + 30;
const point = (c) => ({ x: (c % W) - 30, z: Math.floor(c / W) - 25 });
const rides = [
  [-10, -1.6],
  [10, 1.6],
  [2, -2],
  [-2, 2],
  [10, -1.6],
  [-10, 1.6],
  [2, 7],
  [-2, -7],
];
function indexBlock(w, b, add) {
  const { x, z, width, depth } = b;
  b.x1 = x - width / 2;
  b.x2 = x + width / 2;
  b.z1 = z - depth / 2;
  b.z2 = z + depth / 2;
  for (
    let u = Math.max(-30, Math.floor(b.x1 - 1));
    u <= Math.min(30, b.x2 + 1);
    u++
  )
    for (
      let v = Math.max(-25, Math.floor(b.z1 - 1));
      v <= Math.min(25, b.z2 + 1);
      v++
    ) {
      const k = cell(u, v),
        bs = w.grid[k];
      if (add) bs.push(b);
      else {
        const i = bs.indexOf(b);
        if (i >= 0) bs.splice(i, 1);
      }
      if (w.pass)
        w.pass[k] =
          Math.abs(u) < 30 &&
          Math.abs(v) < 25 &&
          !bs.some((q) => touch(q, u, v, 0.48));
    }
  if (w.pass) w.paths.clear();
  b.active = add;
}
// Only resting furniture obstructs the floor. Rebuild affected cells on both peers.
export function syncFurniture(g) {
  for (const b of g.w.movable) {
    const o = g.items[b.item];
    let wanted = o.owner === -1 && o.y < 0.035 && !o.vx && !o.vz && !o.vy;
    if (b.active && (!wanted || b.x !== o.x || b.z !== o.z))
      indexBlock(g.w, b, false);
    if (wanted && !b.active) {
      b.x = o.x;
      b.z = o.z;
      indexBlock(g.w, b, true);
    }
  }
}
export function createWorld(config) {
  const random = rng(config.seed),
    map = config.map,
    theme = maps[map][6];
  const w = {
    houses: [],
    blocks: [],
    props: [],
    spawns: [],
    actors: [],
    vehicles: [],
    movable: [],
    rugs: [],
    grid: Array.from({ length: W * H }, () => []),
    paths: new Map(),
  };
  function spawn(id, x, z, opts = {}) {
    const k = w.spawns.length;
    w.spawns.push({ id, x, z, y: 0, ...opts });
    return k;
  }
  function block(x, z, width, depth, height, kind, house = -1) {
    const b = { x, z, width, depth, height, kind, house };
    w.blocks.push(b);
    if (propertyID[kind] != null) {
      b.item = spawn(propertyID[kind], x, z, {
        width,
        depth,
        height,
        house,
        block: w.blocks.length - 1,
        kind,
      });
      w.movable.push(b);
    }
    indexBlock(w, b, true);
    return b;
  }
  function prop(type, x, z) {
    const item =
      propID[type] == null
        ? null
        : spawn(propID[type], x, z, { prop: w.props.length });
    w.props.push({ type, x, z, item });
  }
  for (let i = 0; i < 4; i++) {
    let side = i % 2 ? 1 : -1,
      face = i < 2 ? 1 : -1;
    let x =
        side *
        ([15, 14, 15, 16, 13, 15, 15, 14][map] + (i >= 2 && map % 2 ? 1 : 0)),
      z = -face * (map === 4 ? 12 : 13.5 + (i % 2 && map % 3 === 1 ? 1 : 0));
    const loc = (a, b) => ({ x: x + side * a, z: z + face * b });
    const add = (a, b, d, e, y, kind = "wall") =>
      block(x + a * side, z + b * face, d, e, y, kind, i);
    const place = (id, a, b, opts = {}) =>
      spawn(id, x + side * a, z + face * b, { house: i, ...opts });
    const h = {
      i,
      x,
      z,
      face,
      side,
      bedside: loc(5.25, -3.64),
      kitchen: loc(-6.5, -3.12),
      pet: loc(-4.04, 5.44),
      boards: [loc(0, 4.32), loc(0, -1.81)],
    };
    w.houses.push(h);
    for (let s of [-1, 1]) {
      add(s * 6, 7, 8, 0.34, 3.4);
      add(s * 6, -7, 8, 0.34, 3.4);
      add(s * 10, -4.5, 0.34, 5, 3.4);
      add(s * 10, 4.5, 0.34, 5, 3.4);
      add(s * 10, 0, 0.34, 4, 0.68, "window");
      add(s * 4, -4.6, 0.28, 4.8, 2.7, "partition");
      add(s * 7.4, 2.2, 5.2, 0.28, 2.7, "partition");
    }
    // Keep a walkable corridor from the bed, around both partitions, to the kitchen.
    const bed = add(7.5, -5.1, 3.3, 2.36, 1.03, "bed");
    h.bed = bed.item;
    const kitchen = add(-7.5, -5.1, 3.6, 2.39, 1.04, "counter");
    const cabinet = add(
      0,
      -5.84,
      3.5,
      1.2,
      1.39,
      ["shelf", "table", "shelf", "shelf", "shelf", "hay", "table", "shelf"][
        map
      ],
    );
    const sofa = add(-6.6, 4.64, 3.6, 1.52, 1.21, "sofa");
    const table = add(6.95, 4.59, 2.74, 1.55, 0.99, "table");
    const coffee = add(map % 2 ? 2.34 : -2.34, 0.54, 1.87, 1.49, 0.86, "table");
    for (let s of [-1, 1]) {
      const r = place(64, 5.9 * s, 0.06, {
        width: 5.05,
        depth: 3.74,
        rug: true,
      });
      w.rugs.push(r);
      place(65, 8.92 * s, 5.91);
      place(66, 3.38 * s, -6.15);
      place(67, 6.95 + 1.95 * s, 4.63);
    }
    // Loose objects sit on furniture and fall when the supporting piece is moved.
    const top = (b, id, u, v = 0, y = b.height + 0.016) =>
      spawn(id, b.x + side * u, b.z + face * v, {
        house: i,
        support: b.item,
        y,
      });
    const pick = (ids) => ids[Math.floor(random() * ids.length)];
    top(bed, 68, -1.01 * side, 0, 1.05);
    h.glass = top(kitchen, 70, -0.98, 0.26);
    top(kitchen, 3, 0.8, 0.31);
    top(kitchen, pick([0, 1, 2, 4, 5, 7, 8, 9, 33, 34, 38, 58]), -0.03, -0.48);
    top(cabinet, 69, 0.92);
    top(cabinet, 14, -0.76);
    top(cabinet, pick([13, 17, 23, 25, 29, 32, 43, 49, 55]), 0.11);
    top(sofa, 21, -0.86, 0.22, 0.97);
    top(table, [12, 42, 43, 44, 45, 46, 47, 48][map], 0.68);
    top(table, pick([15, 24, 26, 30, 36, 37, 39, 40, 44, 52]), -0.59);
    top(coffee, pick([35, 22, 28, 34, 41, 48, 53, 54, 59]), 0);
    place(i === 0 ? 19 : [18, 50, 56][i - 1], 0, -3.79);
    place(6, -3.12, 5.57);
    place(11, -8.68, -1.15);
    place(pick([16, 18, 39, 50, 52, 53, 56]), 8.3, 0.32);
    place(pick([10, 27, 31, 45, 57]), 5.42, -0.92);
    if (map === 5) place(46, 2.16, 3.91);
    if (i === 0) place(20, 6.33, -2.68);
    prop(0, x + 2.75 * side, z + 8 * face);
    prop(3, x - 5 * side, z - 5.88 * face);
    prop(4, x + 8.92 * side, z + 3.13 * face);
    prop(5, x + side * 1.9, z - 7.7 * face);
    prop(6, x + side * 3.25, z - 4.5 * face);
    prop(9, x + side * 9.05, z - 2.69 * face);
    w.actors.push({ ...h.bedside, kind: i, home: i });
    w.actors.push({ ...h.pet, kind: i % 2 ? 5 : 4, home: i });
  }
  for (let i = 0; i < 4; i++) {
    let home = bin(i);
    block(home.x, home.z, 2.35, 1.45, 1.54, "dumpster");
  }
  for (let s of [-1, 1]) {
    for (let t of [-1, 1]) {
      prop(1, s * 28.5, t * 7);
      prop(2, s * 13, t * 4);
      prop(7, s * 2, t * 16);
      block(s * 26.8, t * 16, 1, 6, 1.1, "fence");
      block(s * 24, t * 4.5, 3.6, 1.8, 1.25, "car");
      const id = {
        home: 84,
        park: 84,
        villa: 84,
        beach: 84,
        farm: 63,
        camp: 85,
        snow: 86,
        mall: 87,
      }[theme];
      spawn(id, s * 3.1, t * 21.7, { yard: true });
    }
    prop(8, s * 2, 10 * s);
    prop(10, s * 14, -0.5);
    prop(11, s * 19, 1.75);
    spawn(27, s * 2, s * 6);
  }
  for (const [i, [x, z]] of rides.entries()) {
    const item = spawn(vehicleID + (i % 4), x, z, { vehicle: i });
    w.vehicles.push({ x, z, i, type: i % 4, item });
  }
  w.actors.push({ x: -25, z: 0, kind: 6, home: -1 });
  w.pass = Uint8Array.from(w.grid, (bs, c) => {
    let { x, z } = point(c);
    return (
      Math.abs(x) < 30 &&
      Math.abs(z) < 25 &&
      !bs.some((b) => touch(b, x, z, 0.48))
    );
  });
  return w;
}
export function touch(b, x, z, r = R) {
  return x > b.x1 - r && x < b.x2 + r && z > b.z1 - r && z < b.z2 + r;
}
export function barrier(w, o, x, z, r = R, top = 0) {
  return w.grid[cell(x, z)]?.find((b) => b.height > top && touch(b, x, z, r));
}
export function visible(w, a, b, height = 1.2, ignore = -1) {
  let n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) * 3.5);
  for (let k = 1; k < n; k++) {
    const x = a.x + ((b.x - a.x) * k) / n,
      z = a.z + ((b.z - a.z) * k) / n;
    if (
      w.grid[cell(x, z)]?.some(
        (q) => q.height > height && q.item !== ignore && touch(q, x, z, 0.04),
      )
    )
      return false;
  }
  return true;
}
export function slide(w, a, dx, dz, r = R, bounce = 0) {
  let y = a.y || 0;
  for (let [axis, d] of [
    ["x", dx],
    ["z", dz],
  ]) {
    const limit = axis === "x" ? 29.6 : 24.6;
    let v = a[axis] + d,
      x = axis === "x" ? v : a.x,
      z = axis === "z" ? v : a.z;
    const b = barrier(w, a, x, z, r, y + 0.02);
    if (!b || (touch(b, a.x, a.z, r - 0.01) && (a[axis] - b[axis]) * d >= 0))
      a[axis] = clamp(v, -limit, limit);
    if ((b || Math.abs(v) > limit) && bounce) a["v" + axis] *= -bounce;
  }
}
export function floor(w, o) {
  let y = 0;
  for (let b of w.grid[cell(o.x, o.z)] || [])
    if (b.height <= o.y + 0.04 && touch(b, o.x, o.z, 0.36))
      y = Math.max(y, b.height);
  return y;
}
function closest(w, o) {
  const c = cell(o.x, o.z);
  if (w.pass[c]) return c;
  for (let d = 1; d < 5; d++) {
    let best = 0,
      cost = Infinity;
    for (let x = -d; x <= d; x++)
      for (let z = -d; z <= d; z++) {
        let k = c + z * W + x;
        if (w.pass[k] && x * x + z * z < cost) {
          cost = x * x + z * z;
          best = k;
        }
      }
    if (best) return best;
  }
  return cell(0, 0);
}
// One reverse breadth-first field per destination, shared by every character.
export function route(w, o, t) {
  if (visible(w, o, t, 0) && Math.hypot(o.x - t.x, o.z - t.z) < 1.8) return t;
  let dest = closest(w, t),
    at = closest(w, o);
  let field = w.paths.get(dest);
  if (!field) {
    field = new Int16Array(W * H).fill(-1);
    const q = [dest];
    field[dest] = 0;
    for (let i = 0; i < q.length; i++)
      for (let n of [q[i] + 1, q[i] - 1, q[i] + W, q[i] - W])
        if (w.pass[n] && field[n] < 0) {
          field[n] = field[q[i]] + 1;
          q.push(n);
        }
    if (w.paths.size > 64) w.paths.delete(w.paths.keys().next().value);
    w.paths.set(dest, field);
  }
  if (at === dest) return t;
  let next = at;
  for (let d of [1, -1, W, -W, W + 1, W - 1, -W + 1, -W - 1]) {
    let n = at + d;
    if (
      field[n] >= 0 &&
      field[n] < field[next] &&
      (Math.abs(d) === 1 ||
        Math.abs(d) === W ||
        (w.pass[at + Math.sign(d) * W] && w.pass[n - Math.sign(d) * W]))
    )
      next = n;
  }
  let p = point(next);
  if (!w.pass[cell(o.x, o.z)] && Math.hypot(p.x - o.x, p.z - o.z) > 1.35)
    return point(at);
  return p;
}
