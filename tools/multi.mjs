import "./stun.mjs";
import { launch, open } from "./check.mjs";
import assert from "node:assert/strict";
process.env.LOCAL_SIGNAL = "1";
await import("./serve.mjs");
const browser = await launch(),
  errors = [];
const url = process.env.GAME_URL || "http://127.0.0.1:4173/ruckus.html?local";
const click = (p, id) =>
  p
    .locator('[data-cmd="' + id + '"]')
    .first()
    .click({ timeout: 20000 });
async function player(name) {
  let p = await open(browser, url, 720, 460);
  p.on("pageerror", (e) => errors.push(e.message));
  await click(p, "online");
  await p.fill("#name", name);
  return p;
}
async function seats(p, n) {
  await p.waitForFunction(
    (n) =>
      [...document.querySelectorAll(".seat b")].filter(
        (o) => o.innerText !== "BOT",
      ).length === n,
    n,
    { timeout: 26000 },
  );
}
try {
  const host = await player("Dad");
  let guests = [];
  if (!process.env.DIRECT && !process.argv.includes("--direct")) {
    await click(host, "host");
    const code = await host.locator("span.code").innerText({ timeout: 18000 });
    console.log("Room opened");
    for (let name of ["Peter", "Will", "Jake"]) {
      let p = await player(name);
      await p.fill("#code", code);
      await click(p, "join");
      guests.push(p);
      await seats(host, guests.length + 1);
      console.log(name, "joined");
    }
  } else {
    await click(host, "pairHost");
    await click(host, "generate");
    await host
      .context()
      .grantPermissions(["clipboard-read", "clipboard-write"]);
    await click(host, "copyPair");
    const invite = await host.evaluate(() => navigator.clipboard.readText());
    let p = await open(browser, invite, 720, 460);
    await p.fill("#name", "Pete");
    await click(p, "reply");
    let reply = await p
      .locator("textarea[readonly]")
      .inputValue({ timeout: 12000 });
    await host.fill("#answer", reply);
    await click(host, "answer");
    await seats(host, 2);
    guests.push(p);
    console.log("Direct link connected");
  }
  let all = [host, ...guests];
  await Promise.all(all.map((p) => seats(p, all.length)));
  await host.selectOption("#mode", "6");
  await guests[0].waitForFunction(
    () => document.querySelector("#mode")?.value === "6",
  );
  console.log("Host settings replicated");
  await click(host, "start");
  await Promise.all(all.map((p) => p.locator("#stats").waitFor()));
  await host.waitForFunction(
    () =>
      document.querySelector(".time")?.innerText === "0:02" ||
      Number(document.querySelector(".time")?.innerText.split(":")[1]) > 2,
    null,
    { timeout: 42000 },
  );
  console.log(
    "Gameplay synchronized",
    await Promise.all(all.map((p) => p.locator("#clock").innerText())),
  );
  await guests[0].keyboard.down("s");
  await guests[0].waitForTimeout(1000);
  await guests[0].keyboard.up("s");
  await guests[0].keyboard.press("x");
  await host
    .locator("#popup")
    .filter({ hasText: "Over here" })
    .waitFor({ timeout: 9000 });
  console.log("Guest input reached host");
  await click(host, "pause");
  await click(host, "finish");
  await Promise.all(
    all.map((p) => p.getByText("Night complete").waitFor({ timeout: 15000 })),
  );
  console.log("All players received results");
  await click(host, "again");
  await Promise.all(
    all.map((p) => p.locator("#clock").waitFor({ timeout: 20000 })),
  );
  console.log("Rematch synchronized");
  if (guests.length > 1) {
    await guests.pop().close();
    await host.waitForFunction(
      () => document.querySelector("#standings")?.innerText.includes("AI"),
      null,
      { timeout: 27000 },
    );
    console.log("AI takeover");
  }
  assert.deepEqual(errors, []);
  await browser.close();
  process.exit(0);
} catch (e) {
  console.error(e);
  for (let c of browser.contexts())
    for (let p of c.pages())
      console.log((await p.locator("body").innerText()).slice(0, 480));
  await browser.close();
  process.exit(1);
}
