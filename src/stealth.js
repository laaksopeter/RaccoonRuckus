import { inside, clamp, distance, atHome, loot } from "./catalog.js";
import { route, slide, visible } from "./world.js";

export const sipping = -101;
export const asleep = (a) => a.phase === "sleep";
export const pet = (a) => a.kind === 4 || a.kind === 5;
export const household = (g, p) => g.w.houses.find((h) => inside(p, h));
export const ownerAt = (g, i) => g.actors[i * 2];
export const describe = (a) =>
  ({
    sleep: a.wake >= 60 ? "Stirring" : "Asleep",
    rise: "Waking up",
    water: "Getting water",
    drink: a.wait < 1.82 ? "Looking back" : "Drinking",
    missing: "Where’s my glass?",
    back: "Going to bed",
    look: "Investigating",
    search: "Searching",
    chase: "Chasing",
    patrol: "On patrol",
    friendly: "Distracted",
  })[a.phase] || "Awake";
export function message(g, txt, p = -1, kind = "pop") {
  g.feed.push({ n: ++g.seq, txt, p, kind, t: g.time });
  if (g.feed.length > 10) g.feed.shift();
}
export function resident(a, i) {
  const patrol = a.kind === 6;
  return {
    ...a,
    i,
    angle: a.home < 2 ? 0 : Math.PI,
    mad: 0,
    target: -1,
    invest: 0,
    tx: a.x,
    tz: a.z,
    stun: 0,
    walking: false,
    friend: 0,
    phase: patrol ? "patrol" : "sleep",
    wake: 0,
    wait: 0,
    due: [13, 3, 34, 23][a.home] ?? 0,
    focus: [0, 0, 0, 0],
    lastHeard: -10,
    spot: 0,
    listenX: a.x,
    listenZ: a.z,
    lookTime: 0,
    stuck: 0,
  };
}
export function rugUnder(g, p) {
  return g.w.rugs.some((k) => {
    const o = g.items[k];
    return (
      o.owner === -1 &&
      Math.abs(p.x - o.x) < o.width / 2 &&
      Math.abs(p.z - o.z) < o.depth / 2
    );
  });
}
export function creakUnder(h, p) {
  return h?.boards.some(
    (b) => Math.abs(b.x - p.x) < 1.96 && Math.abs(b.z - p.z) < 0.44,
  );
}
export function patrolActive(g) {
  return g.event === 7 || g.actors.at(-1).phase === "escort";
}
export function sight(g, a) {
  let radius = pet(a) ? 5.45 : a.kind === 6 ? 10 : 8.4;
  if (g.event === 0 && a.kind !== 4) radius *= 0.54;
  if (g.event === 3 && a.kind === 4) radius *= 1.65;
  if (a.phase === "drink") radius *= 0.7;
  if (a.mad) radius += 1.95;
  return { radius, half: pet(a) ? 1.28 : a.phase === "drink" ? 0.68 : 1.02 };
}
export function canSpot(g, a, p) {
  if (
    asleep(a) ||
    a.phase === "rise" ||
    a.phase === "escort" ||
    a.stun > 0 ||
    a.friend > 0 ||
    p.hidden ||
    p.guard ||
    p.cage ||
    p.depart ||
    p.safe > 0 ||
    atHome(p) ||
    (p.pose && a.kind === 5)
  )
    return false;
  const home = g.w.houses[a.home];
  // Residents defend their own house and porch. Pursuit can spill briefly into the street.
  if (home && distance(p, home) > (a.target === p.i ? 14 : 12.5)) return false;
  const d = distance(p, a),
    { radius, half } = sight(g, a);
  if (d > radius) return false;
  const dot = (p.x - a.x) * Math.sin(a.angle) + (p.z - a.z) * Math.cos(a.angle);
  if (d > (a.kind === 4 ? 1.94 : 1.01) && dot < Math.cos(half) * d)
    return false;
  // A crouching raccoon disappears below counters. Tall cargo still sticks out.
  const low =
    p.sneak &&
    p.ride < 0 &&
    p.y < 0.19 &&
    !p.bag.some((i) => loot[g.items[i].id][2] >= 3);
  return visible(g.w, a, p, low ? 0.72 : 1.53);
}
function readyForBed(g, h) {
  const bed = g.items[h.bed];
  return bed.owner === -1 && distance(bed, g.w.spawns[h.bed]) < 0.8;
}
// The glass moves with the drinker, then returns to whatever is left of the counter.
export function returnGlass(g, h) {
  const cup = g.items[h.glass];
  if (cup.owner !== sipping || ownerAt(g, h.i).phase === "drink") return;
  cup.owner = -1;
  if (!cup.supported) cup.y = 0;
}
function wake(g, a, reason, p) {
  if (!asleep(a)) return;
  a.phase = "rise";
  a.wait = pet(a) ? 0.38 : reason === "routine" ? 1.42 : 0.8;
  a.reason = reason;
  a.wake = 100;
  if (reason === "routine") return;
  if (!pet(a)) {
    g.heat[a.home] = Math.max(37, g.heat[a.home]);
    if (p) {
      p.wakes++;
      p.hot = true;
      message(g, "You woke the resident!", p.i, "wake");
    }
  } else if (p)
    message(
      g,
      a.kind === 4 ? "The dog woke up!" : "The cat woke up!",
      p.i,
      "bark",
    );
}
// Loudness is measured at the source. A landing bottle makes a sound where it lands.
export function noise(g, p, volume, at = p, kind = "noise") {
  if (g.event === 1 && kind !== "alarm") volume *= 0.26;
  const h = household(g, at);
  if (p) {
    p.trouble += volume;
    if (at === p || distance(p, at) < 1.4) p.noise = Math.max(p.noise, volume);
  }
  if (volume >= 5) {
    g.sounds.push({ x: at.x, z: at.z, n: volume, t: g.time, kind });
    if (g.sounds.length > 9) g.sounds.shift();
  }
  if (h) g.heat[h.i] = Math.min(100, g.heat[h.i] + volume * 0.5);
  for (const a of g.actors) {
    if (
      a.phase === "escort" ||
      a.friend > 0 ||
      a.stun > 0 ||
      (a.kind === 6 && !patrolActive(g))
    )
      continue;
    const home = g.w.houses[a.home],
      same = home && inside(at, home);
    if (home && !same && distance(home, at) > 13.8 && kind !== "alarm")
      continue;
    const ear = asleep(a) && !pet(a) ? g.items[home.bed] : a;
    const d = distance(ear, at);
    if (d > Math.max(6, volume * 1.28) && !same) continue;
    const occluded = !visible(g.w, ear, at, 1.85);
    const outdoors =
      (!same && home && inside(a, home)) ||
      (h && h.i !== a.home && !inside(a, h));
    let strength =
      volume *
      (same
        ? Math.max(0.58, 1 - d * 0.044)
        : Math.max(0, 1 - d / (volume * 1.32 + 1)));
    if (occluded) strength *= same ? 0.78 : 0.58;
    if (outdoors) strength *= kind === "alarm" ? 0.94 : 0.34;
    if (kind === "alarm" && (d < 16 || (home && distance(home, at) < 14)))
      strength = Math.max(strength, 39);
    if (strength < 0.94) continue;
    const factor = [0.72, 1, 1.25][g.c.difficulty] * (pet(a) ? 1.17 : 1);
    if (asleep(a)) {
      const before = a.wake;
      a.wake = clamp(a.wake + strength * 3.74 * factor, 0, 100);
      if (before < 60 && a.wake >= 60 && a.wake < 100 && p && !pet(a))
        message(g, "Stirring! Stop or sneak.", p.i, "stir");
      if (a.wake < 100) {
        a.lastHeard = g.time;
        continue;
      }
      wake(g, a, "noise", p);
    }
    if (strength < 1.42 || a.mad > 0 || (home && distance(home, at) > 14))
      continue;
    a.lastHeard = g.time;
    a.invest = clamp(3.2 + strength * 0.32, 4, 10);
    a.listenX = at.x;
    a.listenZ = at.z;
    if (a.phase !== "rise") {
      a.phase = "look";
      a.tx = at.x;
      a.tz = at.z;
      a.lookTime = 0;
    }
  }
}
export function footsteps(g, p, dt, weight, helped) {
  if (p.guard || p.y > 0.23 || !p.walking) return;
  const h = household(g, p),
    ride = p.ride < 0 ? -1 : p.ride % 4;
  const carpet = h && rugUnder(g, p);
  let speed = Math.hypot(p.vx, p.vz);
  p.stride -= speed * dt;
  if (p.stride > 0) return;
  p.stride = ride >= 0 ? 1.64 : 1.12;
  let n =
    ride >= 0
      ? [8.3, 10, 14, 22][ride]
      : p.sneak
        ? 0.92
        : speed > 5.55
          ? 13
          : 6.35;
  if (weight >= 3)
    n += ride === 0 ? 1 : helped ? 0.65 : weight * (p.sneak ? 0.68 : 1.14);
  if (carpet) n *= 0.24;
  if (!h && ride < 0) n *= 0.46;
  noise(g, p, n, p, ride >= 0 ? "wheels" : weight >= 3 ? "scrape" : "step");
}
function turn(a, bearing, dt) {
  const delta = Math.atan2(
    Math.sin(bearing - a.angle),
    Math.cos(bearing - a.angle),
  );
  a.angle += clamp(delta, -dt * 5.9, dt * 5.9);
}
export function walk(g, a, speed, dt) {
  let t = { x: a.tx, z: a.tz };
  if (distance(a, t) < 0.39) {
    a.walking = false;
    return true;
  }
  let next = route(g.w, a, t);
  let x = next.x - a.x,
    z = next.z - a.z,
    n = Math.hypot(x, z) || 1;
  turn(a, Math.atan2(x, z), dt);
  const ox = a.x,
    oz = a.z;
  slide(g.w, a, (x / n) * speed * dt, (z / n) * speed * dt);
  a.walking = Math.hypot(a.x - ox, a.z - oz) > 0.002;
  a.stuck = a.walking ? 0 : a.stuck + dt;
  return a.stuck > 1.45;
}
function destination(a, t) {
  a.tx = t.x;
  a.tz = t.z;
  a.stuck = 0;
}
function inspect(g, a, dt) {
  let victim = null,
    best = 0;
  for (const p of g.players) {
    const seen = canSpot(g, a, p);
    const d = distance(a, p);
    let suspicion = a.focus[p.i];
    if (seen) {
      const speed = p.ko
        ? 2.85
        : p.ride >= 0 || p.dive
          ? 4.1
          : p.sneak
            ? 0.76
            : p.walking
              ? 1.83
              : 1.25;
      const light =
        (p.sneak && p.pose ? 0.5 : 1) * (d < 2.1 ? 2.6 : d < 4 ? 1.44 : 1);
      suspicion = Math.min(
        1,
        suspicion + dt * speed * light * [0.76, 1, 1.2][g.c.difficulty],
      );
      if (d < 1 && !(p.pose && !pet(a))) suspicion = 1;
      if (suspicion >= 1 || a.target === p.i) {
        let priority = (a.target === p.i ? 18 : 12) - d;
        if (priority > best) {
          best = priority;
          victim = p;
        }
      }
    } else suspicion = Math.max(0, suspicion - dt * 0.83);
    a.focus[p.i] = suspicion;
    p.exposure = Math.max(p.exposure, suspicion);
  }
  if (victim) {
    if (a.target !== victim.i) {
      if (victim.chased <= 0) {
        message(g, "Spotted! Break line of sight.", victim.i, "alarm");
        victim.spotted++;
      }
      if (a.kind === 4) noise(g, victim, 28, a, "bark");
    }
    victim.chased = 2.6;
    victim.hot = true;
    if (a.home >= 0) g.heat[a.home] = Math.min(100, g.heat[a.home] + dt * 7);
    a.phase = "chase";
    a.target = victim.i;
    a.mad = 2.6;
    a.invest = 0;
    a.tx = victim.x;
    a.tz = victim.z;
    return victim;
  }
  return null;
}
export function inhabitant(g, a, dt, catchPlayer, drop) {
  let h = g.w.houses[a.home],
    animal = pet(a),
    dog = a.kind === 4,
    patrol = a.kind === 6;
  a.stun = Math.max(0, a.stun - dt);
  a.friend = Math.max(0, a.friend - dt);
  a.wait = Math.max(0, a.wait - dt);
  if (a.stun || (patrol && !patrolActive(g))) {
    a.walking = false;
    a.target = -1;
    a.mad = 0;
    a.focus.fill(0);
    return;
  }
  if (asleep(a)) {
    a.walking = false;
    if (g.time - a.lastHeard > 1.5) a.wake = Math.max(0, a.wake - dt * 7.4);
    if (!animal && (g.time >= a.due || g.event === 11 || !readyForBed(g, h)))
      wake(g, a, "routine");
    return;
  }
  if (a.phase === "rise") {
    if (a.wait > 0) return;
    if (a.invest) {
      a.phase = "look";
      a.tx = a.listenX;
      a.tz = a.listenZ;
    } else {
      a.phase = "water";
      destination(a, h.kitchen);
    }
  }
  if (a.friend > 0) {
    a.phase = "friendly";
    a.target = -1;
    a.mad = a.invest = 0;
    a.focus.fill(0);
    walk(g, a, 2.6, dt);
    return;
  }
  if (a.phase === "friendly") a.phase = "back";
  // A search never blinds a resident. They only chase a raccoon they actually see.
  const victim = inspect(g, a, dt);
  if (
    victim &&
    distance(a, victim) < 1.13 &&
    victim.y < 1.78 &&
    victim.heldBy < 0
  ) {
    if (a.kind === 5) {
      drop(g, victim, 3);
      noise(g, victim, 19, a, "bark");
      message(g, "The cat swatted your loot!", victim.i, "hit");
      victim.safe = 1.3;
    } else catchPlayer(g, victim, a.kind, a);
    if (a.phase === "escort") return;
    a.focus.fill(0);
    a.mad = 0;
    a.phase = "search";
    a.invest = 4;
    a.target = -1;
    a.stun = 1.28;
    return;
  }
  if (a.mad > 0 && !victim) {
    a.mad = Math.max(0, a.mad - dt);
    if (!a.mad) {
      a.phase = "search";
      a.invest = 4.5;
      a.target = -1;
      a.lookTime = 0;
    }
  }
  if (a.mad) {
    walk(
      g,
      a,
      (dog ? 7.3 : animal ? 5.9 : patrol ? 7 : 5.82) *
        [0.81, 1, 1.13][g.c.difficulty],
      dt,
    );
    if (!a.walking) a.angle += dt * 1.36;
    return;
  }
  if (a.invest > 0) {
    a.invest = Math.max(0, a.invest - dt);
    if (walk(g, a, animal ? 3.95 : 3.32, dt)) {
      a.phase = "search";
      a.lookTime += dt;
      a.angle += dt * 1.64;
    }
    if (!a.invest) a.phase = patrol ? "patrol" : "back";
    return;
  }
  if (patrol) {
    if (a.phase !== "patrol" || distance(a, { x: a.tx, z: a.tz }) < 0.55) {
      destination(a, { x: a.x > 0 ? -24 : 24, z: 0 });
      a.phase = "patrol";
    }
    walk(g, a, 2.5, dt);
    return;
  }
  if (g.event === 11) {
    destination(a, { x: h.x, z: 0 });
    walk(g, a, 2.88, dt);
    a.phase = "back";
    return;
  }
  if (a.phase === "water") {
    if (walk(g, a, 1.72, dt)) {
      const glass = g.items[h.glass];
      if (glass.owner === -1 && glass.supported) {
        glass.owner = sipping;
        a.phase = "drink";
        a.wait = 6.25;
      } else {
        a.phase = "missing";
        a.wait = 5;
      }
    }
    return;
  }
  if (a.phase === "drink" || a.phase === "missing") {
    const bearing =
      a.phase === "missing"
        ? Math.atan2(h.side, h.face * Math.cos(a.wait * 2.3))
        : a.wait < 1.82
          ? Math.atan2(h.side * 0.63, h.face)
          : Math.atan2(-h.side * (a.wait > 5 ? 0.39 : 1.28), -h.face);
    turn(a, bearing, dt);
    if (!a.wait) a.phase = "back";
    return;
  }
  const rest = animal ? h.pet : h.bedside;
  if (a.tx !== rest.x || a.tz !== rest.z) destination(a, rest);
  a.phase = "back";
  if (walk(g, a, 1.89, dt)) {
    if (!animal && !readyForBed(g, h)) {
      a.phase = "water";
      destination(a, h.kitchen);
      return;
    }
    a.phase = "sleep";
    a.due = g.time + 21 + g.rand() * 18;
    a.wake = 0;
    a.focus.fill(0);
    a.stuck = 0;
  }
}
