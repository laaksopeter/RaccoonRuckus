import { test } from "node:test";
import assert from "node:assert/strict";
import { newGame, tick } from "../src/game.js";
import { snapshot } from "../src/wire.js";
import { maps, modes } from "../src/catalog.js";

// Keep the same seeds and changes of direction for comparable long-running tests.
for (let mode = 0; mode < modes.length; mode++) {
  test(modes[mode][0] + " completes a rotation through every map", () => {
    for (let map = 0; map < maps.length; map++) {
      let g = newGame(
        { mode, map, seed: 1200 + map * 100 + mode, duration: 120 },
        [{ name: "Host" }],
      );
      for (let n = 0; n < 3602 && !g.over; n++) {
        tick(g, [
          {
            x: Math.cos(n / 50),
            z: Math.sin(n / 110),
            run: n % 256 < 105,
            b: n % 11 === 0 ? 1 : n % 81 === 0 ? 4 : n % 57 === 0 ? 8 : 0,
          },
        ]);
        if (n % 60 === 0) {
          assert(JSON.stringify(snapshot(g)).length < 14500);
          for (let o of [...g.players, ...g.actors, ...g.cars, ...g.items])
            assert(Number.isFinite(o.x + o.z));
          let bagset = g.players.flatMap((q) => q.bag);
          assert.equal(new Set(bagset).size, bagset.length);
          for (let i of bagset)
            assert(g.players[g.items[i].owner].bag.includes(i));
        }
      }
      assert.equal(g.over, mode !== 6);
    }
  });
}
