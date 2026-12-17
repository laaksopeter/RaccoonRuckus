import { rng, clamp, maps, loot, names, bin } from "./catalog.js";
export const R = 0.4;
export const W = 61,
  H = 51;
export const cell = (x, z) => (Math.round(z) + 25) * W + Math.round(x) + 30;
const point = (c) => ({ x: (c % W) - 30, z: Math.floor(c / W) - 25 });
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
    grid: Array.from({ length: W * H }, () => []),
    paths: new Map(),
  };
  const block = (x, z, width, depth, height, kind, house = -1) => {
    let b = {
      x,
      z,
      width,
      depth,
      height,
      kind,
      house,
      x1: x - width / 2,
      x2: x + width / 2,
      z1: z - depth / 2,
      z2: z + depth / 2,
    };
    w.blocks.push(b);
    for (
      let u = Math.max(-30, Math.floor(b.x1 - 1));
      u <= Math.min(30, b.x2 + 1);
      u++
    )
      for (
        let v = Math.max(-25, Math.floor(b.z1 - 1));
        v <= Math.min(25, b.z2 + 1);
        v++
      )
        w.grid[cell(u, v)].push(b);
  };
  const prop = (type, x, z) => w.props.push({ type, x, z });
  const spawn = (id, x, z) => w.spawns.push({ id, x, z });
  for (let i = 0; i < 4; i++) {
    let side = i % 2 ? 1 : -1,
      face = i < 2 ? 1 : -1;
    let x =
        side *
        ([15, 14, 15, 16, 13, 15, 15, 14][map] + (i >= 2 && map % 2 ? 1 : 0)),
      z = -face * (map === 4 ? 12 : 13.5 + (i % 2 && map % 3 === 1 ? 1 : 0));
    let h = { i, x, z, face, side };
    w.houses.push(h);
    const add = (a, b, d, e, y, kind = "wall") =>
      block(x + a * side, z + b * face, d, e, y, kind, i);
    for (let s of [-1, 1]) {
      add(s * 6, 7, 8, 0.34, 3.4);
      add(s * 6, -7, 8, 0.34, 3.4);
      add(s * 10, -4.5, 0.34, 5, 3.4);
      add(s * 10, 4.5, 0.34, 5, 3.4);
      add(s * 10, 0, 0.34, 4, 0.68, "window");
      add(s * 4, -4.6, 0.28, 4.8, 2.7, "partition");
      add(s * 7.4, 2.2, 5.2, 0.28, 2.7, "partition");
    }
    const furnishings = [
      ["bed", "counter", "sofa", "table"],
      ["bed", "table", "hay", "sofa"],
      ["sofa", "counter", "bed", "table"],
      ["bed", "sofa", "counter", "hay"],
      ["shelf", "counter", "shelf", "table"],
      ["hay", "counter", "hay", "table"],
      ["bed", "sofa", "table", "counter"],
      ["shelf", "bed", "counter", "sofa"],
    ][map];
    add(7.5, -5.1, 3.2, 2.4, 1.05, furnishings[i % 4]);
    add(-7.5, -5.1, 3.2, 2.4, 1.05, furnishings[(i + 1) % 4]);
    add(0, -5.55, 3.8, 1.3, 0.94, furnishings[(i + 2) % 4]);
    add(-6.5, 4.6, 3.3, 1.3, 0.92, furnishings[(i + 3) % 4]);
    add(6, 4.6, 3, 1.3, 0.96, furnishings[(i + 2) % 4]);
    add(map % 2 ? 2 : -2, 0.25, 1.6, 1.6, 0.86, "table");
    prop(0, x + 2.75 * side, z + 8.0 * face);
    prop(3, x - 5.4 * side, z - 5.9 * face);
    prop(4, x + 8.8 * side, z + 3.6 * face);
    prop(5, x + side * 1.9, z - 7.7 * face);
    prop(6, x + side * 3.25, z - 4.5 * face);
    prop(9, x + side * 8.6, z - 2.9 * face);
    const ids = [...Array(60).keys()].filter(
      (k) => k !== 19 && k !== 20 && k !== 11,
    );
    for (let a = ids.length - 1; a > 0; a--) {
      let j = Math.floor(random() * (a + 1));
      [ids[a], ids[j]] = [ids[j], ids[a]];
    }
    let special = [12, 42, 43, 44, 45, 46, 47, 48][map];
    const order = [
      i === 0 ? 19 : [18, 50, 51][i - 1],
      special,
      11,
      14,
      3,
      6,
      i + 21,
      ...ids,
    ];
    let pos = [
      [0, -3.6],
      [6.1, -2.7],
      [-8.5, 0.4],
      [-7.7, -3.1],
      [2.6, 3.9],
      [-2.7, 4.6],
      [6.6, 0.4],
      [-2.6, -3.2],
      [8.5, 5.6],
      [-4.1, 0.35],
      [3.9, 0.85],
      [2.4, -1.7],
      [-8.9, 3.35],
      [0.4, 2.3],
      [-1.6, -1.6],
      [8.8, -1.45],
      [-5.4, -2.25],
    ];
    pos.slice(1).forEach((_, a) => {
      let b = 1 + Math.floor(random() * (pos.length - 1));
      [pos[a + 1], pos[b]] = [pos[b], pos[a + 1]];
    });
    pos.forEach(([a, b], k) => spawn(order[k], x + side * a, z + face * b));
    spawn(1 + i, x - 3.9 * side, z + 8.4 * face);
    spawn(27 + i, side * 9.26, z + 8.41 * face);
    spawn(i === 0 ? 20 : 17 + i * 4, x + 1.5 * side, z - 8.9 * face);
    w.actors.push({ x: x + 2 * side, z: z - 5.7 * face, kind: i, home: i });
    w.actors.push({
      x: x - 8 * side,
      z: z + 6 * face,
      kind: i % 2 ? 5 : 4,
      home: i,
    });
  }
  for (let i = 0; i < 4; i++) {
    let home = bin(i);
    block(home.x, home.z, 2.35, 1.45, 1.54, "dumpster");
  }
  for (let s of [-1, 1]) {
    for (let t of [-1, 1]) {
      prop(1, s * 27, t * 7);
      prop(2, s * 7.6, t * 4);
      prop(7, s * 2, t * 16);
      block(s * 26.8, t * 16, 1, 6, 1.1, "fence");
      block(s * 24, t * 4.5, 3.6, 1.8, 1.25, "car");
    }
    prop(8, s * 2, 10 * s);
    prop(10, s * 14, -0.5);
    prop(11, s * 19, 1.75);
    spawn(27, s * 2, s * 6);
    spawn(10, s * 10, 1.2);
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
export function visible(w, a, b, height = 1.2) {
  let n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) * 2.5);
  for (let k = 1; k < n; k++)
    if (
      barrier(
        w,
        null,
        a.x + ((b.x - a.x) * k) / n,
        a.z + ((b.z - a.z) * k) / n,
        0.06,
        height,
      )
    )
      return false;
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
    if (!b || touch(b, a.x, a.z, r - 0.01)) a[axis] = clamp(v, -limit, limit);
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
