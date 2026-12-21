import "./stun.mjs";
import { launch } from "./check.mjs";
import assert from "node:assert/strict";
process.env.LOCAL_SIGNAL = "1";
await import("./serve.mjs");
const url = process.env.GAME_URL || "http://127.0.0.1:4173/?local";
const browser = await launch(),
  errors = [];
const click = (p, id) =>
  p
    .locator('[data-a="' + id + '"]')
    .first()
    .click();
const wait = (p, match) => p.locator(match).first().waitFor();
async function player(name) {
  const p = await browser.newPage({
    viewport: { width: 730, height: 465 },
    reducedMotion: "reduce",
  });
  p.setDefaultTimeout(65000);
  p.on("pageerror", (err) => {
    console.error(err.message);
    errors.push(err.message);
  });
  await p.addInitScript(() => {
    localStorage["nw.prefs"] = JSON.stringify({ high: false, music: false });
  });
  await p.goto(url);
  await click(p, "online");
  await p.fill("#name", name);
  return p;
}
let ok = false,
  peers = [];
try {
  const host = await player("Dad");
  if (process.argv.includes("--direct")) {
    await click(host, "pair");
    await click(host, "direct");
    const guest = await player("Peter");
    await click(guest, "pair");
    await guest.fill("#input", await host.inputValue("#output"));
    await click(guest, "directjoin");
    await host.fill("#input", await guest.inputValue("#output"));
    await click(host, "answer");
    await wait(host, '.seat:has-text("Peter")');
    peers.push(guest);
  } else {
    await click(host, "host");
    const code = await host.locator(".invite strong").innerText();
    assert.equal(code.length, 7);
    for (const name of ["Peter", "Will", "Jake"]) {
      const guest = await player(name);
      await guest.fill("#code", code);
      await click(guest, "join");
      peers.push(guest);
      await wait(host, '.seat:has-text("' + name + '")');
      console.log(name, "joined");
    }
  }
  const all = [host, ...peers];
  await click(host, "mode-5");
  await click(host, "time-1");
  await click(host, "start");
  await Promise.all(all.map((p) => wait(p, "#balance")));
  console.log(all.length, "connected");
  const guest = peers[0];
  for (const tab of peers.slice(1)) await click(tab, "pause");
  await guest.keyboard.press("e");
  await wait(guest, '#prompt:has-text("Ride")');
  await guest.keyboard.press("e");
  await wait(guest, '#prompt:has-text("Park")');
  await guest.keyboard.down("s");
  await guest.waitForTimeout(720);
  await guest.keyboard.up("s");
  await guest.keyboard.press("b");
  await click(guest, "do-order:garden");
  await host.waitForFunction(
    () => JSON.parse(localStorage["nw.save5"]).players[1].delivery > 0,
  );
  await click(host, "pause");
  await click(host, "save");
  let game = () => host.evaluate(() => JSON.parse(localStorage["nw.save5"]));
  let g = await game();
  assert(g.players[1].mowed > 0);
  assert(g.players[1].ride > 0);
  assert(g.players[1].delivery > 0);
  console.log("Guest inputs and delivery replicated");
  if (peers.length === 3) {
    const p = peers.at(-1);
    // Leave through the public UI and rejoin from the same tab.
    await click(guest, "pause");
    await click(p, "exit");
    await click(p, "quit");
    await click(host, "save");
    await host.waitForFunction(
      () => JSON.parse(localStorage["nw.save5"]).players[3].bot,
      null,
      { timeout: 32000 },
    );
    console.log("AI took over");
    await click(p, "online");
    await p.fill("#name", "Jake");
    await p.fill(
      "#code",
      await host
        .locator(".body p")
        .innerText()
        .then((t) => t.split("Room ").at(-1)),
    );
    await click(p, "join");
    await wait(p, "#balance");
    await click(host, "save");
    assert(!(await game()).players[3].bot);
    console.log("Reconnected to the same lot");
  }
  await click(host, "end");
  await click(host, "finish");
  await Promise.all(all.map((p) => wait(p, ".award")));
  const winners = await Promise.all(all.map((p) => p.textContent(".award h3")));
  assert.equal(new Set(winners).size, 1);
  await click(host, "again");
  await Promise.all(all.map((p) => wait(p, "#balance")));
  console.log("Matching results and rematch");
  assert.deepEqual(errors, []);
  ok = true;
} catch (e) {
  console.error(e.message.slice(-700));
} finally {
  await browser.close();
  process.exit(ok ? 0 : 1);
}
