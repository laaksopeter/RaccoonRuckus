import test from "node:test";
import assert from "node:assert/strict";
import {
  create,
  tick,
  seat,
  describe,
  judge,
  prank,
  order,
  finish,
  nextEvent,
  sees,
  normalize,
  evaluate,
} from "../neighborhood/sim.js";
import {
  lots,
  point,
  mail,
  profile,
  modes,
  catalog,
  count,
  dist,
} from "../neighborhood/data.js";
import {
  spawn,
  item,
  plan,
  tile,
  atTile,
  blocked,
} from "../neighborhood/world.js";
import {
  pack,
  unpack,
  encodeSave,
  decodeSave,
} from "../neighborhood/network.js";
import { prop } from "../neighborhood/art.js";
const crew = ["Dad", "Peter", "Will", "Jake"].map((name) => ({ name }));
const game = (mode = 0) => create({ mode, minutes: 1, seed: 331 }, crew);
const action = (g, cmd, i = 0) => {
  const a = [];
  a[i] = { cmd };
  tick(g, a);
};
const wait = (g, n) => {
  while (n-- > 0) tick(g);
};
test("Initial repairs, driving and parking", () => {
  const g = game(),
    p = g.players[0];
  assert.match(describe(g, p)[1], /Repair/);
  action(g, "use");
  assert.match(describe(g, p)[1], /Ride/);
  action(g, "use");
  const vehicle = item(g, p.ride);
  assert.equal(vehicle.k, "mower");
  for (let i = 0; i < 23; i++) tick(g, [{ z: 1 }]);
  assert(p.mowed >= 2);
  assert.equal(p.cash, 500 + p.mowed * 4);
  action(g, "use");
  assert.equal(p.ride, -1);
  assert.equal(vehicle.user, -1);
  assert(g.yards[0].grass.includes(0));
});
test("Each patch is reachable on all four mirrored lots", () => {
  const g = game();
  for (let h of lots)
    for (let j = 0; j < 35; j++) {
      const q = atTile(h, j);
      assert.equal(tile(h, q), j);
      assert(!blocked(g, {}, q.x, q.z, 0.72, 0));
    }
});
test("Delivered construction requires a clear site and uninterrupted work", () => {
  const g = game(),
    p = g.players[0];
  action(g, "order:garden");
  const o = item(g, p.delivery);
  assert.equal(o.build, "garden");
  assert.equal(p.cash, 415);
  Object.assign(p, { x: o.x, z: o.z, select: o.id });
  action(g, "lift");
  assert.equal(p.carry, o.id);
  Object.assign(p, point(lots[0], 0, -8), { a: Math.PI });
  assert(!plan(g, p, "garden").error);
  action(g, "use");
  wait(g, 111);
  assert.equal(o.k, "garden");
  assert.equal(p.projects, 1);
  assert.equal(p.carry, -1);
  assert.equal(o.owner, p.i);
  assert.equal(o.user, -1);
});
test("Pranks can redirect purchases, damage property and leave camera evidence", () => {
  const g = game(),
    p = g.players[0];
  Object.assign(p, mail(lots[1]));
  spawn(g, "camera", point(lots[1], 5, 8), 1);
  prank(g, p, 0);
  assert(p.heat > 0);
  assert(g.yards[1].tape[0].includes("Camera"));
  order(g, g.players[1], "duck");
  const duck = item(g, g.players[1].delivery);
  assert(dist(lots[0], duck) < 14);
  assert.equal(g.yards[1].redirect, -1);
  p.cool = 0;
  prank(g, p, 1);
  assert(g.yards[1].flood > 0);
});
test("Hiding, sight lines and sneak distance matter", () => {
  const g = game(),
    p = g.players[0],
    n = g.people[0];
  Object.assign(p, { x: 0, z: 8 });
  Object.assign(n, { x: 0, z: 0, a: 0 });
  assert(sees(g, n, p));
  p.sneak = true;
  assert(!sees(g, n, p));
  p.z = 3;
  assert(sees(g, n, p));
  p.hidden = 5;
  assert(!sees(g, n, p));
});
test("A brief knockout allows carrying, throwing and recovery", () => {
  const g = game(),
    [p, q] = g.players;
  Object.assign(q, { x: p.x - 1, z: p.z });
  action(g, "hit");
  assert(q.ko);
  p.select = -101;
  action(g, "lift");
  assert.equal(q.by, 0);
  assert.equal(p.held, 1);
  action(g, "throw");
  assert.equal(p.held, -1);
  assert.equal(q.by, -1);
  assert(q.vy > 0);
  wait(g, 160);
  assert(!q.ko);
});
test("A trade moves one object and conserves cash", () => {
  const g = game(),
    [p, q] = g.players;
  action(g, "lift");
  let id = p.carry;
  Object.assign(q, { x: p.x + 1, z: p.z });
  action(g, "offer:1:34");
  action(g, "yes", 1);
  assert.equal(q.cash, 466);
  assert.equal(p.cash, 534);
  assert.equal(item(g, id).owner, 1);
  assert.equal(q.carry, id);
  assert.equal(p.carry, -1);
  action(g, "pay:1:-100");
  assert.equal(p.cash, 534);
});
test("All modes, events and final inspections score at most once", () => {
  for (let i = 0; i < modes.length; i++) {
    const g = game(i);
    g.nextEvent = 999;
    wait(g, 1803);
    assert.equal(g.ended, i < 6);
    assert.equal(g.round, i < 6 ? count(g) : 0);
    const bank = g.players[0].bank;
    finish(g);
    finish(g);
    assert.equal(g.players[0].bank, bank);
    assert(g.winners.length);
  }
  const g = game(5);
  for (let i = 0; i < 10; i++) nextEvent(g, i);
  g.players[0].bank = 7000;
  finish(g);
  assert.deepEqual(g.winners, [0, 2]);
});
test("The host resumes a persistent world with the same simulation and an independent guest view", () => {
  const g = create({ mode: 7, seed: 8 }, crew.slice(0, 1));
  wait(g, 450);
  const saved = encodeSave(g),
    next = decodeSave(saved);
  wait(next, 230);
  wait(g, 230);
  assert.deepEqual(JSON.parse(encodeSave(g)), JSON.parse(encodeSave(next)));
  const msg = pack(g),
    client = unpack(msg);
  assert(msg.length < 16000);
  assert.equal(client.items.length, g.items.length);
  assert.equal(client.players[0].name, "Dad");
  assert(client.blocks);
  assert(!client.players[1].ai);
  seat(g, 2, crew[2]);
  assert(!g.players[2].bot);
  seat(g, 2, null);
  assert(g.players[2].bot);
  assert.equal(decodeSave("{}"), null);
});
test("CPU opponents compete through the last inspection", () => {
  const g = create({ minutes: 2, seed: 9 }, crew.slice(0, 1));
  wait(g, 3602);
  assert(g.ended);
  assert(g.players.slice(1).every((p) => p.mowed > 0 && p.bank > 0));
  const bank = g.players[2].bank;
  g.yards[2].grass.fill(2);
  assert.equal(g.players[2].bank, bank);
});
test("Every object has a renderable model, and invalid orders cannot spend cash", () => {
  for (const k of Object.keys(catalog)) assert(prop(k).children.length > 0, k);
  const g = game();
  action(g, "order:__proto__");
  assert.equal(g.players[0].cash, 500);
  assert.equal(profile({ name: "<dad>" }).name, "dad");
  assert.equal(normalize({ x: 3000, z: NaN }).x, 1);
});

test("Sabotage requires approaching a physical target and rewards stealing the wheel", () => {
  const g = game(),
    p = g.players[0];
  Object.assign(p, point(lots[1], -9, 9));
  action(g, "prank:3");
  assert(p.mark);
  assert.equal(p.carry, -1);
  Object.assign(p, point(lots[1], 6, 9));
  action(g, "prank:3");
  assert.equal(item(g, p.carry).k, "wheel");
  assert.equal(g.items.find((o) => o.k === "truck" && o.owner === 1).life, 0);
});
test("Event cleanup preserves items that players chose to keep", () => {
  const g = game(),
    p = g.players[0];
  const x = spawn(g, "duck", p, 0, { expires: 1 });
  const y = spawn(g, "duck", p, 0, { expires: 1 });
  p.select = x.id;
  action(g, "lift");
  action(g, "drop");
  wait(g, 40);
  assert(item(g, x.id));
  assert(!item(g, y.id));
});
test("Drive over a ramp for air time, without an extra use command", () => {
  const g = game(),
    p = g.players[0];
  action(g, "use");
  action(g, "use");
  spawn(g, "ramp", p, p.i);
  for (let i = 0; i < 6; i++) tick(g, [{ z: 1 }]);
  assert(p.y > 1);
});
