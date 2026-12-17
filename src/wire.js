import { syncFurniture } from "./world.js";
import { clamp } from "./catalog.js";
// Fixed field order keeps full, independently usable frames under the WebRTC chunk threshold.
const fields =
  "x z y angle vx vz vy energy stun safe dive cool scan scent noise hidden pose cage howl slow bankFlash trapCD progress exposure chased ko brace depart rattle locks penX penZ".split(
    " ",
  );
const extra =
  "name human score ride bag caught throws heavy food special count visited piano help steals assists found album trouble walking sneak wakes spotted hot lift pick delicate clean holding heldBy tossed knockouts carrier escapes".split(
    " ",
  );
const pack = (o, keys) => keys.map((k) => Math.round(o[k] * 100));
const unpack = (o, keys, arr) => keys.forEach((k, i) => (o[k] = arr[i] / 100));
const pos = ["x", "z", "y"],
  aKeys = [
    "x",
    "z",
    "angle",
    "mad",
    "stun",
    "friend",
    "invest",
    "wake",
    "wait",
  ];
export function snapshot(g) {
  return {
    kind: "frame",
    seed: g.c.seed,
    t: g.time,
    l: g.left,
    e: g.event,
    u: g.until,
    h: g.heat.map(Math.round),
    f: g.feed.slice(-5),
    w: g.over ? g.winner : null,
    p: g.players.map((p) => [pack(p, fields), extra.map((k) => p[k])]),
    a: g.actors.map((a) => [pack(a, aKeys), a.walking, a.target, a.phase]),
    v: g.cars.map((o) => [...pack(o, [...pos, "angle"]), o.owner]),
    o: g.items.flatMap((o, k) => {
      let b = g.w.spawns[k];
      return o.owner !== -1 ||
        o.damaged ||
        o.y !== b.y ||
        o.x !== b.x ||
        o.z !== b.z ||
        o.id !== b.id
        ? [[k, o.owner, o.id, ...pack(o, [...pos, "spin"]), +o.damaged]]
        : [];
    }),
    r: g.timers.map(Math.ceil),
    s: g.traps,
    sounds: g.sounds,
  };
}
export function applyFrame(g, data) {
  if (g.c.seed !== data.seed || g.time > data.t) return false;
  g.time = data.t;
  g.left = data.l;
  g.event = data.e;
  g.until = data.u;
  g.heat = data.h;
  g.feed = data.f;
  g.over = !!data.w;
  g.winner = data.w || [];
  data.p.forEach(([values, other], i) => {
    let p = g.players[i];
    unpack(p, fields, values);
    extra.forEach((k, j) => (p[k] = other[j]));
  });
  data.a.forEach(([values, walking, target, phase], i) => {
    let a = g.actors[i];
    unpack(a, aKeys, values);
    a.walking = walking;
    a.target = target;
    a.phase = phase;
  });
  data.v.forEach((info, i) => {
    unpack(g.cars[i], [...pos, "angle"], info);
    g.cars[i].owner = info[4];
  });
  g.items.forEach((o, i) =>
    Object.assign(o, g.w.spawns[i], { spin: 0, owner: -1, damaged: false }),
  );
  for (let [i, owner, id, ...values] of data.o) {
    let o = g.items[i];
    o.owner = owner;
    o.id = id;
    o.damaged = !!values[4];
    unpack(o, [...pos, "spin"], values);
  }
  g.timers = data.r;
  g.traps = data.s;
  g.sounds = data.sounds;
  syncFurniture(g);
  return true;
}
export const identity = (p) => ({
  name:
    String(p?.name || "Bandit")
      .replace(/[^\p{L}\p{N} _.-]/gu, "")
      .trim()
      .slice(0, 14) || "Bandit",
  hat: clamp(p?.hat | 0, 0, 11),
  fur: clamp(p?.fur | 0, 0, 4),
});
export function normalizeInput(o = {}) {
  function axis(n) {
    return Number.isFinite(n) ? clamp(n, -1, 1) : 0;
  }
  return {
    x: axis(o.x),
    z: axis(o.z),
    b: (o.b | 0) & 2047,
    run: !!o.run,
    sneak: !!o.sneak,
  };
}
