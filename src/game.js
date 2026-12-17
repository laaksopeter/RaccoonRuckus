import { capture, escort, free, locked, captive, linedUp } from "./rescue.js";
import {
  downedRival,
  hoist,
  release,
  untangle,
  checkHit,
  tumble,
  syncRiders,
} from "./brawl.js";
import {
  asleep,
  noise,
  footsteps,
  creakUnder,
  household,
  inhabitant,
  resident,
  returnGlass,
  message,
} from "./stealth.js";
export { message } from "./stealth.js";
import {
  bin,
  clamp,
  distance,
  loot,
  rng,
  names,
  money,
  inside,
  fragile,
  weightOf,
  rides,
  actions,
  events,
  missions,
} from "./catalog.js";
import {
  visible,
  slide,
  floor,
  route,
  barrier,
  createWorld,
  syncFurniture,
} from "./world.js";
export const use = 1,
  toss = 2,
  jump = 4,
  dash = 8,
  sniff = 16,
  interact = 32,
  call = 64,
  playDead = 128,
  trap = 256,
  cycle = 512,
  setDown = 1024;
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
const motion = (o) => ({ ...o, y: o.y ?? 0, vx: 0, vz: 0, vy: 0 });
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
      safe: 0,
      ko: 0,
      brace: 0,
      knockouts: 0,
      heldBy: -1,
      holding: -1,
      tossed: false,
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
      wakes: 0,
      spotted: 0,
      hot: false,
      exposure: 0,
      chased: 0,
      stride: 0,
      board: false,
      lift: -1,
      pick: -1,
      progress: 0,
      delicate: false,
      clean: 0,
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
      carrier: -1,
      locks: 0,
      rattle: 0,
      penX: 0,
      penZ: 0,
      depart: 0,
      escapes: 0,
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
    damaged: false,
    supported: o.support !== undefined,
  }));
  const actors = w.actors.map(resident);
  const cars = w.vehicles.map((o) => ({ ...motion(o), owner: -1, angle: 0 }));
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
    sounds: [],
  };
}

const shout = (g, p, txt, kind) => message(g, txt, p.i, kind);
export const load = (g, p) =>
  p.bag.reduce((s, k) => s + loot[g.items[k].id][2], 0);
export const capacity = (p) => (p.ride < 0 ? 5 : [12, 2, 2, 3][p.ride % 4]);
export const bulk = (g, p) => p.bag.some((k) => weightOf(g.items[k]) >= 3);
export const value = (g, id) =>
  loot[id][1] *
  ((g.event === 2 && loot[id][2] >= 3) ||
  (g.event === 6 && [15, 16, 22, 26, 30, 44, 50, 52].includes(id))
    ? 2
    : g.event === 4 && id < 10
      ? 3
      : 1);
export const price = (g, o) =>
  Math.round(value(g, o.id) * (o.damaged ? 0.38 : 1));
export const bagValue = (g, p) =>
  p.bag.reduce((n, k) => n + price(g, g.items[k]), 0);
const canSee = (g, a, b) =>
  visible(g.w, a, b, 1.54, b.block !== undefined ? b.i : -1);
const cargo = (g, i) => g.items.filter((o) => o.owner === -3 - i);
const parked = (g, v) => v.owner === -1 && g.items[v.item].owner === -1;
export function propLocation(g, o) {
  if (o.item === null) return o;
  const item = g.items[o.item];
  return item.owner === -1 ? item : null;
}
const isParkedItem = (g, o) =>
  o.vehicle === undefined || parked(g, g.cars[o.vehicle]);
export function reach(o, p) {
  const x = Math.max(0, Math.abs(o.x - p.x) - (o.width || 0) / 2),
    z = Math.max(0, Math.abs(o.z - p.z) - (o.depth || 0) / 2);
  return Math.hypot(x, z);
}
function choices(g, p) {
  const entries = [];
  for (const o of g.items) {
    if (
      o.owner !== -1 ||
      o.y > 2.25 ||
      !isParkedItem(g, o) ||
      reach(o, p) > (o.width ? 1.18 : 1.82) ||
      !canSee(g, p, o)
    )
      continue;
    const d = distance(o, p),
      dot =
        ((o.x - p.x) * Math.sin(p.angle) + (o.z - p.z) * Math.cos(p.angle)) /
        (d || 1);
    let rank =
      d - 0.68 * dot + (o.rug ? 1.38 : o.block !== undefined ? 0.52 : 0);
    if (o.vehicle !== undefined && cargo(g, o.vehicle).length) rank -= 0.4;
    entries.push({ o, rank });
  }
  return entries.sort((a, b) => a.rank - b.rank).map((e) => e.o);
}
function nearItem(g, p) {
  if (p.lift >= 0) return g.items[p.lift];
  let all = choices(g, p);
  return all.find((o) => o.i === p.pick) || all[0];
}
function nearUse(g, p) {
  if (p.holding >= 0) return { label: "Let go" };
  const prisoner = nearest(
    g.players,
    p,
    (q) => q !== p && locked(q) && canSee(g, p, q),
    2.5,
  );
  if (prisoner && !p.guard) return { label: "Rescue", pal: prisoner };
  const opponent = downedRival(g, p);
  if (opponent) return { label: "Lift rival", opponent };
  if (p.ride >= 0)
    return {
      label: p.ride % 4 === 0 ? "Park cart" : "Hop off",
      ride: g.cars[p.ride],
    };
  if (p.help >= 0) return { label: "Let go", pal: g.players[p.help] };
  let pal = nearest(
    g.players,
    p,
    (q) => q !== p && !q.guard && bulk(g, q) && canSee(g, p, q),
    2.35,
  );
  if (pal) return { label: pal.cage ? "Rescue" : "Help carry", pal };
  let prop = null,
    at = null,
    min = 1.76;
  for (const o of g.w.props) {
    const pt = propLocation(g, o);
    if (!pt) continue;
    let d = distance(pt, p);
    if (d < min && canSee(g, p, pt)) {
      min = d;
      prop = o;
      at = pt;
    }
  }
  const ride = nearest(g.cars, p, (o) => parked(g, o) && canSee(g, p, o), 2.15);
  if (ride && (!prop || distance(ride, p) < min))
    return { label: rides[ride.type], ride };
  if (prop) return { label: actions[prop.type], prop, at };
  return null;
}
export function prompt(g, p) {
  const o = nearItem(g, p),
    v = nearUse(g, p);
  let grab = o ? loot[o.id][0] + " · " + money(price(g, o)) : "Grab";
  if (o?.vehicle !== undefined && cargo(g, o.vehicle).length)
    grab = "Unload cart";
  if (o && weightOf(o) >= 3) grab += " · Heavy";
  if (o && fragile(o.id)) grab += o.damaged ? " · Chipped" : " · Fragile";
  return {
    o,
    v,
    grab: p.guard
      ? "Tag thief"
      : p.cage
        ? "Wiggle out"
        : o
          ? grab
          : p.bag.length
            ? "Set down"
            : grab,
  };
}
function ballistic(g, o, dt) {
  if (o.owner !== -1 || o.supported) return;
  if (o.y <= 0 && !o.vx && !o.vz && !o.vy) return;
  o.vy -= 19 * dt;
  slide(g.w, o, o.vx * dt, o.vz * dt, 0.22, 0.36);
  const f = floor(g.w, o);
  o.y += o.vy * dt;
  if (o.y <= f) {
    if (o.vy < -4.8 && o.last >= 0) {
      const p = g.players[o.last];
      if (fragile(o.id) && !o.damaged && o.vy < -5.7) {
        o.damaged = true;
        shout(g, p, loot[o.id][0] + " chipped · " + money(price(g, o)), "hit");
      }
      noise(
        g,
        p,
        Math.min(36, 9 + weightOf(o) * 3 + (fragile(o.id) ? 11 : 0)),
        o,
        "crash",
      );
    }
    o.y = f;
    o.vy = o.vy < -4 ? -o.vy * 0.23 : 0;
    o.vx *= 0.78;
    o.vz *= 0.78;
    if (Math.hypot(o.vx, o.vz) < 0.28) o.vx = o.vz = 0;
  }
  if (o.block === undefined && !o.rug)
    o.spin += Math.hypot(o.vx, o.vz) * dt * 0.55;
}
function cancelLift(p) {
  p.lift = -1;
  p.progress = 0;
  p.pick = -1;
}
function emptySurface(g, o, p) {
  for (const child of g.items) {
    if (!child.supported || child.support !== o.i) continue;
    if (child.owner !== -1) {
      child.supported = false;
      continue;
    }
    child.supported = false;
    child.last = p.i;
    child.vx = (g.rand() - 0.5) * 3.2;
    child.vz = (g.rand() - 0.5) * 2.4;
    child.vy = 1.35;
  }
}
export function drop(g, p, power = 0) {
  if (!p.bag.length) return;
  const o = g.items[p.bag.pop()];

  const weight = weightOf(o),
    big = weight >= 3;
  let dx = Math.sin(p.angle),
    dz = Math.cos(p.angle);
  o.owner = -1;
  o.last = p.i;
  o.supported = false;
  o.x = p.x;
  o.z = p.z;
  o.y = p.y + 1;
  if (big) {
    // Set large objects down on open ground. They become cover again.
    let best = null;
    for (let i = 0; i < 48 && !best; i++) {
      const r = i % 2 === 0 ? 1 : -1,
        a = p.angle + (r * Math.ceil((i % 12) / 2) * Math.PI) / 6,
        offset = [2.42, 1.84, 3.08, 3.65][Math.floor(i / 12)];
      let x = p.x + Math.sin(a) * offset,
        z = p.z + Math.cos(a) * offset;
      let w = (o.width || 1.7) / 2,
        d = (o.depth || 1.32) / 2;
      if (
        Math.abs(x) + w > 29.95 ||
        Math.abs(z) + d > 24.9 ||
        !visible(g.w, p, { x, z }, 0.46)
      )
        continue;
      if (
        g.w.blocks.some(
          (b) =>
            b.active &&
            x + w > b.x1 &&
            x - w < b.x2 &&
            z + d > b.z1 &&
            z - d < b.z2,
        )
      )
        continue;
      if (
        g.players.some(
          (q) => Math.abs(x - q.x) < w + 0.41 && Math.abs(z - q.z) < d + 0.41,
        )
      )
        continue;
      best = { x, z };
    }
    if (o.block !== undefined && !best) {
      if (!power && p.ride < 0 && load(g, p) + weight <= 5) {
        p.bag.push(o.i);
        o.owner = p.i;
        shout(g, p, "No space · move away from the wall");
        return;
      }
      const origin = g.w.spawns[o.i];
      best = { x: origin.x, z: origin.z };
    }
    Object.assign(o, best || { x: p.x, z: p.z }, {
      vx: 0,
      vz: 0,
      vy: 0,
      y: 0,
      spin: 0,
    });
    noise(g, p, p.sneak && !power ? 3 : 16, o, "scrape");
    syncFurniture(g);
    return;
  }
  o.vx = dx * (power || 1.8);
  o.vz = dz * (power || 1.8);
  o.vy = power ? 4.55 : 0;
  if (power) {
    p.throws++;
    noise(g, p, 3);
    shout(g, p, "Catch!", "throw");
  } else {
    o.y = p.y + 0.32;
    noise(g, p, p.sneak ? 0.4 : 2.6);
  }
}
function dismount(g, p, spill = false) {
  if (p.ride < 0) return;
  let v = g.cars[p.ride],
    seat = g.items[v.item];
  if (v.type === 0 && !spill) {
    for (let k of p.bag) {
      let o = g.items[k];
      o.owner = -3 - v.i;
      o.x = p.x;
      o.z = p.z;
    }
    if (p.bag.length)
      shout(g, p, "Cart parked · " + money(bagValue(g, p)) + " inside");
    p.bag = [];
  }
  Object.assign(seat, {
    x: p.x,
    z: p.z,
    y: p.y,
    owner: -1,
    last: p.i,
    vx: 0,
    vz: 0,
    vy: 0,
  });
  v.owner = -1;
  p.ride = -1;
  while (load(g, p) > 5) drop(g, p, 2);
}
function take(g, p, o) {
  if (o.owner !== -1 || !isParkedItem(g, o)) return;
  if (o.last >= 0 && o.last !== p.i) p.steals++;
  p.bag.push(o.i);
  o.owner = p.i;
  o.supported = false;
  o.y = o.vx = o.vy = o.vz = 0;
  if (o.prop !== undefined) g.timers[o.prop] = 0;
  if (o.block !== undefined) {
    emptySurface(g, o, p);
    syncFurniture(g);
  }
  const weight = weightOf(o);
  const careful = p.lift === o.i ? p.delicate : p.sneak;
  const alarm =
    o.id === 82 ||
    (o.id === 60 && asleep(g.actors[o.house * 2])) ||
    (o.id === 13 && !careful);
  noise(
    g,
    p,
    alarm ? 66 : careful ? (weight >= 3 ? 5.8 : 1.1) : weight * 3.8 + 4,
    p,
    alarm ? "alarm" : weight >= 3 ? "scrape" : "grab",
  );
  if (alarm)
    shout(
      g,
      p,
      o.id === 82
        ? "Car alarm!"
        : o.id === 60
          ? "You took their bed!"
          : "Alarm clock!",
      "alarm",
    );
  else if (!p.hot)
    shout(g, p, loot[o.id][0] + " · " + money(price(g, o)), "grab");
}
function beginLift(g, p, o) {
  if (p.ride >= 0 && (Math.hypot(p.vx, p.vz) > 0.6 || p.ride % 4 !== 0)) {
    shout(
      g,
      p,
      p.ride % 4 === 0 ? "Stop the cart to load" : "Hop off to steal",
    );
    return;
  }
  if (p.ride >= 0 && (o.vehicle !== undefined || o.id === 82)) {
    shout(g, p, "Park your ride first");
    return;
  }
  if (o.vehicle !== undefined) {
    const goods = cargo(g, o.vehicle);
    if (goods.length) {
      const top = goods.at(-1);
      if (load(g, p) + weightOf(top) > capacity(p)) {
        shout(g, p, "Make room to unload");
        return;
      }
      top.owner = -1;
      take(g, p, top);
      return;
    }
  }
  if (load(g, p) + weightOf(o) > capacity(p)) {
    shout(g, p, "No room · stash it in a cart");
    return;
  }
  if (p.y > 0.24 && o.block !== undefined) {
    shout(g, p, "Stand beside it to lift");
    return;
  }
  p.pick = o.i;
  p.lift = o.i;
  p.progress = 0;
  p.delicate = p.sneak;
}
function advanceLift(g, p, dt) {
  const o = g.items[p.lift];
  if (!o) return;
  if (
    o.owner !== -1 ||
    !isParkedItem(g, o) ||
    reach(o, p) > (o.width ? 1.27 : 1.94) ||
    !canSee(g, p, o) ||
    p.stun ||
    p.dive ||
    p.hidden ||
    p.pose
  ) {
    cancelLift(p);
    return;
  }
  p.progress +=
    dt /
    ([0, 0.28, 0.5, 0.85, 1.2, 1.55][weightOf(o)] * (p.delicate ? 1.34 : 1));
  if (p.progress >= 1) {
    take(g, p, o);
    cancelLift(p);
  }
}

function catchPlayer(g, p, by, actor) {
  if (
    p.safe > 0 ||
    p.cage ||
    p.depart ||
    p.guard ||
    (!p.bag.length && distance(p, bin(p.i)) < 2.48)
  )
    return;
  p.caught++;
  untangle(g, p);
  p.ko = 0;
  const brain = g.brains[p.i];
  brain.skip = brain.target?.i ?? p.bag.at(-1);
  brain.avoid = household(g, p)?.i;
  brain.skipUntil = g.time + 13;
  brain.target = null;
  brain.hurry = false;
  brain.wait = 0;
  p.safe = 3.4;
  p.chased = 0;
  p.exposure = 0;
  p.hot = false;
  cancelLift(p);
  p.stun = 1.3;
  p.hidden = p.pose = p.dive = 0;
  p.help = -1;
  dismount(g, p, true);
  while (p.bag.length) drop(g, p, 2);
  p.vx = p.vz = p.y = p.vy = 0;
  if (actor && by !== 4) {
    capture(g, p, actor);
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
  if (p.lift >= 0) {
    cancelLift(p);
    return;
  }
  const o = preferred || nearItem(g, p);
  if (!o) {
    drop(g, p);
    return;
  }
  beginLift(g, p, o);
}
function bank(g, p) {
  if (
    !p.bag.length ||
    distance(p, bin(p.i)) > 2.2 ||
    p.guard ||
    p.chased > 0 ||
    p.ko ||
    p.cage
  )
    return;
  let sum = 0;
  const helper = g.players.find((q) => q.help === p.i && distance(q, p) < 3.8);
  for (let k of [...p.bag]) {
    let o = g.items[k],
      id = o.id;
    if (g.c.mode === 4 && id === 20) continue;
    let v = price(g, o);
    if (helper && loot[id][2] >= 3) {
      let half = Math.floor(v / 2);
      v -= half;
      if (!p.hot && !helper.hot && g.c.mode !== 4)
        half += Math.round(half * 0.25);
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
    o.rest =
      g.c.mode === 6
        ? 22
        : g.c.mode === 3 || (g.c.mission >= 0 && o.id < 60)
          ? 38
          : Infinity;
    p.bag.splice(p.bag.indexOf(k), 1);
  }
  if (!sum) return;
  let bonus = !p.hot && g.c.mode !== 4 ? Math.round(sum * 0.25) : 0;
  if (bonus) p.clean++;
  p.hot = false;
  p.score += sum + bonus;
  p.bankFlash = 1.2;
  shout(
    g,
    p,
    "Banked " + money(sum + bonus) + (bonus ? " · Quiet haul +25%" : ""),
    "bank",
  );
}
function operate(g, p) {
  cancelLift(p);
  const v = nearUse(g, p);
  if (!v) {
    shout(g, p, "Move closer to use");
    return;
  }
  if (v.opponent) {
    hoist(g, p, v.opponent);
    return;
  }
  if (v.pal) {
    if (v.pal.cage) {
      free(g, v.pal, p);
    } else {
      p.help = p.help >= 0 ? -1 : v.pal.i;
      shout(g, p, p.help < 0 ? "Let go" : "Team lift · stay close");
    }
    return;
  }
  if (v.ride) {
    if (p.ride >= 0) dismount(g, p);
    else {
      const goods = cargo(g, v.ride.i),
        limit = [12, 2, 2, 3][v.ride.type];
      if (
        p.bag.some(
          (i) => g.items[i].id === 82 || g.items[i].vehicle !== undefined,
        ) ||
        load(g, p) + goods.reduce((n, o) => n + weightOf(o), 0) > limit ||
        (v.ride.type !== 0 && bulk(g, p))
      ) {
        shout(g, p, "Too heavy for this ride");
        return;
      }
      for (let o of goods) {
        o.owner = p.i;
        p.bag.push(o.i);
      }
      g.items[v.ride.item].owner = -100;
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
      noise(g, p, 42, v.at, "alarm");
      for (let a of g.actors) if (distance(a, p) < 10) a.stun = 3;
      break;
    default:
      noise(g, p, 46, v.at, "alarm");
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
    "brace",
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
  ])
    p[k] = Math.max(0, p[k] - dt);
  p.noise = Math.max(0, p.noise - 6 * dt);
  if (p.cage || p.depart) {
    captive(g, p, dt, buttons & use, buttons & call, predict);
    return;
  }
  if (p.ko) {
    tumble(g, p, dt, !!(buttons & use), predict);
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
  p.sneak = !!input.sneak && p.ride < 0 && p.holding < 0;
  if (!predict && p.holding >= 0) {
    if (m > 0.1) p.angle = Math.atan2(dx, dz);
    if (buttons & (use | interact | toss | setDown))
      release(g, p, !!(buttons & toss));
  } else if (!predict) {
    if (buttons & cycle && !p.guard && p.lift < 0) {
      const list = choices(g, p);
      p.pick = list.length
        ? list[(list.findIndex((o) => o.i === p.pick) + 1 || 1) % list.length].i
        : -1;
    }
    if (buttons & setDown) {
      cancelLift(p);
      drop(g, p);
    }
    if (buttons & use) grab(g, p);
    if (buttons & toss) {
      cancelLift(p);
      drop(g, p, 11);
    }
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
    if (buttons & playDead && p.ride < 0 && !bulk(g, p) && p.chased <= 0)
      p.pose = 5;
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
  const large = bulk(g, p) || p.holding >= 0;
  if (!predict && p.lift >= 0) advanceLift(g, p, dt);
  if (!predict && p.pick >= 0 && p.lift < 0 && m > 0.1) p.pick = -1;
  let y = floor(g.w, p);
  if (
    buttons & jump &&
    !large &&
    p.ride < 0 &&
    p.lift < 0 &&
    p.y <= y + 0.01 &&
    p.vy <= 0
  ) {
    p.vy = g.event === 10 ? 10.6 : 7.8;
    if (!predict) noise(g, p, 4);
  }
  if (m > 0.1 && !p.dive) p.angle = Math.atan2(dx, dz);
  if (
    buttons & dash &&
    !large &&
    p.ride < 0 &&
    p.lift < 0 &&
    p.cool === 0 &&
    p.energy >= 15
  ) {
    p.dive = 0.25;
    p.cool = 1.35;
    p.energy -= 15;
    p.vx = Math.sin(p.angle) * 13;
    p.vz = Math.cos(p.angle) * 13;
    if (!predict) noise(g, p, 9);
  }
  let sprint =
    !large && p.ride < 0 && run && m > 0.1 && p.energy > 1 && !p.sneak;
  p.energy = clamp(
    p.energy + dt * (sprint && g.event !== 5 ? -14 : 10),
    0,
    100,
  );
  let weight = load(g, p);
  let helped = g.players.some((q) => q.help === p.i && distance(q, p) < 3.8);
  let rate =
    p.ride >= 0
      ? [5.45, 6.2, 8.65, 8.1][p.ride % 4] *
        Math.max(0.53, 1 - 0.047 * weight) *
        (household(g, p) ? 0.64 : 1)
      : (p.guard ? 5.5 : 5.1) *
        (p.sneak ? 0.49 : sprint ? 1.5 : 1) *
        (helped
          ? 1
          : Math.max(0.36, 1 - weight * (weight > 2 ? 0.126 : 0.062)));
  if (!p.human) rate *= [0.72, 0.92, 1.04][g.c.difficulty];
  if (p.holding >= 0) rate *= 0.58;
  if (p.lift >= 0) rate *= 0.06;
  if (p.bag.some((i) => g.items[i].id === 82) && !helped) rate *= 0.64;
  if (p.sneak && large && !helped && p.lift < 0) rate = Math.max(rate, 1.32);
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
  const beforeX = p.x,
    beforeZ = p.z;
  slide(g.w, p, p.vx * dt, p.vz * dt, 0.4);
  if (
    !predict &&
    p.ride >= 0 &&
    Math.hypot(p.vx, p.vz) > 4.2 &&
    Math.hypot(p.x - beforeX, p.z - beforeZ) < dt * 1.2
  ) {
    noise(g, p, 27, p, "crash");
    if (p.ride % 4 === 2) {
      dismount(g, p, true);
      p.stun = 0.87;
      drop(g, p, 3);
      shout(g, p, "Wipeout!", "hit");
    }
    p.vx = p.vz = 0;
  }
  p.vy -= 18 * dt;
  y = floor(g.w, p);
  p.y += p.vy * dt;
  if (p.y <= y) {
    if (!predict && !p.guard && p.vy < -5.7)
      noise(g, p, p.sneak ? 5 : 14, p, "thump");
    p.vy = 0;
    p.y = y;
  }
  if (predict) return;
  const h = household(g, p),
    board = creakUnder(h, p);
  if (board && !p.board && !p.sneak && p.y < 0.2) {
    noise(g, p, 18, p, "creak");
    if (!p.hot) shout(g, p, "Creak! Sneak over worn boards.", "stir");
  }
  p.board = !!board;
  footsteps(g, p, dt, weight, helped);
  if (p.ride >= 0) {
    const v = g.cars[p.ride];
    Object.assign(v, { x: p.x, z: p.z, y: p.y, angle: p.angle });
  }
  if (!h && !p.bag.length && !p.chased && distance(p, bin(p.i)) < 2.48)
    p.hot = false;

  for (let h of g.w.houses) if (inside(p, h)) p.visited |= 1 << h.i;
  if (p.dive)
    for (let v of g.cars)
      if (parked(g, v) && distance(v, p) < 1.4) {
        let o = g.items[v.item];
        o.vx = p.vx;
        o.vz = p.vz;
        o.vy = 3;
        o.last = p.i;
      }
  if (p.dive || p.ride === 3 || p.ride === 7)
    for (let q of g.players)
      if (q !== p && q.safe <= 0 && !q.guard && distance(q, p) < 1.2) {
        if (p.guard) catchPlayer(g, q, 7);
        else checkHit(g, p, q, drop, dismount, cancelLift);
      }
  if (!p.guard) {
    for (let t of g.traps)
      if (t.ttl > 0 && distance(t, p) < 1 && p.y < 0.4) {
        p.stun = 2;
        t.ttl = 0;
      }
    for (let [i, o] of g.w.props.entries()) {
      const at = propLocation(g, o);
      if (!at || distance(p, at) > 3) continue;
      if (
        o.type === 1 &&
        distance(p, at) < 1.1 &&
        !large &&
        p.ride < 0 &&
        p.y === 0
      ) {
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
  if (p.depart) return {};
  if (p.cage)
    return { b: locked(p) && linedUp(p) && g.rand() < 0.084 ? use : 0 };
  if (p.ko) return { b: g.rand() < 0.09 ? use : 0 };
  if (p.lift >= 0) return { sneak: p.delicate };
  if (g.time < brain.pauseUntil) return {};
  const home = household(g, p);
  const quiet =
    p.chased <= 0 &&
    p.type !== 5 &&
    (!!home ||
      g.w.houses.some(
        (h) => Math.abs(h.x - p.x) < 10.6 && Math.abs(h.z - p.z) < 9,
      ));
  if (p.chased > 0 && !p.bag.length && home) {
    const exit = { x: home.x, z: home.z + home.face * 9 };
    return { ...steer(g, p, exit), run: true };
  }
  if (p.guard) return {};
  if (g.time < (g.c.mode === 3 ? 5 : 1.6) + p.i * 0.52) return {};
  if (
    g.c.mode === 2 ||
    g.c.mode === 1 ||
    g.c.mode === 5 ||
    g.players.some((q) => q.human && q.cage && q.howl)
  ) {
    const partner = nearest(
      g.players,
      p,
      (q) =>
        q.human &&
        !q.guard &&
        (g.c.mode !== 1 || p.i % 2 === q.i % 2) &&
        ((locked(q) && (q.howl || [1, 2, 5].includes(g.c.mode))) ||
          (load(g, q) >= 3 && q.howl > 0)),
      35,
    );
    if (partner && (!load(g, p) || (partner.cage && partner.howl))) {
      if (distance(p, partner) < 2.4 && canSee(g, p, partner)) {
        if (partner.cage) {
          free(g, partner, p);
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
        if (
          o.owner !== -1 ||
          n + weightOf(o) > 5 ||
          o.vehicle !== undefined ||
          o.yard ||
          o.id === 82 ||
          o.id === 60 ||
          o.prop !== undefined ||
          o.rug ||
          o.id === 83
        )
          continue;
        if (o.block !== undefined && p.type !== 6) continue;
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
        if (brain.skipUntil > g.time) {
          if (o.i === brain.skip) score -= 100;
          if (brain.avoid !== undefined && o.house === brain.avoid) score -= 17;
        }
        if (o.house !== undefined && p.type !== 5) {
          const resident = g.actors[o.house * 2];
          if (!asleep(resident)) score -= resident.mad ? 14 : 6;
          if (!asleep(g.actors[o.house * 2 + 1])) score -= 7;
        }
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
    if (
      reach(target, p) < (target.width ? 1 : 1.65) &&
      canSee(g, p, target) &&
      target.y < 2.2
    ) {
      p.sneak = quiet;
      grab(g, p, target);
      brain.pauseUntil = g.time + [1.2, 0.86, 0.42][g.c.difficulty];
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
      if (q.cage) free(g, q, p);
      else p.help = q.i;
    }
  }
  if (p.help >= 0 && load(g, g.players[p.help]) >= 3) return {};
  return {
    ...steer(g, p, target),
    b,
    run: p.type !== 7 && p.energy > 28 && g.c.difficulty > 0,
    sneak: quiet || (p.type === 7 && p.noise > 2),
  };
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
            o.owner === -1 &&
            o.id < 60 &&
            o.block === undefined &&
            o.support === undefined &&
            o.prop === undefined &&
            ![20, 19, 3, 6, 11, 14, 46].includes(o.id),
        );
        if (o)
          Object.assign(o, {
            x: i * 7 - 7,
            z: 0,
            y: 8,
            owner: -1,
            rest: 0,
            damaged: false,
            supported: o.support !== undefined,
            id: 59,
          });
      }
  }
  if (g.time > g.until) g.event = -1;
  g.timers = g.timers.map((t) => Math.max(0, t - dt));
  g.heat = g.heat.map((h) => Math.max(0, h - dt * 3.55));
  g.traps = g.traps.filter((t) => (t.ttl -= dt) > 0);
  g.sounds = g.sounds.filter((s) => g.time - s.t < 0.82);
  for (let p of g.players) {
    p.exposure = 0;
    p.chased = Math.max(0, p.chased - dt);
    stepPlayer(g, p, p.human ? inputs[p.i] || {} : rival(g, p, dt), dt);
  }
  syncRiders(g);
  for (let [k, v] of g.w.props.entries()) {
    if (
      ![3, 9].includes(v.type) ||
      !g.timers[k] ||
      Math.floor(g.time) === Math.floor(g.time - dt)
    )
      continue;
    const at = propLocation(g, v);
    if (at) noise(g, null, 19, at, "radio");
  }
  for (let a of g.actors) {
    if (a.phase === "escort") escort(g, a, dt);
    else inhabitant(g, a, dt, catchPlayer, drop);
  }
  for (const h of g.w.houses) returnGlass(g, h);
  for (let p of g.players) bank(g, p);

  for (let o of g.items) {
    if (o.owner === -2 && (o.rest -= dt) <= 0) {
      Object.assign(o, g.w.spawns[o.i], {
        owner: -1,
        last: -1,
        damaged: false,
        spin: 0,
      });
      o.supported = o.support !== undefined && g.items[o.support].owner === -1;
      if (!o.supported && o.support !== undefined) o.y = 0;
      continue;
    }
    if (o.owner !== -1) continue;
    ballistic(g, o, dt);
    if (o.vehicle !== undefined)
      Object.assign(g.cars[o.vehicle], { x: o.x, z: o.z, y: o.y });
    if (
      o.last >= 0 &&
      o.vehicle === undefined &&
      o.y < 1.7 &&
      Math.hypot(o.vx, o.vz) > 1.5
    ) {
      const v = nearest(g.cars, o, (v) => v.type === 0 && parked(g, v), 1.28);
      if (
        v &&
        cargo(g, v.i).reduce((n, q) => n + weightOf(q), 0) + weightOf(o) <= 12
      ) {
        o.owner = -3 - v.i;
        o.vx = o.vy = o.vz = 0;
        shout(g, g.players[o.last], "Landed in the cart!", "grab");
        continue;
      }
    }
    if (o.last >= 0 && Math.hypot(o.vx, o.vz) > 4 && o.y < 2.1) {
      for (let a of g.actors)
        if (distance(a, o) < 1 && !a.stun && a.phase !== "escort") {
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
        if (
          p.i !== o.last &&
          !p.safe &&
          !p.guard &&
          !p.cage &&
          !p.depart &&
          !p.ko &&
          distance(p, o) < 0.95
        ) {
          p.stun = 0.75;
          p.safe = 2;
          drop(g, p, 3);
          o.vx = o.vz = 0;
        }
    }
  }
  syncFurniture(g);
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
    ["Quiet paws", "clean"],
    ["Brawler", "knockouts"],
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
