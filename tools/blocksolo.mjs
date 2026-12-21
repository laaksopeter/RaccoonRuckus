import "./serve.mjs";
import { launch } from "./check.mjs";
import assert from "node:assert/strict";
const url = process.env.GAME_URL || "http://127.0.0.1:4173/";
const browser = await launch();
const mobile = process.argv.includes("--touch");
const p = await browser.newPage({
  viewport: mobile ? { width: 390, height: 844 } : { width: 1100, height: 684 },
  hasTouch: mobile,
  isMobile: mobile,
  reducedMotion: "reduce",
});
const errors = [];
p.on("pageerror", (e) => {
  console.error(e.message);
  errors.push(e.message);
});
p.setDefaultTimeout(41000);
const shot = async (id) => {
  if (process.env.SCREENSHOTS) {
    await p.waitForTimeout(360);
    await p.screenshot({
      path: process.env.SCREENSHOTS + "-" + id + ".jpg",
      quality: 88,
    });
  }
};
const click = (a) =>
  p
    .locator('[data-a="' + a + '"]:visible')
    .first()
    [mobile ? "tap" : "click"]();
const wait = (selector) => p.locator(selector).first().waitFor();
let pass = false;
try {
  await p.goto(url);
  await wait('[data-a="solo"]');
  await shot("title");
  await click("outfit");
  await p.fill("#name", "Pete");
  await click("shirt-4");
  await click("next-hat");
  await click("close");
  await click("solo");
  await click("mode-7");
  await click("start");
  await wait("#balance");
  await shot("start");
  for (const label of ["Ride", "Park"]) {
    if (mobile) await click("do-use");
    else await p.keyboard.press("e");
    await wait('#prompt:has-text("' + label + '")');
  }
  if (mobile) {
    const r = await p.locator("#pad").boundingBox(),
      cdp = await p.context().newCDPSession(p);
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x: r.x + r.width / 2, y: r.y + r.height * 0.82 }],
    });
    await p.waitForTimeout(900);
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
  } else {
    await p.keyboard.down("s");
    await p.waitForTimeout(720);
    await p.keyboard.up("s");
  }
  await wait('#balance:not(:has-text("$500"))');
  await click("shop");
  await click("do-order:garden");
  await click("map");
  await shot("map");
  await click("pin-7");
  await click("pause");
  await click("save");
  const read = () => p.evaluate(() => JSON.parse(localStorage["nw.save7"]));
  const g = await read();
  assert.equal(g.players[0].name, "Pete");
  assert(g.players[0].mowed > 0);
  assert(g.players[0].delivery > 0);
  await click("exit");
  await click("quit");
  await shot("continue");
  await p.reload();
  await click("resume");
  await click("load-0");
  await wait("#balance");
  await click("pause");
  await click("save");
  const resumed = await read();
  assert.equal(resumed.players[0].cash, g.players[0].cash);
  assert.equal(resumed.players[0].mowed, g.players[0].mowed);
  assert.equal(resumed.players[0].delivery, g.players[0].delivery);
  assert.deepEqual(errors, []);
  console.log(
    mobile ? "Touch" : "Desktop",
    "wardrobe, play, mowing, spending, map, save, reload and resume passed",
  );
  pass = true;
} catch (e) {
  console.error(e.message.slice(-610));
  await shot("fail");
} finally {
  await browser.close();
  process.exit(pass ? 0 : 1);
}
