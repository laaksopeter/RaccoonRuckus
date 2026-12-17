// A localhost-only STUN binding responder lets Chromium exercise actual WebRTC
// when the test runner exposes only its loopback interface.
import { createSocket } from "node:dgram";
const socket = createSocket("udp4");
socket.on("message", (data, { address, port }) => {
  if (
    data.length < 20 ||
    data.readUInt16BE() !== 1 ||
    data.readUInt32BE(4) !== 0x2112a442 ||
    address !== "127.0.0.1"
  )
    return;
  const out = Buffer.alloc(32);
  out.writeUInt16BE(0x101);
  out.writeUInt16BE(12, 2);
  data.copy(out, 4, 4, 20);
  out.writeUInt16BE(32, 20);
  out.writeUInt16BE(8, 22);
  out[25] = 1;
  out.writeUInt16BE(port ^ 0x2112, 26);
  out.writeUInt32BE(0x7f000001 ^ 0x2112a442, 28);
  socket.send(out, port, address);
});
socket.bind(3478, "127.0.0.1");
