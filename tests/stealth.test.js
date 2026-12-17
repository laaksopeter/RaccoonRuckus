import { test } from "node:test";
import assert from "node:assert/strict";
import {
  newGame,
  tick,
  interact,
  dash,
  use,
  toss,
  call,
  setDown,
  prompt,
  cycle,
  DT,
} from "../src/game.js";
import { sipping, canSpot, noise } from "../src/stealth.js";
import { locked, linedUp } from "../src/rescue.js";
import { barrier } from "../src/world.js";
import { maps, bin, distance } from "../src/catalog.js";
import { applyFrame, snapshot } from "../src/wire.js";
const team = Array.from({ length: 4 }, (_, i) => ({ name: "Player " + i }));
const start = (conf = {}) => newGame({ seed: 43, ...conf }, team);
function run(g, n, move) {
  for (let i = 0; i < n; i++) tick(g, move ? [move] : []);
}
function verifyFrame(g) {
  const client = start(g.c),
    frame = JSON.parse(JSON.stringify(snapshot(g)));
  assert(applyFrame(client, frame));
  assert.deepEqual(snapshot(client), frame);
  return client;
}
test("All four residents get water with a real glass and return to bed on every map", () => {
  for (let map = 0; map < maps.length; map++) {
    const g = start({ map }),
      sequences = g.w.houses.map(() => []);
    g.next = Infinity;
    for (let i = 0; i < 63 * 30; i++) {
      tick(g);
      for (const h of g.w.houses) {
        const a = g.actors[h.i * 2],
          seq = sequences[h.i];
        if (seq.at(-1) !== a.phase) seq.push(a.phase);
        if (a.phase === "drink") {
          assert(distance(a, h.kitchen) < 0.45);
          assert.equal(g.items[h.glass].owner, sipping);
        } else assert.equal(g.items[h.glass].owner, -1);
      }
    }
    for (const seq of sequences)
      assert.deepEqual(seq.slice(0, 6), [
        "sleep",
        "rise",
        "water",
        "drink",
        "back",
        "sleep",
      ]);
  }
});
test("Quietly crossing the hall works. Ordinary walking wakes the resident, even on foot", () => {
  for (const sneak of [true, false]) {
    const g = start(),
      p = g.players[0],
      a = g.actors[0];
    Object.assign(p, { x: -15, z: -5 });
    for (let i = 0; i < 130 && p.z > -14; i++) tick(g, [{ sneak, z: -1 }]);
    assert(p.z <= -14);
    assert.equal(p.wakes, sneak ? 0 : 1);
    assert.equal(a.phase, sneak ? "sleep" : "rise");
    run(g, 95, { sneak });
    if (sneak) assert.equal(p.spotted, 0);
    else assert(p.caught > 0);
  }
});
test("A skateboard wakes the house. Its rider must dismount to take loot", () => {
  const g = start(),
    p = g.players[0],
    v = g.cars[2];
  Object.assign(p, { x: v.x, z: v.z });
  tick(g, [{ b: interact }]);
  assert.equal(p.ride, 2);
  Object.assign(p, { x: -15, z: -5 });
  run(g, 40, { z: -1, sneak: true });
  assert(p.wakes > 0);
  assert(!p.sneak);
  Object.assign(p, { x: -15, z: -16 });
  tick(g, [{ b: use }]);
  assert.equal(p.lift, -1);
  assert.equal(p.bag.length, 0);
});
test("The resident looks back over their shoulder, investigates sound, and can see while searching", () => {
  const g = start(),
    h = g.w.houses[0],
    p = g.players[0],
    a = g.actors[0];
  run(g, 705);
  assert.equal(a.phase, "drink");
  const behind = { x: a.x + h.side * 1.5, z: a.z + 2.6, sneak: true };
  Object.assign(p, behind);
  assert(!canSpot(g, a, p));
  run(g, 121, { sneak: true });
  assert(canSpot(g, a, p));
  noise(g, p, 8);
  assert.equal(a.phase, "look");
  assert(canSpot(g, a, p));
  run(g, 33);
  assert(p.spotted > 0);
});
test("Tall loot defeats low cover. Moving that cover reveals a crouching raccoon and spills the contents", () => {
  const g = start(),
    p = g.players[0],
    a = g.actors[0];
  const table = g.items.find((o) => o.kind === "table" && o.width === 1.87),
    top = g.items.find((o) => o.support === table.i);
  Object.assign(a, {
    x: table.x - 2,
    z: table.z,
    phase: "search",
    angle: Math.PI / 2,
    invest: 7,
  });
  Object.assign(p, { x: table.x + 1.49, z: table.z, sneak: true });
  assert(!canSpot(g, a, p));
  p.sneak = false;
  assert(canSpot(g, a, p));
  p.sneak = true;
  const piano = g.items.find((o) => o.id === 19);
  p.bag.push(piano.i);
  assert(canSpot(g, a, p));
  p.bag = [];
  a.phase = "sleep";
  a.invest = 0;
  const before = prompt(g, p).o;
  tick(g, [{ b: cycle, sneak: true }]);
  assert.notEqual(before.i, prompt(g, p).o.i);
  p.pick = table.i;
  tick(g, [{ b: use, sneak: true }]);
  run(g, 50, { sneak: true });
  assert.equal(table.owner, p.i);
  assert(!top.supported);
  assert(!barrier(g.w, null, table.x, table.z));
  assert(!barrier(verifyFrame(g).w, null, table.x, table.z));
  run(g, 18);
  assert(g.sounds.some((s) => s.kind === "crash"));
  tick(g, [{ b: setDown, sneak: true }]);
  assert.equal(table.owner, -1);
  assert.equal(barrier(g.w, null, table.x, table.z).item, table.i);
});
test("The missing glass changes the water routine. Grabbing an occupied bed wakes its owner", () => {
  const g = start(),
    a = g.actors[0],
    p = g.players[0],
    h = g.w.houses[0];
  const glass = g.items[h.glass];
  Object.assign(p, { x: glass.x, z: glass.z + 1.55, pick: glass.i });
  tick(g, [{ b: use, sneak: true }]);
  run(g, 15, { sneak: true });
  assert.equal(glass.owner, 0);
  Object.assign(p, { x: 0, z: 0 });
  run(g, 682);
  assert.equal(a.phase, "missing");
  const game = start(),
    bed = game.items[game.w.houses[0].bed],
    thief = game.players[0];
  Object.assign(thief, { x: bed.x, z: bed.z + 1.69, pick: bed.i });
  tick(game, [{ b: use, sneak: true }]);
  run(game, 63, { sneak: true });
  assert.equal(bed.owner, 0);
  assert.equal(thief.wakes, 1);
});
test("Spotted thieves must break sight before they bank. Clean hauls earn extra", () => {
  for (const hot of [true, false]) {
    const g = start(),
      p = g.players[0],
      o = g.items.find((o) => o.id === 20);
    p.hot = hot;
    p.chased = hot ? 2 : 0;
    p.bag = [o.i];
    o.owner = 0;
    tick(g);
    assert.equal(p.score, hot ? 0 : 438);
    run(g, 64);
    assert.equal(p.score, hot ? 350 : 438);
  }
});
function caught() {
  const g = start(),
    a = g.actors[0],
    p = g.players[0];
  Object.assign(a, {
    x: -15,
    z: -12,
    phase: "search",
    angle: Math.PI,
    invest: 4,
  });
  Object.assign(p, { x: -15, z: -12.5, score: 720 });
  tick(g);
  assert.equal(p.carrier, 0);
  assert.equal(p.cage, 26);
  assert.equal(a.phase, "escort");
  const z = p.z;
  run(g, 23);
  assert(p.z > z);
  assert(p.cage < 26);
  verifyFrame(g);
  for (let i = 0; i < 280 && !locked(p); i++) tick(g);
  assert(locked(p));
  assert(p.cage > 16);
  assert(p.z > -6.5);
  return g;
}
test("A resident carries the thief out. Three timed taps open the trap without help", () => {
  const g = caught(),
    p = g.players[0];
  let taps = 0;
  for (let i = 0; i < 180 && p.cage; i++) {
    const tap = !p.rattle && linedUp({ cage: p.cage - DT });
    if (tap) taps++;
    tick(g, [{ b: tap ? use : 0 }]);
  }
  assert.equal(taps, 3);
  assert.equal(p.cage, 0);
  assert.equal(p.escapes, 1);
  assert.equal(p.score, 720);
  assert(p.safe > 0);
});
test("Calling for help marks the trap and nearby Use rescues a prisoner", () => {
  const g = caught(),
    [p, q] = g.players;
  tick(g, [{ b: call }]);
  assert(p.howl > 0);
  const client = verifyFrame(g);
  assert(locked(client.players[0]));
  assert(client.players[0].howl > 0);
  Object.assign(q, { x: p.x + 1.7, z: p.z });
  assert.equal(prompt(g, q).v.label, "Rescue");
  tick(g, [{}, { b: interact }]);
  assert.equal(p.cage, 0);
  assert.equal(q.assists, 1);
  assert.equal(p.escapes, 1);
});
test("Animal control collects an unrescued thief, then puts them back in the round", () => {
  const g = caught(),
    p = g.players[0];
  run(g, Math.ceil(p.cage / DT) + 5);
  assert(p.depart > 4);
  assert(!g.over);
  verifyFrame(g);
  run(g, 151);
  assert.equal(p.depart, 0);
  assert.equal(p.score, 720);
  assert(distance(p, bin(0)) < 2.48);
  assert(!g.over);
});
test("A noisy shoulder check can leave the rival in a resident's arms while the attacker escapes", () => {
  const g = start(),
    [p, q] = g.players,
    a = g.actors[0];
  Object.assign(p, { x: -16.7, z: -11.97 });
  Object.assign(q, { x: -15.15, z: -11.97 });
  Object.assign(a, {
    phase: "search",
    x: -12.6,
    z: -11.98,
    angle: -Math.PI / 2,
    invest: 7,
    tx: -12.6,
    tz: -11.98,
  });
  tick(g, [{ x: 1, b: dash }]);
  assert(q.ko > 3 && q.brace > 6 && !q.safe);
  assert(g.sounds.some((s) => s.kind === "thump"));
  assert.equal(p.knockouts, 1);
  run(g, 12, { x: 1, z: 1, run: true });
  assert.equal(q.carrier, 0);
  run(g, 45, { z: 1, run: true });
  run(g, 68, { x: 1, run: true });
  assert.equal(p.caught, 0);
  assert(locked(q));
  assert(p.z > -6.5);
});
test("Lift and toss a rival, then allow them to recover. Partners and co-op players are protected", () => {
  for (const mode of [0, 1, 2]) {
    const g = start({ mode }),
      p = g.players[0],
      q = g.players[mode === 1 ? 2 : 1];
    Object.assign(p, { x: -1.6, z: 0 });
    Object.assign(q, { x: 0, z: 0 });
    tick(g, [{ x: 1, b: dash }]);
    if (mode) {
      assert.equal(q.ko, 0);
      continue;
    }
    assert(q.ko > 0);
    tick(g, [{ b: interact }]);
    assert.equal(q.heldBy, 0);
    assert.equal(p.holding, q.i);
    verifyFrame(g);
    tick(g, [{ b: toss, z: 1 }]);
    assert.equal(p.holding, -1);
    assert.equal(q.heldBy, -1);
    run(g, 17);
    assert(q.z > 2.1);
    run(g, 81);
    assert(!q.ko && q.brace > 0);
  }
});
