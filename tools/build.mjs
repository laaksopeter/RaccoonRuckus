import { build } from "esbuild";
import { mkdir, copyFile, writeFile, readFile } from "node:fs/promises";
await mkdir("dist", { recursive: true });
await build({
  entryPoints: ["src/main.js"],
  outfile: "dist/game.js",
  bundle: true,
  minify: true,
  legalComments: "inline",
  target: ["es2022"],
  format: "esm",
  loader: { ".woff2": "dataurl" },
});
await copyFile("index.html", "dist/index.html");
let notice = "";
for (let dep of [
  "three",
  "peerjs",
  "@fontsource/nunito",
  "@fontsource/lilita-one",
  "eventemitter3",
  "peerjs-js-binarypack",
  "webrtc-adapter",
  "sdp",
]) {
  for (let f of [
    "LICENSE",
    "LICENSE.md",
    "LICENSE.txt",
    "LICENSE-MIT",
    "LICENSE-MIT.txt",
  ]) {
    try {
      notice +=
        "\n" +
        dep +
        "\n" +
        (await readFile("node_modules/" + dep + "/" + f, "utf8"));
      break;
    } catch {}
  }
}
await writeFile("dist/NOTICE.txt", notice);
await writeFile("dist/.nojekyll", "\n");
await copyFile("ruckus.html", "dist/ruckus.html");
await build({
  entryPoints: ["neighborhood/main.js"],
  outfile: "dist/block.js",
  bundle: true,
  minify: true,
  legalComments: "inline",
  target: ["es2022"],
  format: "esm",
  loader: { ".woff2": "dataurl" },
});
