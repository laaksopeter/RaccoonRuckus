import "./style.css";
import { View } from "./view.js";
import { create, tick, seat, finish, say, DT } from "./sim.js";
import { clamp, modes, profile, dist } from "./data.js";
import { Room } from "../src/room.js";
import { normalize } from "./sim.js";
const room = (who, callbacks) =>
  new Room(who, callbacks, {
    profile,
    normalize,
    key: (code) => "nw-clover-1-" + code,
  });
import { pack, unpack, encodeSave, decodeSave } from "./network.js";
import { home, hud, dialog, refresh, drawMap, waypoint, preset } from "./ui.js";
import { soundSettings, unlock, play } from "../src/sound.js";

const $ = (id) => document.getElementById(id),
  ux = $("ux");
const get = (k, d) => {
  try {
    return JSON.parse(localStorage["nw." + k]) ?? d;
  } catch {
    return d;
  }
};
function put(k, str) {
  try {
    if (str) localStorage["nw." + k] = str;
    else localStorage.removeItem("nw." + k);
    return true;
  } catch {
    return false;
  }
}
const touch = matchMedia("(pointer: coarse)").matches;
const prefs = {
  touch,
  music: true,
  sound: true,
  high: !touch,
  tips: true,
  ...get("prefs", {}),
};
soundSettings(prefs);
function visual() {
  try {
    return new View(prefs.high);
  } catch (e) {
    ux.textContent =
      "Neighborhood Wars needs WebGL 2. Enable hardware acceleration in your browser and reload.";
    throw e;
  }
}
const v = visual(),
  s = {
    who: profile(get("player", { name: "Neighbor", stache: true })),
    screen: "",
    prefs,
    view: v,
    room: null,
    me: 0,
    mode: 0,
    minutes: 30,
    saved: null,
    saves: [],
    chapter: 0,
    tab: 0,
    pin: -1,
    code: "",
  };
let keys = {},
  pad = {},
  drag,
  joy,
  queue = [],
  remote = [],
  seq = 0,
  run = "",
  lastSave = 0,
  frame = 0,
  timer,
  acc = 0,
  renderAt = 0,
  uiAt = 0;
const isHost = () => !s.room || s.room.host;
const active = () => s.g && !s.g.ended && !s.screen;
function notify(t, k) {
  const o = $("toast");
  o.textContent = t;
  o.classList.toggle("up", !!t);
  clearTimeout(timer);
  if (k)
    play(
      {
        cash: "bank",
        judge: "event",
        motor: "hop",
        lift: "grab",
        alert: "alarm",
        sneak: "freed",
      }[k] || k,
    );
  if (t) timer = setTimeout(() => notify(""), 2850);
}
function read(mode) {
  try {
    return decodeSave(localStorage["nw.save" + mode]);
  } catch {
    return null;
  }
}
function save(loud = false) {
  if (!s.g || !isHost()) return true;
  const ok = put("save" + s.g.mode, s.g.ended ? null : encodeSave(s.g));
  lastSave = s.g.time;
  if (!ok) notify("Could not save. Check browser storage.");
  else if (loud) notify("Saved on this device", "bank");
  return ok;
}
function stop() {
  keys = {};
  pad = {};
  drag = joy = null;
  queue = [];
  if ($("pad")) $("pad").firstChild.style.transform = "";
}
function display(a = "") {
  if (s.screen !== a) stop();
  s.screen = a;
  if (!a && s.g) {
    v.dirty = true;
    if (!$("hud")) ux.innerHTML = hud(prefs.touch);
    refresh(s);
  } else if (a) {
    ux.innerHTML = dialog(s);
    if (a === "map") drawMap($("bigmap"), s);
  } else {
    s.saves = modes.map((_, i) => read(i)).filter(Boolean);
    ux.innerHTML = home(s);
  }
}
function discard() {
  s.room?.close();
  s.room = null;
  s.me = 0;
  s.saved = null;
  s.g = null;
  s.invite = "";
}
function menu(a = "") {
  discard();
  v.home(s.who);
  notify("");
  display(a);
}
function sync() {
  if (!s.room?.host) return;
  s.room.broadcast({
    kind: "lobby",
    crew: s.room.crew,
    mode: s.mode,
    minutes: s.minutes,
    code: s.room.code || "",
  });
}
function snapshot(w = false) {
  if (s.room?.host && s.room.clients.size && s.g)
    s.room.broadcast({ kind: "frame", seed: run, data: pack(s.g), w });
}
function setup(g, id) {
  s.g = g;
  s.run = s.sneak = false;
  run = id;
  s.saved = null;
  seq = g.seq;
  lastSave = g.time;
  frame = 0;
  queue = [];
  s.pin = -1;
  remote = [null, null, null, null];
  acc = 0;
  v.remote = !isHost();
  v.start(g, s.me);
  notify("");
  display();
  if (isHost()) save();
}
function start(confirmed) {
  if (!isHost()) return;
  let g = s.saved,
    crew = s.room?.crew || [s.who, null, null, null];
  if (!confirmed && !g && read(s.mode)) {
    s.overwrite = modes[s.mode][0];
    display("replace");
    return;
  }
  if (g) {
    crew.forEach((who, i) => {
      if (who || !g.players[i].bot) seat(g, i, who);
    });
  } else g = create({ mode: s.mode, minutes: s.minutes }, crew);
  setup(g, Date.now().toString(36));
  snapshot(true);
}
function ended() {
  if (s.screen === "won") return;
  let win = s.g.winners.includes(s.me);
  if (isHost()) {
    save();
    snapshot(true);
  }
  display("won");
  notify("");
  play(win ? "win" : "bank");
}
function error(t) {
  s.status = t;
  s.code = s.room?.code || s.code;
  display("error");
}
function connect() {
  const r = room(s.who, {
    playing: () => !!s.g,
    ready() {
      if (s.room !== r) return;
      s.me = r.index;
      display("lobby");
      sync();
    },
    change(i, joined) {
      if (s.room !== r) return;
      if (s.g) {
        seat(s.g, i, r.crew[i]);
        remote[i] = null;
        say(
          s.g,
          null,
          s.g.players[i].name +
            (joined ? " rejoined" : " took over lot " + (i + 1)),
        );
        snapshot(true);
      } else {
        sync();
        display("lobby");
      }
    },
    input(i, input, id) {
      if (run !== id || !s.g || s.g.ended) return;
      const q = remote[i]?.q || [];
      if (input.cmd && q.length < 6) q.push(input.cmd);
      remote[i] = { input, at: performance.now(), q };
    },
    message(m) {
      if (s.room !== r) return;
      if (m.kind === "lobby") {
        if (s.g) {
          s.g = null;
          v.home(s.who);
        }
        s.mode = clamp(m.mode | 0, 0, 7);
        s.minutes = clamp(m.minutes | 0, 0, 90);
        r.crew = m.crew.map((p) => (p ? profile(p) : null));
        r.code = m.code;
        display("lobby");
      }
      if (m.kind === "frame") {
        try {
          let g = unpack(m.data);
          if (!s.g || run !== m.seed) setup(g, m.seed);
          else s.g = g;
          if (g.ended) ended();
        } catch {
          error(
            "Could not read the match. Both players should reload the game.",
          );
        }
      }
    },
    error(t) {
      if (s.room === r) error(t);
    },
  });
  s.room = r;
  return r;
}
function online(host) {
  if (!host) {
    s.code = ($("code")?.value || s.code).trim().toUpperCase();
    if (!/^[A-Z2-9]{7}$/.test(s.code)) {
      notify("Enter the seven-character room code");
      return;
    }
  }
  s.status = host ? "Opening a room…" : "Joining " + s.code + "…";
  display("waiting");
  connect().signal(host, s.code);
}
async function pair(guest) {
  let offer = $("input")?.value;
  if (guest && !offer) return notify("Paste an invitation first");
  const r = s.room || connect();
  s.status = "Preparing connection…";
  display("waiting");
  try {
    const value = await r.direct(guest ? offer : undefined);
    if (r === s.room) {
      s.invite = value;
      display("pair");
    }
  } catch {
    error("Invalid invitation or connection unavailable.");
  }
}
async function copy(value) {
  try {
    await navigator.clipboard.writeText(value);
    notify("Copied!", "grab");
  } catch {
    window.prompt("Copy this link or code", value);
  }
}
function camera() {
  v.yaw = s.me >= 2 ? Math.PI : 0;
  v.pitch = 0.71;
  v.zoom = 1;
}
function close() {
  switch (s.screen) {
    case "won":
      return;
    case "end":
    case "exit":
      return display("pause");
    case "replace":
      return display("lobby");
    case "pair":
      if (s.room?.host && (s.room.code || s.room.clients.size))
        return display("lobby");
      return menu("online");
    case "waiting":
    case "error":
      return menu("online");
    case "settings":
    case "guide":
      if (s.g) return display(s.back || "");
      break;
    case "lobby":
    case "online":
    case "resume":
      return menu();
    case "":
      if (s.g) return display("pause");
      return;
  }
  display();
}
function changeSetting(k) {
  prefs[k] = !prefs[k];
  put("prefs", JSON.stringify(prefs));
  soundSettings(prefs);
  unlock();
  if (v.high !== prefs.high) {
    v.high = prefs.high;
    v.resize();
  }
  display(s.screen);
}
function act(a) {
  const [what, n] = a.split("-"),
    i = +n;
  if ($("name")) {
    s.who.name = profile({ name: $("name").value }).name;
    put("player", JSON.stringify(s.who));
  }
  if (what === "do") {
    if (s.screen) display();
    queue.push(n);
    return;
  }
  if (what === "pin") {
    s.pin = i;
    display();
    if (!waypoint(s))
      notify(i === 7 ? "No active delivery" : "Waypoint cleared");
    return;
  }
  if (["offer", "pay"].includes(what)) {
    const price = clamp(Math.round(Number($("price").value) || 0), 0, 500);
    return act("do-" + what + ":" + i + ":" + price);
  }
  if (what === "extra" && n) {
    if (n === "turn") camera();
    else if (n === "zoom") v.zoom = v.zoom > 1.41 ? 0.78 : v.zoom + 0.34;
    else if (n === "run" || n === "sneak") {
      s[n] = !s[n];
      s[n === "run" ? "sneak" : "run"] = false;
      notify(n + " " + (s[n] ? "on" : "off"));
    } else return act("do-" + n);
    return display();
  }
  if (["prev", "next", "shirt", "stache"].includes(what)) {
    if (what === "shirt") s.who.shirt = i;
    else if (what === "stache") s.who.stache = !s.who.stache;
    else {
      let count = { hair: 5, hat: 6, skin: 4 }[n];
      s.who[n] = (s.who[n] + count + (what === "prev" ? -1 : 1)) % count;
    }
    put("player", JSON.stringify(s.who));
    v.home(s.who);
    return display("outfit");
  }
  switch (what) {
    case "close":
      return close();
    case "quit":
      if (save()) menu();
      return;
    case "solo":
      return display("lobby");
    case "host":
      return online(true);
    case "join":
      return online(false);
    case "retry":
      return menu("online");
    case "load":
    case "hostsave":
      s.saved = s.saves[i];
      s.mode = s.saved.mode;
      s.minutes = s.saved.minutes;
      return what === "load" ? start(true) : online(true);
    case "pair":
      s.invite = "";
      return display("pair");
    case "direct":
    case "directjoin":
      return pair(what === "directjoin");
    case "copy":
      return copy(s.invite);
    case "answer":
      return s.room.answer($("input").value).then(
        () => notify("Waiting for guest…"),
        () => notify("Check the answer and retry"),
      );
    case "share":
      return copy(location.href.split("#")[0] + "#join=" + s.room.code);
    case "lobby":
      s.g = null;
      v.home(s.who);
      sync();
      return display("lobby");
    case "toggle":
      return changeSetting(n);
    case "music":
      return changeSetting("music");
    case "full":
      return (
        document.fullscreenElement
          ? document.exitFullscreen()
          : document.documentElement.requestFullscreen?.()
      )
        ?.then(() => display("settings"))
        .catch(() => notify("Fullscreen unavailable"));
    case "mode":
      s.mode = i;
      s.minutes = modes[i][1];
      sync();
      return display("lobby");
    case "time":
      s.minutes = preset[i];
      sync();
      return display("lobby");
    case "again":
    case "start":
    case "confirm":
      return start(what !== "start");
    case "save":
      return save(true);
    case "finish":
      finish(s.g);
      return ended();
    case "cat":
      s.tab = i;
      return display("shop");
    case "chapter":
      s.chapter = i;
      return display("guide");
    case "guide":
    case "settings":
      s.back = s.screen === "pause" ? "pause" : "";
      break;
  }
  display(a);
}
ux.addEventListener("click", (e) => {
  const el = e.target.closest("button");
  if (!el) return;
  unlock();
  play("click");
  act(el.dataset.a);
});
window.addEventListener("resize", () => v.resize());
window.addEventListener("pagehide", () => save());
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    save();
    stop();
    if (active() && !s.room) display("pause");
  }
});
window.addEventListener("blur", stop);

const actions = {
  KeyE: "use",
  KeyF: "lift",
  KeyX: "call",
  KeyG: "drop",
  KeyQ: "throw",
  KeyC: "hit",
  Space: "jump",
  Tab: "next",
};
const shortcuts = {
  KeyB: "shop",
  KeyP: "pranks",
  KeyT: "trade",
  KeyM: "map",
  KeyR: "report",
  KeyN: "jobs",
  KeyH: "guide",
};
window.addEventListener("keydown", (e) => {
  if (e.metaKey || e.altKey || e.ctrlKey) return;
  const k = e.code;
  if (k === "Escape") {
    if (!e.repeat) close();
    return;
  }
  if (e.target.matches("input,textarea")) {
    if (k === "Enter" && e.target.id === "code") act("join");
    return;
  }
  if (!s.g || s.g.ended) return;
  if (shortcuts[k] && !e.repeat) {
    if (s.screen === shortcuts[k]) close();
    else if (!s.screen) act(shortcuts[k]);
    return;
  }
  if (!active()) return;
  if (actions[k] || k.startsWith("Arrow")) e.preventDefault();
  keys[k] = true;
  if (!e.repeat) {
    unlock();
    if (actions[k]) queue.push(actions[k]);
    if (k === "KeyK") camera();
  }
});
window.addEventListener("keyup", (e) => {
  delete keys[e.code];
});
window.addEventListener("pointerdown", (e) => {
  if (!active() || e.target.closest("button")) return;
  if (e.target.closest("#pad")) {
    const el = $("pad"),
      r = el.getBoundingClientRect();
    joy = {
      id: e.pointerId,
      x: r.x + r.width / 2,
      y: r.y + r.height / 2,
      r: r.width * 0.38,
      el: el.firstChild,
    };
    move(e);
  } else drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
  e.target.setPointerCapture(e.pointerId);
});
function move(e) {
  if (!active()) return;
  if (joy?.id === e.pointerId) {
    let x = (e.clientX - joy.x) / joy.r,
      z = (e.clientY - joy.y) / joy.r,
      d = Math.max(1, Math.hypot(x, z));
    joy.dx = x / d;
    joy.dz = z / d;
    joy.el.style.transform =
      "translate(" + joy.dx * joy.r + "px," + joy.dz * joy.r + "px)";
  } else if (drag?.id === e.pointerId) {
    v.yaw -= (e.clientX - drag.x) * 0.008;
    v.pitch = clamp(v.pitch + 0.004 * (e.clientY - drag.y), 0.39, 1.36);
    drag.x = e.clientX;
    drag.y = e.clientY;
  }
}
window.addEventListener("pointermove", move);
for (const event of ["pointerup", "pointercancel"])
  window.addEventListener(event, (e) => {
    if (joy?.id === e.pointerId) {
      joy.el.style.transform = "";
      joy = null;
    }
    if (drag?.id === e.pointerId) drag = null;
  });
window.addEventListener(
  "wheel",
  (e) => {
    if (active()) v.zoom = clamp(v.zoom + e.deltaY * 0.00085, 0.62, 1.94);
  },
  { passive: true },
);
function controller(dt) {
  const gp = navigator.getGamepads?.()[0];
  if (!gp || !s.g) return;
  const prev = pad.buttons || [],
    b = gp.buttons.map((k) => k.pressed);
  if (b[9] && !prev[9]) close();
  const axis = (i) => (Math.abs(gp.axes[i]) > 0.19 ? gp.axes[i] : 0);
  pad = { x: axis(0), z: axis(1), run: b[7], sneak: b[6], buttons: b };
  if (active()) {
    v.yaw -= axis(2) * dt * 2;
    v.pitch = clamp(v.pitch + axis(3) * dt, 0.39, 1.36);
    ["use", "drop", "lift", "jump", "hit", "throw"].forEach((cmd, i) => {
      if (b[i] && !prev[i]) queue.push(cmd);
    });
  } else {
    let list = [...document.querySelectorAll("button")];
    if (b[1] && !prev[1]) close();
    else if (b[0] && !prev[0]) document.activeElement?.click();
    else
      for (let i = 12; i < 16; i++)
        if (b[i] && !prev[i])
          list[
            (list.indexOf(document.activeElement) +
              list.length +
              ([12, 14].includes(i) ? -1 : 1)) %
              list.length
          ]?.focus();
  }
}
function input() {
  if (!active()) return { x: 0, z: 0, cmd: "" };
  const x =
    (joy?.dx || pad.x || 0) +
    Number(!!(keys.KeyD || keys.ArrowRight)) -
    Number(!!(keys.KeyA || keys.ArrowLeft));
  const z =
    (joy?.dz || pad.z || 0) +
    Number(!!(keys.KeyS || keys.ArrowDown)) -
    Number(!!(keys.KeyW || keys.ArrowUp));
  let c = Math.cos(v.yaw),
    d = Math.sin(v.yaw);
  return {
    x: c * x + d * z,
    z: c * z - d * x,
    run: !!(s.run || pad.run || keys.ShiftLeft || keys.ShiftRight),
    sneak: !!(s.sneak || pad.sneak || keys.KeyV),
    cmd: queue.shift() || "",
  };
}
function simulate(time) {
  const r = s.room,
    g = s.g;
  if (!g || g.ended || (!r && s.screen)) return;
  const value = input();
  if (!isHost()) {
    if (value.cmd || frame++ % 2 === 0)
      r.send(r.link, { kind: "input", seed: run, value, w: !!value.cmd });
    return;
  }
  const moves = remote.map((u) =>
    u && time - u.at < 480 ? { ...u.input, cmd: u.q.shift() || "" } : {},
  );
  moves[0] = value;
  tick(g, moves);
  if (++frame % 3 === 0) snapshot();
  if (g.ended) ended();
  else if (g.time - lastSave > 10) save();
}
let last = performance.now(),
  lastMotor = 0;
function pump() {
  const now = performance.now();
  const dt = Math.min(0.42, Math.max(0, (now - last) / 1000));
  last = now;
  controller(dt);
  if (active()) v.yaw += ((keys.KeyJ ? 1 : 0) - (keys.KeyL ? 1 : 0)) * dt * 2;
  acc += dt;
  while (acc >= DT) {
    acc -= DT;
    simulate(now);
  }
}
setInterval(pump, 16);
function loop(now) {
  requestAnimationFrame(loop);
  if (s.g) {
    const g = s.g;
    for (const m of g.log)
      if (m.n > seq) {
        seq = m.n;
        if ((m.to < 0 || m.to === s.me) && !g.ended) notify(m.text, m.sound);
      }
    if (now - uiAt > 100) {
      uiAt = now;
      refresh(s);
      if (s.screen === "map") drawMap($("bigmap"), s);
    }
    const target = g.players[s.me].mark || waypoint(s);
    v.waypoint = target;
    if (target && !g.players[s.me].mark && dist(g.players[s.me], target) < 3) {
      s.pin = -1;
      notify("Destination reached", "grab");
    }
    const p = g.players[s.me];
    if (active() && p.ride >= 0 && p.walking && now - lastMotor > 290) {
      lastMotor = now;
      play("motor");
    }
  }
  const paused = s.screen;
  if (
    document.hidden ||
    (!v.dirty &&
      (paused ||
        (!s.g && v.slow) ||
        now - renderAt < (s.g ? (v.slow ? 120 : 0) : 33)))
  )
    return;
  if (renderAt > 0 && now - renderAt > 220 && !v.dirty && !paused)
    v.slow = true;
  v.dirty = false;
  v.draw(s.g, now / 1000, Math.min(0.4, (now - renderAt) / 1000));
  renderAt = now;
}
s.code = location.hash.match(/^#join=([A-Z2-9]{7})$/)?.[1] || "";
menu(s.code ? "online" : "");
requestAnimationFrame(loop);
