import {
  bin,
  clamp,
  distance,
  loot,
  rng,
  names,
  money,
  inside,
  rides,
  actions,
  events,
  missions,
} from "./catalog.js";
import { visible, slide, floor, route, barrier, createWorld } from "./world.js";
export const use = 1,
  toss = 2,
  jump = 4,
  dash = 8,
  sniff = 16,
  interact = 32,
  call = 64,
  playDead = 128,
  trap = 256;
export const DT = 1 / 30;
const nearest = (objs, p, test = () => true, range = Infinity) => {
  let result;
  for (const o of objs) {
    let d = distance(o, p);
    if (d < range && test(o)) {
      result = o;
      range = d;
    }
  }
  return result;
};
export const defaults = {
  mode: 0,
  map: 0,
  duration: 360,
  difficulty: 1,
  mission: -1,
  seed: 1,
};
const motion = (o) => ({ ...o, y: 0, vx: 0, vz: 0, vy: 0 });
export function newGame(conf, roster = []) {
  let c = { ...defaults, ...conf },
    w = createWorld(c),
    rand = rng(c.seed);
  const order = names.map((_, i) => i);
  for (let i = 7; i > 0; i--) {
    let j = Math.floor(rand() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  let players = order.slice(0, 4).map((type, i) => {
    let base = bin(i);
    return {
      ...motion({ x: base.x * 1.325, z: base.z * 0.72 }),
      i,
      type,
      name: roster[i]?.name || names[type],
      hat: roster[i]?.hat ?? type + 1,
      fur: roster[i]?.fur || 0,
      human: !!roster[i],
      guard: i === 0 && c.mode === 5,
      angle: i < 2 ? Math.PI : 0,
      score: 0,
      bag: [],
      energy: 100,
      ride: -1,
      stun: 0,
      safe: 2,
      dive: 0,
      cool: 0,
      scan: 0,
      scent: 0,
      noise: 0,
      hidden: 0,
      pose: 0,
      caught: 0,
      throws: 0,
      heavy: 0,
      food: 0,
      special: 0,
      count: 0,
      visited: 0,
      piano: 0,
      combo: 0,
      comboTime: 0,
      help: -1,
      steals: 0,
      assists: 0,
      howl: 0,
      trapCD: 0,
      list:
        c.mode === 3
          ? [
              [3, 11, 14],
              [14, 6, 11],
              [11, 3, 6],
              [6, 14, 3],
            ][i]
          : [3, 11, 14],
      found: [],
      album: [],
      trouble: 0,
      cage: 0,
      slow: 0,
      walking: false,
      sneak: false,
      bankFlash: 0,
    };
  });
  const items = w.spawns.map((o, i) => ({
    ...motion(o),
    i,
    owner: -1,
    last: -1,
    spin: 0,
    rest: 0,
  }));
  const actors = w.actors.map((a, i) => ({
    ...a,
    i,
    angle: 0,
    mad: 0,
    target: -1,
    invest: 0,
    tx: a.x,
    tz: a.z,
    stun: 0,
    walking: false,
    friend: 0,
  }));
  const cars = [
    [-10, -1.6],
    [10, 1.6],
    [2, -2],
    [-2, 2],
    [10, -1.6],
    [-10, 1.6],
    [2, 7],
    [-2, -7],
  ].map(([x, z], i) => ({
    ...motion({ x, z }),
    i,
    type: i % 4,
    owner: -1,
    angle: 0,
  }));
  return {
    c,
    w,
    rand,
    players,
    items,
    actors,
    cars,
    seq: 0,
    feed: [],
    timers: w.props.map(() => 0),
    heat: [0, 0, 0, 0],
    traps: [],
    time: 0,
    left: c.duration,
    over: false,
    winner: [],
    event: -1,
    until: 0,
    next: 27,
    brains: players.map(() => ({ wait: 0, at: 0 })),
    lastNoise: 0,
  };
}
export function message(g, txt, p = -1, kind = "pop") {
  g.feed.push({ n: ++g.seq, txt, p, kind, t: g.time });
  if (g.feed.length > 8) g.feed.shift();
}
const shout = (g, p, txt, kind) => message(g, txt, p.i, kind);
export const load = (g, p) =>
  p.bag.reduce((s, k) => s + loot[g.items[k].id][2], 0);
const capacity = (p) => (p.ride >= 0 && p.ride % 4 === 0 ? 12 : 5);
export const value = (g, id) =>
  loot[id][1] *
  ((g.event === 2 && loot[id][2] >= 3) ||
  (g.event === 6 && [15, 16, 22, 26, 30, 44, 50, 52].includes(id))
    ? 2
    : g.event === 4 && id < 10
      ? 3
      : 1);
export const bagValue = (g, p) =>
  p.bag.reduce((n, k) => n + value(g, g.items[k].id), 0);
const canSee = (g, a, b) => visible(g.w, a, b, 1.28);
const nearItem = (g, p) =>
  nearest(
    g.items,
    p,
    (o) => o.owner === -1 && o.y < 2.3 && canSee(g, p, o),
    1.95,
  );
function nearUse(g, p) {
  if (p.ride >= 0) return { label: "Hop off", ride: g.cars[p.ride] };
  if (p.help >= 0) return { label: "Let go", pal: g.players[p.help] };
  const pal = nearest(
    g.players,
    p,
    (q) =>
      q !== p &&
      !q.guard &&
      (q.cage > 0 || (load(g, q) >= 3 && canSee(g, p, q))),
    2.3,
  );
  if (pal) return { label: pal.cage ? "Rescue" : "Help carry", pal };
  let prop = nearest(g.w.props, p, (o) => canSee(g, p, o), 1.75);
  let ride = nearest(g.cars, p, (o) => o.owner < 0 && canSee(g, p, o), 2);
  if (ride && (!prop || distance(ride, p) < distance(prop, p)))
    return { label: rides[ride.type], ride };
  if (prop) return { label: actions[prop.type], prop };
  return null;
}
export function prompt(g, p) {
  let o = nearItem(g, p),
    v = nearUse(g, p);
  return {
    o,
    v,
    grab: p.guard
      ? "Tag thief"
      : p.cage
        ? "Wiggle out"
        : o
          ? loot[o.id][0] + " · " + money(value(g, o.id))
          : p.bag.length
            ? "Drop"
            : "Grab",
  };
}
function noise(g, p, n, at = p) {
  if (g.event === 1) n *= 0.25;
  p.noise = Math.max(p.noise, n);
  p.trouble += n;
  for (const h of g.w.houses)
    if (distance(h, at) < 12)
      g.heat[h.i] = Math.min(100, g.heat[h.i] + n * 1.35);
  for (const a of g.actors)
    if (distance(a, at) < n * (a.kind === 3 ? 0.6 : 1) && a.friend <= 0) {
      a.invest = 4;
      a.tx = at.x;
      a.tz = at.z;
    }
}
function ballistic(g, o, dt) {
  if (o.owner !== -1) return;
  if (o.y <= 0 && !o.vx && !o.vz && !o.vy) return;
  o.vy -= 19 * dt;

  slide(g.w, o, o.vx * dt, o.vz * dt, 0.24, 0.49);
  let f = floor(g.w, o);
  o.y += o.vy * dt;
  if (o.y <= f) {
    if (o.vy < -5 && o.last >= 0)
      noise(g, g.players[o.last], 5 + loot[o.id][2] * 2, o);
    o.y = f;
    o.vy = o.vy < -3 ? -o.vy * 0.3 : 0;
    o.vx *= 0.83;
    o.vz *= 0.83;
    if (Math.hypot(o.vx, o.vz) < 0.28) o.vx = o.vz = 0;
  }
  if (o.spin !== undefined) o.spin += Math.hypot(o.vx, o.vz) * dt * 0.55;
}
export function drop(g, p, power = 0) {
  if (!p.bag.length) return;
  const o = g.items[p.bag.pop()];
  o.owner = -1;
  o.last = p.i;
  o.x = p.x;
  o.z = p.z;
  o.y = p.y + 1;
  o.vx = Math.sin(p.angle) * (power || 1.9);
  o.vz = Math.cos(p.angle) * (power || 1.9);
  o.vy = power ? 5 : 1;
  if (power) {
    p.throws++;
    noise(g, p, 5);
    shout(g, p, "Catch!", "throw");
  }
}
function dismount(g, p) {
  if (p.ride < 0) return;
  let v = g.cars[p.ride];
  v.owner = -1;
  v.vx = p.vx;
  v.vz = p.vz;
  p.ride = -1;
  while (load(g, p) > 5) drop(g, p);
}
function catchPlayer(g, p, by) {
  if (
    p.safe > 0 ||
    p.cage ||
    p.guard ||
    (!p.bag.length && distance(p, bin(p.i)) < 2.48)
  )
    return;
  p.caught++;
  p.safe = 8;
  p.stun = 1.3;
  p.hidden = p.pose = p.dive = 0;
  p.help = -1;
  dismount(g, p);
  while (p.bag.length) drop(g, p, 2);
  p.vx = p.vz = p.y = p.vy = 0;
  if (by === 6) {
    p.cage = 6;
    shout(g, p, "Caged! Tap Grab to escape", "hit");
  } else if (by === 4) {
    p.stun = 2;
    shout(g, p, "Busted by the dog!", "hit");
  } else {
    let b = bin(p.i);
    p.x = b.x * 1.325;
    p.z = b.z * 0.72;
    shout(g, p, by === 7 ? "Tagged!" : "Back to the curb!", "hit");
  }
  if (by === 7) {
    let guard = g.players[0];
    guard.score++;
    guard.count++;
    message(g, guard.name + " tagged " + p.name, -1, "hit");
  }
}
function grab(g, p, preferred) {
  if (p.cage) {
    p.cage = Math.max(0, p.cage - 1);
    p.safe = 4;
    return;
  }
  if (p.guard) {
    let q = nearest(
      g.players,
      p,
      (q) => q !== p && q.safe <= 0 && canSee(g, p, q),
      2.45,
    );
    if (q) catchPlayer(g, q, 7);
    else shout(g, p, "Get closer to tag");
    return;
  }
  let o = preferred || nearItem(g, p);
  if (!o) {
    drop(g, p);
    return;
  }
  if (load(g, p) + loot[o.id][2] > capacity(p)) {
    shout(g, p, "Bag full · head home");
    return;
  }
  if (o.last >= 0 && o.last !== p.i) p.steals++;
  p.bag.push(o.i);
  o.owner = p.i;
  o.y = o.vx = o.vy = o.vz = 0;
  noise(g, p, o.id === 13 ? 16 : p.sneak ? 1 : 3);
  shout(g, p, loot[o.id][0] + "  +" + money(value(g, o.id)), "grab");
}
function bank(g, p) {
  if (!p.bag.length || distance(p, bin(p.i)) > 2.2 || p.guard) return;
  let sum = 0;
  const helper = g.players.find((q) => q.help === p.i && distance(q, p) < 3.8);
  for (let k of [...p.bag]) {
    let o = g.items[k],
      id = o.id;
    if (g.c.mode === 4 && id === 20) continue;
    let v = value(g, id);
    if (helper && loot[id][2] >= 3) {
      let half = Math.floor(v / 2);
      v -= half;
      helper.score += half;
      helper.assists++;
      shout(g, helper, "Team lift +" + money(half), "bank");
    }
    sum += v;
    if (id === 19) p.piano++;
    if (id === 46) p.special++;
    if (id < 10) p.food++;
    if (loot[id][2] >= 3) p.heavy++;
    if (!p.found.includes(id) && p.list.includes(id)) p.found.push(id);
    if (!p.album.includes(id)) p.album.push(id);
    p.count++;
    o.owner = -2;
    o.rest = g.c.mode === 6 ? 15 : 36;
    p.bag.splice(p.bag.indexOf(k), 1);
  }
  if (!sum) return;
  p.score += sum;
  p.bankFlash = 1.2;
  shout(g, p, "Banked " + money(sum) + "!", "bank");
}
function operate(g, p) {
  const v = nearUse(g, p);
  if (!v) {
    shout(g, p, "Move closer to use");
    return;
  }
  if (v.pal) {
    if (v.pal.cage) {
      v.pal.cage = 0;
      v.pal.safe = 4;
      p.assists++;
      shout(g, p, "Rescue!", "bank");
    } else {
      p.help = p.help >= 0 ? -1 : v.pal.i;
      shout(g, p, p.help < 0 ? "Let go" : "Team lift · stay close");
    }
    return;
  }
  if (v.ride) {
    if (p.ride >= 0) dismount(g, p);
    else {
      v.ride.owner = p.i;
      p.ride = v.ride.i;
      shout(g, p, v.label + (v.ride.type === 0 ? " · 12 slots" : ""), "grab");
    }
    return;
  }
  let q = v.prop,
    k = g.w.props.indexOf(q);
  if (g.timers[k] > 0 && q.type !== 4 && q.type !== 5) {
    shout(g, p, "Already active");
    return;
  }
  g.timers[k] = 8;
  switch (q.type) {
    case 1:
    case 8:
      p.vy = 13;
      p.y += 0.18;
      p.dive = 0.42;
      p.vx = Math.sin(p.angle) * 11;
      p.vz = Math.cos(p.angle) * 11;
      break;
    case 4:
      p.hidden = p.hidden ? 0 : 18;
      break;
    case 2:
    case 7:
      g.timers[k] = 15;
      break;
    case 5:
    case 6:
      g.timers[k] = 18;
      break;
    case 10:
      for (let a of g.actors)
        if (a.kind === 4) {
          a.mad = 0;
          a.friend = 9;
          a.tx = p.x + Math.sin(p.angle) * 6;
          a.tz = p.z + Math.cos(p.angle) * 6;
        }
      break;
    case 11:
      noise(g, p, 24, q);
      for (let a of g.actors) if (distance(a, p) < 10) a.stun = 3;
      break;
    default:
      noise(g, p, 19, q);
      for (let a of g.actors) if (distance(a, q) < 13) a.mad = 0;
  }
  shout(
    g,
    p,
    q.type === 5
      ? "Gate alarm off · 18s"
      : q.type === 6
        ? "Camera disabled"
        : v.label + "!",
    "hop",
  );
}
export function stepPlayer(g, p, input, dt, predict = false) {
  const buttons = input.b | 0,
    run = input.run;
  let dx = input.x || 0,
    dz = input.z || 0,
    m = Math.hypot(dx, dz);
  if (m > 1) {
    dx /= m;
    dz /= m;
  }
  for (let k of [
    "safe",
    "stun",
    "dive",
    "cool",
    "scan",
    "scent",
    "hidden",
    "pose",
    "howl",
    "trapCD",
    "slow",
    "bankFlash",
    "cage",
  ])
    p[k] = Math.max(0, p[k] - dt);
  p.noise = Math.max(0, p.noise - 6 * dt);
  if (p.cage) {
    if (!predict && buttons & use) grab(g, p);
    p.safe = 4;
    return;
  }
  if (p.stun > 0) {
    p.walking = false;
    return;
  }
  if (p.hidden || p.pose) {
    if (m > 0.2 || buttons) p.hidden = p.pose = 0;
    else {
      p.walking = false;
      return;
    }
  }
  if (!predict) {
    if (buttons & use) grab(g, p);
    if (buttons & toss) drop(g, p, 11);
    if (buttons & interact) operate(g, p);
    if (buttons & call && p.howl === 0) {
      p.howl = 4;
      noise(g, p, 16);
      message(
        g,
        p.name + " · " + (load(g, p) >= 3 ? "Help me lift!" : "Over here!"),
        -1,
        "call",
      );
    }
    if (buttons & playDead) p.pose = 5;
    if (buttons & trap && p.guard && p.trapCD <= 0) {
      g.traps.push({ x: p.x, z: p.z, ttl: 28 });
      p.trapCD = 9;
      shout(g, p, "Trap set");
    }
  }
  if (buttons & sniff && p.scent === 0) {
    p.scan = 5;
    p.scent = 9;
  }
  p.sneak = !!input.sneak;
  let y = floor(g.w, p);
  if (buttons & jump && p.y <= y + 0.01 && p.vy <= 0) {
    p.vy = g.event === 10 ? 10.6 : 7.8;
    if (!predict) noise(g, p, 4);
  }
  if (m > 0.1 && !p.dive) p.angle = Math.atan2(dx, dz);
  if (buttons & dash && p.cool === 0 && p.energy >= 15) {
    p.dive = 0.25;
    p.cool = 1.35;
    p.energy -= 15;
    p.vx = Math.sin(p.angle) * 13;
    p.vz = Math.cos(p.angle) * 13;
    if (!predict) noise(g, p, 9);
  }
  let sprint = run && m > 0.1 && p.energy > 1 && !p.sneak;
  p.energy = clamp(
    p.energy + dt * (sprint && g.event !== 5 ? -14 : 10),
    0,
    100,
  );
  let weight = load(g, p);
  let helped = g.players.some((q) => q.help === p.i && distance(q, p) < 3.8);
  let rate =
    p.ride >= 0
      ? [7, 8, 9.5, 10][p.ride % 4]
      : (p.guard ? 5.5 : 5.1) *
        (p.sneak ? 0.49 : sprint ? 1.5 : 1) *
        (helped
          ? 1
          : Math.max(0.36, 1 - weight * (weight > 2 ? 0.126 : 0.062)));
  if (!p.human) rate *= [0.57, 0.79, 0.98][g.c.difficulty];
  if (g.event === 10) rate *= 1.15;
  if (p.slow > 0) rate *= 0.54;
  if (p.help >= 0) {
    let other = g.players[p.help];
    if (distance(p, other) > 4 || load(g, other) < 3) p.help = -1;
    else if (!m && distance(p, other) > 1.3) {
      dx = (other.x - p.x) * 0.58;
      dz = (other.z - p.z) * 0.58;
    }
  }
  let drag = Math.min(
    1,
    dt * (g.event === 8 || g.c.map === 7 ? 4 : p.ride >= 0 ? 7 : 21),
  );
  if (!p.dive) {
    p.vx += (dx * rate - p.vx) * drag;
    p.vz += (dz * rate - p.vz) * drag;
  }
  p.walking = Math.hypot(p.vx, p.vz) > 0.45;
  if (!predict && p.walking && (sprint || p.ride >= 0) && p.noise < 3)
    noise(g, p, p.ride === 3 ? 10 : 5);
  slide(g.w, p, p.vx * dt, p.vz * dt);
  p.vy -= 18 * dt;
  y = floor(g.w, p);
  p.y += p.vy * dt;
  if (p.y <= y) {
    p.vy = 0;
    p.y = y;
  }
  if (predict) return;
  if (p.ride >= 0 && p.walking) {
    const cart = g.cars[p.ride];
    if (cart.type === 0 || cart.type === 1) {
      const o = nearItem(g, p);
      if (
        o &&
        distance(o, p) < 1.23 &&
        load(g, p) + loot[o.id][2] <= capacity(p)
      )
        grab(g, p, o);
    }
    if (cart.type === 3)
      for (let a of g.actors)
        if (distance(a, p) < 1.4 && a.stun === 0) {
          a.stun = 2;
          noise(g, p, 11);
        }
  }
  if (p.ride >= 0)
    Object.assign(g.cars[p.ride], { x: p.x, z: p.z, y: p.y, angle: p.angle });
  for (let h of g.w.houses) if (inside(p, h)) p.visited |= 1 << h.i;
  if (p.dive)
    for (let v of g.cars)
      if (v.owner === -1 && distance(v, p) < 1.4) {
        v.vx = p.vx;
        v.vz = p.vz;
        v.vy = 3;
      }
  if (p.dive || p.ride === 3 || p.ride === 7)
    for (let q of g.players)
      if (q !== p && q.safe <= 0 && !q.guard && distance(q, p) < 1.2) {
        if (p.guard) catchPlayer(g, q, 7);
        else {
          q.stun = 0.65;
          q.safe = 1.8;
          drop(g, q, 4);
          shout(g, q, "Tackled!", "hit");
        }
      }
  if (!p.guard) {
    for (let t of g.traps)
      if (t.ttl > 0 && distance(t, p) < 1 && p.y < 0.4) {
        p.stun = 2;
        t.ttl = 0;
      }
    for (let [i, o] of g.w.props.entries()) {
      if (distance(p, o) > 3) continue;
      if (o.type === 1 && distance(p, o) < 1.1 && p.y === 0) {
        p.vy = 12.7;
        p.y = 0.12;
      }
      if (g.timers[i] && (o.type === 2 || o.type === 7)) p.slow = 0.5;
      if (
        o.type === 5 &&
        !g.timers[i] &&
        distance(o, p) < 2.94 &&
        !p.sneak &&
        p.noise < 5
      )
        noise(g, p, 14);
      if (
        o.type === 6 &&
        !g.timers[i] &&
        g.event !== 0 &&
        g.c.map === 2 &&
        p.noise < 4 &&
        !p.sneak
      )
        noise(g, p, 12);
    }
    bank(g, p);
  }
}
function steer(g, p, t) {
  const goal = route(g.w, p, t);
  const x = goal.x - p.x,
    z = goal.z - p.z,
    n = Math.hypot(x, z) || 1;
  return { x: x / n, z: z / n };
}
function rival(g, p, dt) {
  let brain = g.brains[p.i],
    b = 0;
  brain.wait -= dt;
  if (p.cage) return { b: g.rand() < 0.12 ? use : 0 };
  if (g.time < brain.pauseUntil) return {};
  if (p.guard) return {};
  if (g.time < (g.c.mode === 3 ? 5 : 1.6) + p.i * 0.52) return {};
  if (g.c.mode === 2 || g.c.mode === 1) {
    const partner = nearest(
      g.players,
      p,
      (q) =>
        q.human &&
        !q.guard &&
        (g.c.mode !== 1 || p.i % 2 === q.i % 2) &&
        (q.cage || (load(g, q) >= 3 && q.howl > 0)),
      18,
    );
    if (partner && !load(g, p)) {
      if (distance(p, partner) < 2.4) {
        if (partner.cage) {
          partner.cage = 0;
          partner.safe = 4;
          p.assists++;
        } else p.help = partner.i;
        return {};
      }
      return steer(g, p, partner);
    }
  }
  let target = brain.target;
  let n = load(g, p),
    royal = g.c.mode === 4,
    king = g.items.find((o) => o.id === 20);
  let goingHome =
    n >= 3 || (n && g.left < 14) || (n && g.c.mode === 3) || (n && brain.hurry);
  if (royal && king.owner === p.i) {
    if (!target || distance(target, p) < 2 || !brain.flee) {
      target = bin((p.i + 1 + Math.floor(g.rand() * 3)) % 4);
      target = { x: target.x * 3, z: target.z * 5 };
      brain.target = target;
      brain.flee = true;
    }
    return { ...steer(g, p, target), run: true };
  }
  brain.flee = false;
  if (royal && king.owner >= 0) {
    target = g.players[king.owner];
    return {
      ...steer(g, p, target),
      b: distance(p, target) < 2.9 && canSee(g, p, target) ? dash : 0,
      run: true,
    };
  }
  if (goingHome) {
    target = bin(p.i);
    if (distance(p, target) < 2.4) {
      brain.hurry = false;
      brain.target = null;
    }
  } else {
    if (brain.wait <= 0 || !target || target.owner !== -1) {
      target = null;
      let best = -Infinity;
      for (let o of g.items) {
        if (o.owner !== -1 || n + loot[o.id][2] > 5) continue;
        let d = distance(p, o);
        let score =
          (p.type === 3 ? value(g, o.id) * 0.045 : value(g, o.id) * 0.014) -
          d * (p.type === 2 ? 0.48 : 1) +
          g.rand() * 3;
        if (
          (p.type === 0 && o.id < 10) ||
          (p.type === 1 && o.last >= 0) ||
          (p.type === 6 && loot[o.id][2] >= 3)
        )
          score += 9;
        if (g.c.mode === 3 && p.list.includes(o.id) && !p.found.includes(o.id))
          score += 90;
        if ((g.c.mode === 2 || g.c.mission === 7) && o.id === 19) continue;
        if (g.c.mission === 5 && o.id === 46) continue;
        if (royal && o.id === 20) score += 120;
        if (o.i === brain.skip && brain.skipUntil > g.time) score -= 100;
        if (score > best) {
          best = score;
          target = o;
        }
      }
      brain.target = target;
      brain.wait = 1.55 + g.rand();
    }
    if (!target || target.owner !== -1) {
      brain.hurry = true;
      return {};
    }
    if (distance(target, p) < 1.65 && canSee(g, p, target) && target.y < 2.2) {
      grab(g, p, target);
      brain.pauseUntil = g.time + [0.83, 0.5, 0.28][g.c.difficulty];
      brain.hurry = g.rand() < 0.55;
      brain.target = null;
      return {};
    }
  }
  if (g.time >= brain.at) {
    if (
      brain.x !== undefined &&
      Math.hypot(brain.x - p.x, brain.z - p.z) < 0.85
    ) {
      b |= jump;
      brain.skip = target.i;
      brain.skipUntil = g.time + 9;
      brain.wait = 0;
      brain.hurry = !!n;
    }
    brain.x = p.x;
    brain.z = p.z;
    brain.at = g.time + 1.5;
  }
  if (p.type === 5 && g.rand() < 0.003) b |= call;
  if ((p.type === 1 || p.type === 5) && g.c.mode === 0 && p.cool === 0) {
    const victim = nearest(
      g.players,
      p,
      (q) => q !== p && q.bag.length && q.safe <= 0 && canSee(g, p, q),
      2.25,
    );
    if (victim && g.rand() < 0.09) return { ...steer(g, p, victim), b: dash };
  }
  if (p.type === 4 && p.help < 0 && g.rand() < 0.02) {
    let q = nearest(
      g.players,
      p,
      (q) => q !== p && (q.cage || load(g, q) > 3),
      2.25,
    );
    if (q) {
      if (q.cage) q.cage = 0;
      else p.help = q.i;
    }
  }
  if (p.help >= 0 && load(g, g.players[p.help]) >= 3) return {};
  return {
    ...steer(g, p, target),
    b,
    run: p.type !== 7 && p.energy > 28 && g.c.difficulty > 0,
    sneak: p.type === 7 && p.noise > 2,
  };
}
function inhabitant(g, a, dt) {
  let h = g.w.houses[a.home],
    dog = a.kind === 4,
    cat = a.kind === 5,
    patrol = a.kind === 6,
    heat = g.heat[a.home] || 0;
  a.stun = Math.max(0, a.stun - dt);
  a.friend = Math.max(0, a.friend - dt);
  a.invest = Math.max(0, a.invest - dt);
  if (a.stun || (patrol && g.event !== 7 && Math.max(...g.heat) < 82)) {
    a.walking = false;
    a.target = -1;
    a.mad = 0;
    return;
  }
  if (a.friend <= 0 && !(a.invest > 1.3 && !a.mad)) {
    let detect = (dog ? 4.1 : patrol ? 5 : 3.8) + heat * 0.016;
    if (g.event === 0 && !dog) detect *= 0.48;
    if (g.event === 3 && dog) detect *= 2;
    let victim = nearest(
      g.players,
      a,
      (p) => {
        if (
          p.guard ||
          p.safe > 0 ||
          (!p.bag.length && distance(p, bin(p.i)) < 2.48) ||
          p.hidden ||
          p.cage ||
          (p.pose && !dog) ||
          p.stun > 0
        )
          return false;
        let d = distance(a, p),
          front =
            (p.x - a.x) * Math.sin(a.angle) + (p.z - a.z) * Math.cos(a.angle);
        let limit =
          detect *
          (p.sneak ? 0.51 : 1) *
          (front < -0.2 && !dog ? 0.52 : 1) *
          (p.bag.length ? 1 : 0.85);
        return (d < limit || (p.noise > d && d < 7)) && canSee(g, a, p);
      },
      13,
    );
    if (victim) {
      a.target = victim.i;
      a.mad = dog ? 3.4 : 2.6;
      a.tx = victim.x;
      a.tz = victim.z;
    }
  }
  a.mad = Math.max(0, a.mad - dt);
  if (!a.mad || a.friend) a.target = -1;
  let target = g.players[a.target];
  if (
    target &&
    distance(a, target) < 1.05 &&
    target.y < 1.8 &&
    canSee(g, a, target) &&
    target.safe <= 0
  ) {
    if (cat) {
      drop(g, target, 3);
      noise(g, target, 12);
      shout(g, target, "Ambushed by the cat!", "hit");
    } else if (a.kind === 2 && g.rand() < 0.45) {
      target.safe = 5;
      target.energy = 100;
      shout(g, target, "A kid gave you snacks!", "grab");
    } else catchPlayer(g, target, a.kind);
    a.mad = 0;
    a.target = -1;
    a.stun = 2;
  }
  if (g.event === 11 && !patrol && !dog && !cat && !target) {
    a.tx = h.x;
    a.tz = 0;
  } else if (!a.mad && !a.invest && !a.friend && (!a.next || a.next < g.time)) {
    a.next = g.time + 3 + g.rand() * 5;
    a.tx = patrol ? (a.x > 0 ? -24 : 24) : h.x + (g.rand() - 0.5) * 16;
    a.tz = patrol ? 0 : h.z + (g.rand() - 0.5) * (dog ? 18 : 10);
  }
  let goal = { x: a.tx, z: a.tz };
  a.walking = distance(a, goal) > 0.38;
  if (!a.walking) return;
  let { x, z } = steer(g, a, goal),
    speed =
      (a.mad ? (dog ? 4.65 : a.kind === 3 ? 4.2 : 3.15) : dog ? 2.2 : 1.28) *
      [0.78, 1, 1.15][g.c.difficulty];
  a.angle = Math.atan2(x, z);
  slide(g.w, a, x * dt * speed, z * dt * speed);
}
export function missionProgress(g, p) {
  let mission = missions[g.c.mission];
  if (!mission) return [0, 1];
  let [, , , key, n] = mission,
    v = p[key];
  if (key === "shops")
    v = Math.min(
      p.score >= 800 ? 4 : 3,
      p.visited.toString(2).replaceAll("0", "").length,
    );
  if (key === "quiet") v = p.caught ? 0 : p.score;
  if (key === "final") v = p.piano ? p.score : 0;
  return [Math.min(v, n), n];
}
export function finish(g) {
  if (g.over) return;
  let ps = g.players,
    m = g.c.mode,
    total = ps.reduce((s, p) => s + p.score, 0),
    ids = ps.map((p) => p.i);
  if (g.c.mission >= 0) {
    let [v, n] = missionProgress(g, ps[0]);
    g.winner = v >= n ? [0] : [];
  } else if (m === 1) {
    let diff = ps[0].score + ps[2].score - ps[1].score - ps[3].score;
    g.winner = !diff ? ids : diff > 0 ? [0, 2] : [1, 3];
  } else if (m === 2)
    g.winner = total >= 3000 && ps.some((p) => p.piano) ? ids : [];
  else if (m === 4) {
    let k = g.items.find((o) => o.id === 20);
    g.winner = k.owner >= 0 ? [k.owner] : [];
  } else if (m === 5)
    g.winner = ps[0].count >= 7 || total - ps[0].score < 2000 ? [0] : [1, 2, 3];
  else if (m === 6) g.winner = [];
  else {
    let result = ps.map((p) => (m === 3 ? p.found.length : p.score));
    g.winner = ids.filter((i) => result[i] === Math.max(...result));
  }
  g.over = true;
}
export function tick(g, inputs = [], dt = DT) {
  if (g.over) return;
  g.time += dt;
  if (g.c.mode !== 6) g.left = Math.max(0, g.c.duration - g.time);
  if (g.time > g.next) {
    g.event =
      (g.event + 1 + Math.floor(g.rand() * (events.length - 1))) %
      events.length;
    g.until = g.time + 19;
    g.next = g.time + 43 + g.rand() * 10;
    message(g, events[g.event][0] + " · " + events[g.event][1], -1, "event");
    if (g.event === 9)
      for (let i = 0; i < 3; i++) {
        let o = g.items.find(
          (o, k) =>
            k > 7 + i * 15 &&
            o.owner < 0 &&
            ![20, 19, 3, 6, 11, 14, 46].includes(o.id),
        );
        if (o)
          Object.assign(o, {
            x: i * 7 - 7,
            z: 0,
            y: 8,
            owner: -1,
            rest: 0,
            id: 59,
          });
      }
  }
  if (g.time > g.until) g.event = -1;
  g.timers = g.timers.map((t) => Math.max(0, t - dt));
  g.heat = g.heat.map((h) => Math.max(0, h - dt * 2.2));
  g.traps = g.traps.filter((t) => (t.ttl -= dt) > 0);
  for (let p of g.players)
    stepPlayer(g, p, p.human ? inputs[p.i] || {} : rival(g, p, dt), dt);
  for (let [k, v] of g.w.props.entries()) {
    if (v.type === 3 || v.type === 9) {
      if (
        g.timers[k] > 0 &&
        Math.floor(g.time * 2) !== Math.floor((g.time - dt) * 2)
      ) {
        for (let a of g.actors)
          if (distance(a, v) < 12 && a.friend <= 0) {
            a.tx = v.x;
            a.tz = v.z;
            a.invest = 2;
            a.mad = 0;
            a.target = -1;
          }
      }
    }
  }
  for (let a of g.actors) inhabitant(g, a, dt);
  for (let o of g.items) {
    if (o.owner === -2 && (o.rest -= dt) <= 0) {
      Object.assign(o, g.w.spawns[o.i], { owner: -1, y: 0.4, last: -1 });
      continue;
    }
    if (o.owner !== -1) continue;
    ballistic(g, o, dt);
    if (o.last >= 0 && Math.hypot(o.vx, o.vz) > 4 && o.y < 2.1) {
      for (let a of g.actors)
        if (distance(a, o) < 1 && !a.stun) {
          if (
            (o.id === 6 && a.kind === 4) ||
            (o.id === 5 && a.kind === 5) ||
            (o.id === 27 && a.kind === 4)
          ) {
            a.friend = 16;
            a.mad = 0;
            shout(g, g.players[o.last], "New friend!", "bank");
          } else a.stun = 2;
          o.vx = o.vz = 0;
        }
      for (let p of g.players)
        if (p.i !== o.last && !p.safe && !p.guard && distance(p, o) < 0.95) {
          p.stun = 0.75;
          p.safe = 2;
          drop(g, p, 3);
          o.vx = o.vz = 0;
        }
    }
  }
  for (let v of g.cars) ballistic(g, v, dt);
  let m = g.c.mode,
    ps = g.players,
    total = ps.slice(1).reduce((s, p) => s + p.score, 0);
  if (
    g.left <= 0 ||
    (m === 2 && ps.some((p) => p.piano) && total + ps[0].score >= 3000) ||
    (m === 3 && ps.some((p) => p.found.length === 3)) ||
    (m === 5 && (ps[0].count >= 7 || total >= 2000))
  )
    finish(g);
}
export function awards(g) {
  const categories = [
    ["Heavy lifter", "heavy"],
    ["Sticky paws", "steals"],
    ["Snack attack", "food"],
    ["Public enemy", "caught"],
    ["Pitching ace", "throws"],
    ["Best friend", "assists"],
    ["Big spender", "score"],
    ["Pack rat", "count"],
    ["Troublemaker", "trouble"],
  ];
  let used = new Set();
  return g.players.map((p) => {
    const a = categories.find(
      ([t, k]) =>
        !used.has(t) && p[k] > 0 && g.players.every((q) => q[k] <= p[k]),
    );
    if (a) {
      used.add(a[0]);
      return a[0];
    }
    return p.caught ? "Repeat offender" : p.count ? "Quiet paws" : "Night owl";
  });
}
