import { atHome, distance } from "./catalog.js";
import { slide, visible, floor } from "./world.js";
import { message, noise } from "./stealth.js";

export function opponents(g, p, q) {
  if (p === q || p.guard || q.guard || g.c.mode === 2 || g.c.mode === 5)
    return false;
  return g.c.mode !== 1 || p.i % 2 !== q.i % 2;
}

export function downedRival(g, p) {
  if (p.ride >= 0 || p.bag.length || p.guard || p.ko || p.heldBy >= 0) return;
  return g.players.find(
    (q) =>
      q.ko > 0.35 &&
      q.heldBy < 0 &&
      !q.tossed &&
      opponents(g, p, q) &&
      distance(q, p) < 1.94 &&
      visible(g.w, p, q, 0.75),
  );
}

export function hoist(g, p, q) {
  p.holding = q.i;
  q.heldBy = p.i;
  q.tossed = true;
  q.vx = q.vz = q.vy = 0;
  p.dive = 0;
  message(g, "Aim and throw! Grab to put down.", p.i, "grab");
  message(g, "Tap Grab to wriggle free!", q.i, "hit");
}

export function release(g, p, throwing = false) {
  const q = g.players[p.holding];
  if (!q) return;
  q.heldBy = p.holding = -1;
  q.y = 1.2 + p.y;
  if (throwing) {
    q.angle = p.angle + Math.PI;
    q.vx = Math.sin(p.angle) * 10.4;
    q.vz = Math.cos(p.angle) * 10.4;
    q.vy = 3.8;
    q.ko = Math.max(1.38, q.ko);
    p.throws++;
    message(g, "Flying raccoon!", p.i, "throw");
  }
}
export function untangle(g, p) {
  release(g, p);
  if (p.heldBy >= 0) release(g, g.players[p.heldBy]);
}

export function checkHit(g, p, q, drop, dismount, cancelLift) {
  if (
    !opponents(g, p, q) ||
    atHome(q) ||
    q.brace > 0 ||
    q.cage ||
    q.depart ||
    q.safe ||
    q.hidden ||
    q.ko ||
    Math.abs(q.y - p.y) > 1.4 ||
    !visible(g.w, p, q, 0.6)
  )
    return;
  // A glancing pass or a parked mower is harmless.
  if (
    Math.hypot(p.vx, p.vz) < 4.5 ||
    (q.x - p.x) * p.vx + (q.z - p.z) * p.vz < -0.5
  )
    return;
  untangle(g, q);
  cancelLift(q);
  dismount(g, q, true);
  q.pose = 0;
  q.help = -1;
  q.dive = 0;
  q.sneak = q.walking = q.tossed = false;
  // Brace prevents repeated hits. It never shields the target from a resident.
  q.ko = 3.15;
  q.brace = 6.3;
  q.angle = p.angle + Math.PI;
  q.vx = Math.sin(p.angle) * 8.8;
  q.vz = Math.cos(p.angle) * 8.8;
  q.vy = 3.7;
  q.y += 0.08;
  p.vx *= -0.18;
  p.vz *= -0.18;
  p.dive = 0;
  p.knockouts++;
  // The crown must come loose even when buried under smaller loot.
  if (g.c.mode === 4) {
    const i = q.bag.findIndex((k) => g.items[k].id === 20);
    if (i >= 0) q.bag.push(...q.bag.splice(i, 1));
  }
  drop(g, q, 4);
  noise(g, p, 26, q, "thump");
  message(g, "Knocked out! Tap Grab to recover.", q.i, "hit");
  message(g, "Knocked out " + q.name + "!", p.i, "thump");
}

export function tumble(g, p, dt, struggle, predict) {
  p.ko = Math.max(0, p.ko - dt - (struggle ? 0.33 : 0));
  const holder = g.players[p.heldBy];
  if (holder) {
    if (p.ko > 0) return;
    if (!predict) release(g, holder);
  }
  slide(g.w, p, p.vx * dt, p.vz * dt, 0.4, 0.28);
  p.vy -= 18 * dt;
  const ground = floor(g.w, p);
  p.y += p.vy * dt;
  if (p.y <= ground) {
    if (p.vy < -4 && !predict) noise(g, p, 17, p, "thump");
    p.y = ground;
    p.vy = p.vy < -4 ? -p.vy * 0.26 : 0;
  }
  const drag = Math.exp(-dt * (p.y > ground + 0.02 ? 1.85 : 10));
  p.vx *= drag;
  p.vz *= drag;
  if (!p.ko) {
    p.vx = p.vz = 0;
    p.brace = Math.max(p.brace, 2.4);
  }
}

export function syncRiders(g) {
  for (const p of g.players) {
    if (p.heldBy < 0) continue;
    const holder = g.players[p.heldBy];
    if (holder.stun || holder.cage || holder.ko) {
      release(g, holder);
      continue;
    }
    p.x = holder.x;
    p.z = holder.z;
    p.y = holder.y + 1.53;
    p.angle = holder.angle + Math.PI * 0.5;
  }
}
