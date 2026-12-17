import { test } from "node:test";
import assert from "node:assert/strict";
import {
  newGame,
  tick,
  drop,
  finish,
  use,
  interact,
  dash,
  jump,
  DT,
  load,
  missionProgress,
} from "../src/game.js";
import { barrier } from "../src/world.js";
import { bin, loot, maps } from "../src/catalog.js";
import { snapshot, applyFrame, identity, normalizeInput } from "../src/wire.js";
const roster = Array.from({ length: 4 }, (_, i) => ({ name: "Guest " + i }));
const place = (o, x, z) => Object.assign(o, { x, z });
function give(g, i, id) {
  const p = g.players[i],
    o = g.items.find((o) => o.id === id && o.owner === -1);
  assert(o);
  o.owner = i;
  p.bag.push(o.i);
  return o;
}
function run(g, n) {
  for (let i = 0; i < n; i++) tick(g);
}
test("Four seats and a unique goal on every map. Bots can bank. Empty-handed players are safe at home.", () => {
  for (let map = 0; map < maps.length; map++) {
    let g = newGame({ map, seed: map + 43, duration: 90 }, [roster[0]]);
    for (let o of [...g.items, ...g.players]) {
      const obstacle = barrier(g.w, o, o.x, o.z, 0.22);
      if (o.block !== undefined) assert.equal(obstacle?.item, o.i);
      else if (o.support !== undefined) {
        assert.equal(obstacle?.item, o.support);
        assert(o.y > 0);
      } else assert.equal(obstacle, undefined);
    }
    for (let id of [19, 20])
      assert.equal(g.items.filter((o) => o.id === id).length, 1);
    run(g, 2701);
    assert.equal(g.players[0].caught, 0);
    assert(g.players.filter((p) => p.score > 0).length >= 2);
    assert(g.over);
    for (let p of g.players) {
      assert.equal(Number.isFinite(p.x + p.z), true);
      for (let i of p.bag) assert.equal(g.items[i].owner, p.i);
    }
  }
});
test("Picking up, returning and respawning a heavy item splits a single payout", () => {
  let g = newGame({ mode: 6 }, roster),
    [p, q] = g.players;
  const piano = g.items.find((o) => o.id === 19);
  place(p, piano.x, piano.z);
  tick(g, [{ b: use, sneak: true }]);
  assert.equal(load(g, p), 0);
  for (let i = 0; i < 64; i++) tick(g, [{ sneak: true }]);
  assert.equal(load(g, p), 5);
  place(q, p.x + 1, p.z);
  tick(g, [{}, { b: interact }]);
  assert.equal(q.help, 0);
  const b = bin(0);
  place(p, b.x + 1.78, b.z);
  place(q, p.x + 1, p.z);
  tick(g);
  assert.equal(p.score, 625);
  assert.equal(q.score, 625);
  assert.equal(piano.owner, -2);
  run(g, 1100);
  assert.equal(piano.owner, -1);
  assert.equal(p.score + q.score, 1250);
});
test("A full cart carries more loot and stores its load when parked", () => {
  const g = newGame({}, roster),
    p = g.players[0];
  place(p, g.cars[0].x, g.cars[0].z);
  tick(g, [{ b: interact }]);
  assert.equal(p.ride, 0);
  give(g, 0, 19);
  give(g, 0, 18);
  tick(g, [{ b: interact }]);
  assert.equal(p.ride, -1);
  assert.equal(load(g, p), 0);
  assert.equal(g.items.filter((o) => o.owner === -3).length, 2);
  tick(g, [{ b: interact }]);
  assert.equal(p.bag.length, 2);
  assert(load(g, p) > 5);
});
test("Jump clears low obstacles. Throwing releases ownership and cannot spawn more loot.", () => {
  let g = newGame({}, roster),
    p = g.players[0],
    n = g.items.length;
  let o = give(g, 0, 20);
  drop(g, p, 8);
  assert.equal(o.owner, -1);
  assert(!p.bag.length);
  tick(g, [{ b: jump }]);
  run(g, 10);
  assert(p.y > 1);
  run(g, 60);
  assert.equal(g.items.length, n);
});
test("All win conditions, team ties, goal completion and sandbox", () => {
  for (let mode = 0; mode <= 6; mode++) {
    let g = newGame({ mode }, roster),
      p = g.players[2];
    p.score = 3400;
    p.piano = 1;
    p.found = p.list;
    give(g, 2, 20);
    finish(g);
    assert.deepEqual(
      g.winner,
      [[2], [0, 2], [0, 1, 2, 3], [2], [2], [1, 2, 3], []][mode],
    );
  }
  const g = newGame({ mode: 5 }, roster);
  g.players[0].count = 7;
  tick(g);
  assert.deepEqual(g.winner, [0]);
});
test("A mission can be won independently from first place", () => {
  let g = newGame({ mission: 0 }, roster);
  g.players[0].food = 3;
  g.players[1].score = 9999;
  assert.deepEqual(missionProgress(g, g.players[0]), [3, 3]);
  finish(g);
  assert.deepEqual(g.winner, [0]);
});
test("Random inputs never duplicate loot or desynchronize full snapshots", () => {
  for (let mode = 0; mode < 7; mode++) {
    const g = newGame(
      { seed: 183 + mode, mode, map: mode },
      roster.slice(0, 1),
    );
    const b = newGame(g.c, roster.slice(0, 1));
    for (let i = 0; i < 750; i++) {
      tick(g, [
        {
          x: Math.cos(i / 32),
          z: Math.sin(i / 41),
          run: true,
          b: i % 37 === 0 ? dash : i % 7 === 0 ? use : 0,
        },
      ]);
      if (i % 40) continue;
      let data = JSON.parse(JSON.stringify(snapshot(g)));
      assert(applyFrame(b, data));
      assert.deepEqual(snapshot(b), data);
      assert(JSON.stringify(data).length < 14500);
      for (let o of g.items)
        assert.equal(
          g.players.filter((p) => p.bag.includes(o.i)).length,
          Number(o.owner >= 0),
        );
    }
    assert.equal(applyFrame(b, { seed: -1 }), false);
  }
});
test("The host filters inputs and profiles", () => {
  const user = identity({ name: "<b>Pete</b>", hat: -1, fur: 33 });
  assert.equal(user.hat, 0);
  assert.equal(user.fur, 4);
  assert(!user.name.includes("<"));
  const move = normalizeInput({ x: 999, z: Infinity, score: 123456 });
  assert.deepEqual([move.x, move.z, move.score], [1, 0, undefined]);
});
