import Peer, { util } from "peerjs";
import { identity, normalizeInput } from "./wire.js";
const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const token = (n) =>
  Array.from(
    crypto.getRandomValues(new Uint8Array(n)),
    (k) => alphabet[k % alphabet.length],
  ).join("");
const key = (code) => "rrk3-" + code;
const dev =
  /^(127\.0\.0\.1|localhost)$/.test(location.hostname) &&
  new URLSearchParams(location.search).has("local");
const signal = dev
  ? {
      host: "127.0.0.1",
      port: 9000,
      secure: false,
      path: "/",
      config: { iceServers: [{ urls: "stun:127.0.0.1:3478" }] },
    }
  : {};
const encode = (desc) =>
  btoa(JSON.stringify(desc))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
const decode = (s) =>
  JSON.parse(
    atob(
      s.trim().split("#pair=").at(-1).replaceAll("-", "+").replaceAll("_", "/"),
    ),
  );
function pairing(pc) {
  let channel,
    callbacks = {},
    adapter = {
      on(k, f) {
        callbacks[k] = f;
      },
      get open() {
        return channel?.readyState === "open";
      },
      get dataChannel() {
        return channel;
      },
      send(m) {
        if (this.open) channel.send(JSON.stringify(m));
      },
      close() {
        channel?.close();
        pc.close();
      },
      wire(ch) {
        channel = ch;
        ch.onmessage = (e) => {
          try {
            callbacks.data?.(JSON.parse(e.data));
          } catch {}
        };
        ch.onopen = () => callbacks.open?.();
        ch.onclose = () => callbacks.close?.();
        pc.onconnectionstatechange = () => {
          if (pc.connectionState === "failed") callbacks.close?.();
        };
      },
    };
  return adapter;
}
const timeout = (delay) => new Promise((r) => setTimeout(r, delay));
export class Room {
  constructor(profile, callbacks, codec = {}) {
    this.identify = codec.profile || identity;
    this.normalize = codec.normalize || normalizeInput;
    this.key = codec.key || key;
    this.profile = this.identify(profile);
    this.events = callbacks;
    this.index = 0;
    this.clients = new Map();
    this.crew = [this.profile, null, null, null];
    this.reserved = new Map();
    this.closed = false;
    this.id = token(22);
    try {
      this.id = sessionStorage.rrSession || this.id;
      sessionStorage.rrSession = this.id;
    } catch {}
    this.timer = setInterval(() => this.pulse(), 1200);
  }
  signal(isHost, code = "") {
    this.host = isHost;
    this.code = isHost ? token(7) : code;
    this.online = false;
    let peer = (this.peer = new Peer(
      isHost ? this.key(this.code) : "rrguest-" + token(14),
      signal,
    ));
    this.deadline = performance.now() + 14500;
    peer.on("open", () => {
      if (this.closed) return;
      this.online = true;
      if (isHost) {
        this.deadline = 0;
        this.events.ready();
      } else
        this.connect(
          peer.connect(this.key(code), {
            reliable: true,
            serialization: "json",
          }),
        );
    });
    peer.on("connection", (c) => (isHost ? this.accept(c) : c.close()));
    peer.on("disconnected", () => {
      if (this.closed) return;
      this.online = false;
      if (isHost)
        setTimeout(() => {
          if (!this.closed && peer.disconnected && !peer.destroyed)
            peer.reconnect();
        }, 2600);
    });
    peer.on("error", (err) => {
      if (
        this.closed ||
        (isHost && this.clients.size) ||
        (!isHost && this.link?.open)
      )
        return;
      if (err.type === "unavailable-id" && isHost) {
        peer.destroy();
        this.signal(true);
        return;
      }
      this.deadline = 0;
      this.events.error(
        err.type === "peer-unavailable"
          ? "Room not found. Check the code and keep the host tab open."
          : "Room service unavailable. Retry or use direct pairing.",
      );
    });
  }
  pulse() {
    if (this.closed) return;
    let now = performance.now();
    if (this.deadline && now > this.deadline) {
      this.deadline = 0;
      this.events.error(
        "Connection timed out. Try direct pairing or another network.",
      );
    }
    if (this.host) {
      for (let [i, c] of this.clients) {
        if (now - c.last > 15000) {
          this.remove(i, c);
          continue;
        }
        this.send(c, { kind: "ping" });
      }
    } else if (this.link?.open && this.joined && now - this.last > 15000)
      this.lost();
  }
  send(c, m) {
    if (
      c?.open &&
      (!(m.kind === "frame" || m.kind === "input") ||
        c.dataChannel?.bufferedAmount < 54000 ||
        m.w)
    ) {
      try {
        c.send(m);
      } catch {}
    }
  }
  broadcast(m) {
    for (let c of this.clients.values()) this.send(c, m);
  }
  accept(c) {
    let slot = -1,
      joined = false;
    const close = () => {
      if (joined) this.remove(slot, c);
    };
    c.on("close", close);
    c.on("error", close);
    let expiry = setTimeout(() => {
      if (!joined) c.close();
    }, 180000);
    c.on("data", (m) => {
      if (this.closed || !m || typeof m !== "object") return;
      if (!joined) {
        if (
          m.kind !== "hello" ||
          typeof m.id !== "string" ||
          m.id.length !== 22
        )
          return;
        clearTimeout(expiry);
        let existing = this.reserved.get(m.id);
        slot =
          existing && !this.clients.has(existing)
            ? existing
            : this.crew.findIndex((a, i) => i > 0 && !a);
        if (slot < 1 || (this.events.playing() && existing !== slot)) {
          this.send(c, {
            kind: "reject",
            text:
              slot < 1
                ? "All four seats are taken."
                : "Match in progress. Ask the host to return to the lobby.",
          });
          setTimeout(() => c.close(), 800);
          return;
        }
        for (let [key, v] of this.reserved)
          if (v === slot) this.reserved.delete(key);
        this.reserved.set(m.id, slot);
        this.crew[slot] = this.identify(m.profile);
        this.clients.set(slot, c);
        joined = true;
        c.last = performance.now();
        this.send(c, { kind: "welcome", slot, crew: this.crew });
        this.events.change(slot, true);
        return;
      }
      if (this.clients.get(slot) !== c) return;
      c.last = performance.now();
      if (m.kind === "input" && m.value && typeof m.value === "object")
        this.events.input(slot, this.normalize(m.value), m.seed);
    });
  }
  remove(i, c) {
    if (this.closed || this.clients.get(i) !== c) return;
    this.clients.delete(i);
    this.crew[i] = null;
    c.close();
    this.events.change(i, false);
  }
  connect(c) {
    this.link = c;
    c.on("open", () =>
      this.send(c, { kind: "hello", id: this.id, profile: this.profile }),
    );
    c.on("data", (m) => {
      if (this.closed || !m) return;
      this.last = performance.now();
      if (m.kind === "ping") {
        this.send(c, { kind: "pong" });
        return;
      }
      if (m.kind === "reject") {
        this.deadline = 0;
        this.rejected = true;
        this.events.error(m.text);
        return;
      }
      if (m.kind === "welcome") {
        this.deadline = 0;
        this.joined = true;
        this.index = m.slot;
        this.crew = m.crew;
        this.events.ready();
        return;
      }
      if (this.joined) this.events.message(m);
    });
    c.on("close", () => this.lost());
    c.on("error", () => this.lost());
  }
  lost() {
    if (this.closed || this.rejected) return;
    this.rejected = true;
    this.deadline = 0;
    this.events.error(
      "Lost the host. Rejoin with the same room code in this tab.",
    );
  }
  async direct(offer) {
    let isHost = !offer;
    this.host = isHost;
    if (this.pending && !this.pending.open) this.pending.close();
    let pc = new RTCPeerConnection(
      dev
        ? { iceServers: [{ urls: "stun:127.0.0.1:3478" }] }
        : util.defaultConfig,
    );
    let c = (this.pending = pairing(pc));
    this.pc = pc;
    if (isHost) {
      this.accept(c);
      c.wire(pc.createDataChannel("rr"));
      await pc.setLocalDescription(await pc.createOffer());
    } else {
      this.connect(c);
      pc.ondatachannel = (e) => c.wire(e.channel);
      let desc = decode(offer);
      if (desc.type !== "offer") throw Error("Invalid invitation");
      await pc.setRemoteDescription(desc);
      await pc.setLocalDescription(await pc.createAnswer());
    }
    if (pc.iceGatheringState !== "complete")
      await Promise.race([
        timeout(4200),
        new Promise(
          (r) =>
            (pc.onicegatheringstatechange = () => {
              if (pc.iceGatheringState === "complete") r();
            }),
        ),
      ]);
    return encode(pc.localDescription);
  }
  async answer(value) {
    let desc = decode(value);
    if (desc.type !== "answer") throw Error("Invalid answer");
    await this.pc.setRemoteDescription(desc);
  }
  close() {
    this.closed = true;
    clearInterval(this.timer);
    this.link?.close();
    this.pending?.close();
    for (let c of this.clients.values()) c.close();
    this.peer?.destroy();
  }
}
