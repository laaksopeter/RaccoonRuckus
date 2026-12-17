import { bin, clamp, distance } from "./catalog.js";
import { message, walk } from "./stealth.js";
import { barrier } from "./world.js";

export const locked = (p) => p.cage > 0 && p.carrier < 0;
export const needle = (p) => 0.5 + 0.5 * Math.sin(p.cage * 3.68);
export const linedUp = (p) => Math.abs(needle(p) - 0.5) < 0.21;

export function capture(g, p, a) {
  const h =
    g.w.houses[a.home] ||
    g.w.houses.reduce((h, b) => (distance(p, b) < distance(p, h) ? b : h));
  p.safe = 0;
  p.stun = 0;
  p.howl = 0;
  p.walking = p.sneak = false;
  p.cage = [32, 26, 22][g.c.difficulty];
  p.locks = p.rattle = 0;
  p.carrier = a.i;
  p.y = 0.55;
  p.penZ = h.z + h.face * 8.45;
  const offsets = [4.95, -4.95, 7.95, -7.95, 0, 2.54, -2.54];
  const slots = offsets.map((d) => h.x + h.side * d);
  p.penX =
    slots.find(
      (x) =>
        !barrier(g.w, null, x, p.penZ, 0.66) &&
        !g.players.some(
          (q) =>
            q !== p &&
            q.cage &&
            q.penZ === p.penZ &&
            Math.abs(x - q.penX) < 2.4,
        ),
    ) ?? h.x;
  Object.assign(a, {
    tx: p.penX,
    tz: p.penZ,
    phase: "escort",
    mad: 0,
    invest: 0,
    target: p.i,
    stuck: 0,
    wait: 0,
    stun: 0,
  });
  a.focus.fill(0);
  message(g, "Caught! Call for help while they carry you.", p.i, "hit");
}

// Keep the countdown running while the resident walks to the cage.
export function escort(g, a, dt) {
  const p = g.players[a.target];
  if (p?.carrier === a.i && p.cage > 0) {
    const arrived = walk(g, a, 3.42, dt);
    p.x = a.x + Math.sin(a.angle) * 0.79 + Math.cos(a.angle) * 0.36;
    p.z = a.z + Math.cos(a.angle) * 0.79 - Math.sin(a.angle) * 0.36;
    p.angle = a.angle;
    if (!arrived && p.cage > [22, 16, 12][g.c.difficulty]) return;
    // If players blocked the route with furniture, set the trap down here.
    if (distance(a, { x: p.penX, z: p.penZ }) > 1.1) {
      p.penX = a.x;
      p.penZ = a.z;
    }
    p.x = p.penX;
    p.z = p.penZ;
    p.y = 0;
    p.carrier = -1;
    message(g, "Open three latches! Grab in the green.", p.i, "latch");
  }
  a.target = -1;
  a.phase = a.kind === 6 ? "patrol" : "back";
  a.stun = 0.48;
}

export function free(g, p, helper) {
  if (!locked(p)) return;
  p.cage = p.howl = p.rattle = p.locks = 0;
  p.safe = 4;
  p.brace = 4;
  p.escapes++;
  if (helper) {
    helper.assists++;
    message(g, helper.name + " freed " + p.name + "!", -1, "freed");
  } else message(g, "You're out! Get moving.", p.i, "freed");
}

// The truck arrives alongside the cage. A missed rescue costs time, never a seat.
export function vanPosition(p) {
  const side = Math.sign(p.penX) || 1;
  const u = p.depart > 0 ? 1 : clamp(1 - p.cage / 6, 0, 1);
  const x = side * 33 + (p.penX - side * 33) * (1 - (1 - u) ** 2);
  return {
    x:
      x -
      side * (Math.abs(p.penX) + 27) * (p.depart ? 1 - p.depart / 5 : 0) ** 2,
    z: Math.sign(p.penZ) * 1.02,
    angle: (side * Math.PI) / 2,
  };
}
export function captive(g, p, dt, grab, call, predict) {
  if (p.depart > 0) {
    p.depart = Math.max(0, p.depart - dt);
    if (predict) return;
    if (!p.depart) {
      const b = bin(p.i);
      p.x = b.x * 1.325;
      p.z = b.z * 0.72;
      p.y = 0;
      p.safe = 4;
      p.brace = 4;
      message(g, "Back in the game! Your bank is safe.", p.i, "freed");
    } else Object.assign(p, vanPosition(p), { y: 1.12 });
    return;
  }
  p.cage = Math.max(0, p.cage - dt);
  p.rattle = Math.max(0, p.rattle - dt);
  if (predict) return;
  if (!p.cage) {
    p.depart = 5;
    p.howl = 0;
    p.carrier = -1;
    Object.assign(p, vanPosition(p), { y: 1.12 });
    message(g, "Animal control! Back in five seconds.", p.i, "alarm");
    return;
  }
  if (call && !p.howl) {
    p.howl = 6;
    message(g, p.name + " needs a rescue! Use near their cage.", -1, "call");
  }
  if (grab && locked(p) && !p.rattle) {
    p.rattle = 0.4;
    // A near miss always makes a little progress for younger players.
    if (linedUp(p)) p.locks = Math.floor(p.locks) + 1;
    else p.locks += 0.2;
    p.locks = Math.round(p.locks * 10) / 10;
    if (p.locks >= 3) free(g, p);
    else
      message(
        g,
        linedUp(p)
          ? "Click! " + Math.floor(p.locks) + " of 3"
          : "Wiggle · aim for green",
        p.i,
        linedUp(p) ? "latch" : "pop",
      );
  }
}
