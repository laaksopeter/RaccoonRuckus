import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { PeerServer } from "peer";
const port = Number(process.env.PORT || 4173);
if (process.env.LOCAL_SIGNAL)
  PeerServer({ host: "127.0.0.1", port: 9000, path: "/" });
createServer(async (req, res) => {
  const path = new URL(req.url, "http://localhost").pathname;
  const file = path === "/" ? "index.html" : path.slice(1);
  if (
    ![
      "index.html",
      "block.js",
      "block.css",
      "ruckus.html",
      "game.css",
      "game.js",
      "NOTICE.txt",
    ].includes(file)
  ) {
    res.writeHead(404).end();
    return;
  }
  try {
    const data = await readFile("dist/" + file);
    res.writeHead(200, {
      "Content-Type":
        {
          html: "text/html",
          css: "text/css",
          js: "text/javascript",
          txt: "text/plain",
        }[file.split(".").pop()] + "; charset=utf-8",
      "Cache-Control": "no-store",
    });
    res.end(data);
  } catch {
    res.writeHead(500).end("Run npm run build first.");
  }
}).listen(port, "127.0.0.1", () => console.log("http://127.0.0.1:" + port));
