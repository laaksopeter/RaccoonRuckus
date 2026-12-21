import "./serve.mjs";
import { launch, open } from "./check.mjs";
let b = await launch();
try {
  let p = await open(b, "http://127.0.0.1:4173/ruckus.html"),
    take = async (n) => {
      await p.waitForTimeout(390);
      await p.screenshot({ path: "/tmp/rr" + n + ".jpg", quality: 90 });
    };
  await take("home");
  await p.click('[data-cmd="solo"]');
  await take("solo");
  await p.click('[data-cmd="start"]');
  await p.waitForTimeout(3600);
  await take("play");
  await p.keyboard.down("w");
  await p.waitForTimeout(650);
  await p.keyboard.up("w");
  await p.keyboard.press("e");
  await take("ingame");
  await p.keyboard.press("Escape");
  await p.click('[data-cmd="home"]', { timeout: 6000 });
  await p.setViewportSize({ width: 390, height: 844 });
  await take("mobile");
} catch (e) {
  console.error(e);
  process.exitCode = 1;
} finally {
  await b.close();
  process.exit(process.exitCode || 0);
}
