import { chromium } from "playwright";
export async function launch() {
  return chromium.launch({
    executablePath: process.env.CHROME || chromium.executablePath(),
    args: [
      "--no-sandbox",
      "--allow-loopback-in-peer-connection",
      "--disable-features=WebRtcHideLocalIpsWithMdns",
      "--disable-background-timer-throttling",
      "--disable-renderer-backgrounding",
      "--enable-unsafe-swiftshader",
      "--use-gl=angle",
      "--use-angle=swiftshader",
      "--disable-dev-shm-usage",
    ],
  });
}
export async function open(
  b,
  url = "http://127.0.0.1:4173/",
  width = 1100,
  height = 690,
) {
  let page = await b.newPage({ viewport: { width, height } });
  page.on("pageerror", (e) => console.error(e));
  page.on("console", (e) => {
    if (e.type() !== "warning") console.log(e.text().slice(0, 200));
  });
  await page.goto(url);
  return page;
}
