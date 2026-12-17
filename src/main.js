import "./style.css";
import { View } from "./view.js";
import { Room } from "./room.js";
import { newGame, defaults, tick, DT, finish, stepPlayer } from "./game.js";
import { snapshot, applyFrame, identity } from "./wire.js";
import { missions, clamp } from "./catalog.js";
import { controls, reset, read } from "./input.js";
import { listen, play, soundSettings, unlock } from "./sound.js";
import {
  ui,
  $,
  safe,
  btn,
  panel,
  title,
  lobby,
  howto,
  challenges,
  den,
  costOf,
  score,
  hud,
  updateHUD,
  nameInput,
} from "./ui.js";
const prefs = {
  name: "Rascal",
  hat: 1,
  fur: 0,
  decor: [],
  owns: ["0-0", "0-1", "0-2", "1-0", "1-1"],
  cash: 0,
  album: [],
  stars: Array(8).fill(0),
  wins: 0,
  best: 0,
  matches: 0,
  sound: true,
  music: true,
  quality: 1,
};
try {
  Object.assign(prefs, JSON.parse(localStorage.ruckusSave || "{}"));
} catch {}
function save() {
  try {
    localStorage.ruckusSave = JSON.stringify(prefs);
  } catch {
    toast("Storage unavailable. Progress lasts this session.");
  }
}
let view;
try {
  view = new View();
} catch {
  ui.innerHTML =
    '<div class="loading">This game needs WebGL 2. Enable hardware acceleration or try another browser.</div>';
  throw Error("WebGL 2 required");
}
soundSettings(prefs);
let reward = [0, 0],
  room = null,
  mode = "home",
  g = null,
  me = 0,
  conf = { ...defaults },
  tab = 0,
  scheduled,
  seq = 0,
  hudTime = 0,
  count = 0,
  clock = 0,
  frameCount = 0,
  inputs = [],
  lastInput = [],
  pressed = 0,
  latest = null,
  received = 0,
  ended = false;
const root = location.href.split("#")[0];
const seed = () => crypto.getRandomValues(new Uint32Array(1))[0];
function toast(text, life = 1900) {
  let popup = $("#popup");
  popup.textContent = text;
  clearTimeout(scheduled);
  scheduled = setTimeout(() => (popup.textContent = ""), life);
}
function go(where) {
  mode = where;
  reset();
}
function close() {
  room?.close();
  room = null;
  me = 0;
  history.replaceState(null, "", root);
}
function menu() {
  if (g || !view.menu) view.title(prefs);
  g = null;
  ended = false;
  document.body.classList.remove("play");
}
function home() {
  close();
  menu();
  conf.mission = -1;
  go("home");
  title(prefs);
}
function online(code = "") {
  menu();
  go("online");
  panel(
    "Play online",
    nameInput(prefs) +
      "<p>One player hosts. Share the invite link or enter the seven-character room code on another device.</p>" +
      btn("host", "Host a room", "btn green", "team") +
      '<label for="code">Room code</label><input id="code" class="code" autocomplete="off" maxlength="7" placeholder="XXXXXXX" value="' +
      safe(code) +
      '">' +
      btn("join", "Join room") +
      '<p class="hint">Rooms use WebRTC and PeerJS. Share invites only with people you trust. The host must keep this tab open.</p>' +
      btn("pairHost", "Direct pairing", "small"),
  );
}
function settings() {
  go("settings");
  panel(
    "Settings",
    ["Sound effects", "Music", "High resolution"]
      .map(
        (v, i) =>
          '<div class="listrow">' +
          v +
          btn(
            "pref" + i,
            prefs[["sound", "music", "quality"][i]] ? "On" : "Off",
            "chip",
          ) +
          "</div>",
      )
      .join("") +
      '<p>Turn off high resolution for smoother gameplay on older graphics hardware.</p><p class="hint">Scores, unlocks and settings are stored in this browser.</p>' +
      btn("home", "Done"),
  );
}
function showLobby() {
  menu();
  go("lobby");
  conf.mission = -1;
  if (room) {
    me = room.index;
    if (room.host) {
      room.crew[0] = identity(prefs);
      room.broadcast({ kind: "lobby", crew: room.crew, conf });
    }
  }
  lobby(conf, room, prefs);
}
function leave() {
  go("leave");
  panel(
    room.host ? "Close this room?" : "Leave this room?",
    "<p>" +
      (room.host
        ? "This disconnects every player."
        : "A bot can take your place.") +
      "</p>" +
      btn("home", "Leave room") +
      btn("cancel", "Stay", "small"),
    null,
  );
}
async function clipboard(str) {
  try {
    await navigator.clipboard.writeText(str);
    toast("Copied!");
  } catch {
    let el = document.createElement("textarea");
    el.value = str;
    document.body.append(el);
    el.select();
    if (document.execCommand("copy")) toast("Copied!");
    else window.prompt("Copy this text", str);
    el.remove();
  }
}
function errorPanel(text) {
  if (!room) return;
  if (room.host && g && !g.over) {
    toast(text, 4200);
    return;
  }
  go("error");
  let code = room.code,
    host = room.host;
  panel(
    "Connection interrupted",
    "<p>" +
      safe(text) +
      "</p>" +
      (code
        ? btn(host ? "retryHost" : "retryJoin", "Try again", "btn green")
        : "") +
      btn(host ? "pairHost" : "pasteOffer", "Direct pairing") +
      btn("online", "Back to online", "small"),
    "home",
  );
}
function makeRoom() {
  close();
  let r = (room = new Room(prefs, {
    playing: () => !!g,
    error: (text) => {
      if (r === room) errorPanel(text);
    },
    ready() {
      if (room !== r) return;
      if (!g && mode !== "pair") showLobby();
      else if (mode === "pair" && !r.host) showLobby();
    },
    change(i, joined) {
      if (!g) {
        showLobby();
        return;
      }
      let q = g.players[i];
      q.human = joined;
      q.name = r.crew[i]?.name || q.name.replace(/ AI$/, "") + " AI";
      inputs[i] = {};
      if (joined) {
        r.send(r.clients.get(i), {
          kind: "start",
          c: g.c,
          crew: r.crew,
          count,
        });
        r.send(r.clients.get(i), snapshot(g));
      }
      toast(q.name + (joined ? " rejoined" : " · Bot took over"));
    },
    input(i, v, s) {
      if (!g || g.c.seed !== s) return;
      v.b |= inputs[i]?.b || 0;
      inputs[i] = v;
      lastInput[i] = performance.now();
    },
    message(m) {
      if (m.kind === "lobby") {
        r.crew = m.crew;
        conf = m.conf;
        showLobby();
      }
      if (m.kind === "start") {
        r.crew = m.crew;
        begin(m.c, m.crew, m.count);
      }
      if (m.kind === "frame" && g && !ended && m.seed === g.c.seed) {
        let p = g.players[me],
          ox = p.x,
          oz = p.z;
        if (!applyFrame(g, m)) return;
        received = performance.now();
        count = 0;
        if (
          latest &&
          p.human &&
          !g.over &&
          !p.stun &&
          Math.hypot(ox - p.x, oz - p.z) < 1.6
        ) {
          p.x += (ox - p.x) * 0.68;
          p.z += (oz - p.z) * 0.68;
        }
        if (g.over) end();
      }
    },
  }));
  return r;
}
function connect(host, code) {
  if (!host && !/^[A-Z0-9]{7}$/.test(code)) {
    toast("Enter a seven-character code");
    return;
  }
  let r = makeRoom();
  go("connecting");
  panel(
    host ? "Opening a room…" : "Joining " + safe(code) + "…",
    "<p>Connecting to the room service.</p>" + btn("online", "Cancel", "small"),
    "online",
  );
  r.signal(host, code);
}
let invite = "",
  reply = "";
function pairHost() {
  if (!room?.host || g || (!room.online && !room.clients.size)) {
    makeRoom().host = true;
    menu();
  }
  let r = room;
  go("pair");
  panel(
    "Direct pairing",
    "<p>For networks where room codes fail. Each friend needs a separate invite. Share it privately because it contains network addresses.</p>" +
      btn("generate", "Create one invite", "btn green") +
      btn("pasteOffer", "I have an invite", "small") +
      (r.clients.size || r.code ? btn("lobby", "Return to room", "small") : ""),
    r.clients.size || r.code ? "lobby" : "online",
  );
}
async function generate() {
  let r = room;
  panel(
    "Creating invite…",
    "<p>Finding a route to your device.</p>",
    "pairHost",
  );
  try {
    let data = await r.direct();
    if (room !== r || mode !== "pair") return;
    invite = root + "#pair=" + data;
    panel(
      "Pair a friend",
      "<p>Send this private link to one person. Ask them to open it and copy the reply back to you.</p>" +
        btn("copyPair", "Copy invite link", "btn green", "copy") +
        '<label for="answer">Their reply</label><textarea id="answer" rows="3"></textarea>' +
        btn("answer", "Connect") +
        btn("lobby", "Return to room", "small"),
      "pairHost",
    );
  } catch {
    if (room === r) toast("Could not create invite. Try again.");
  }
}
function pasteOffer(s = "") {
  go("offer");
  panel(
    "Direct invitation",
    "<p>Only accept invitations from trusted friends. Pairing shares network addresses with your host.</p>" +
      nameInput(prefs) +
      '<label for="offer">Invitation</label><textarea id="offer" rows="2">' +
      safe(s) +
      "</textarea>" +
      btn("reply", "Make my reply"),
    "online",
  );
}
async function respond() {
  let link = $("#offer").value;
  let r = makeRoom();
  go("pair");
  panel("Creating reply…", "<p>Setting up a direct connection.</p>", "online");
  try {
    reply = await r.direct(link);
    if (room !== r || r.joined) return;
    panel(
      "Send your reply",
      '<p>Copy this reply and send it back to your host. Stay on this screen until the room opens.</p><textarea readonly rows="3">' +
        safe(reply) +
        "</textarea>" +
        btn("copyReply", "Copy reply", "btn green", "copy"),
      "online",
    );
  } catch {
    if (room === r) {
      pasteOffer(link);
      toast("This invite is incomplete or expired.");
    }
  }
}
function begin(c, crew, countdown = 3) {
  me = room?.index || 0;
  g = newGame(c, crew);
  ended = false;
  inputs = [];
  lastInput = [];
  clock = 0;
  seq = 0;
  frameCount = 0;
  hudTime = 0;
  pressed = 0;
  latest = null;
  received = 0;
  view.start(g, me);
  count = countdown;
  document.body.classList.add("play");
  go("play");
  hud();
  updateHUD(g, me, 0);
  toast("");
}
function start() {
  if (room && !room.host) return;
  let crew = room?.crew || [identity(prefs)],
    c = { ...conf, seed: seed() };
  if (room) room.broadcast({ kind: "start", c, crew, count: 3 });
  begin(c, crew);
}
function end() {
  if (ended) return;
  ended = true;
  go("results");
  toast("");
  let p = g.players[me],
    won = g.winner.includes(me),
    stars = 0;
  if (g.c.mission >= 0 && won) {
    stars =
      1 +
      Number(g.players.every((q) => q.score <= p.score)) +
      Number(!p.caught);
    prefs.stars[g.c.mission] = Math.max(stars, prefs.stars[g.c.mission]);
  }
  let earned =
    Math.floor((p.guard ? p.count * 160 : p.score) * 0.21) + (won ? 100 : 0);
  prefs.cash += earned;
  prefs.best = Math.max(prefs.best, p.score);
  prefs.wins += Number(won);
  prefs.matches++;
  prefs.album = [...new Set([...prefs.album, ...p.album])];
  save();
  reward = [earned, stars];
  play(won ? "win" : "event");
  score(g, me, !!room, earned, stars);
}
function resume() {
  go("play");
  hud();
  updateHUD(g, me, view.yaw);
}
function pause() {
  if (mode === "pause") {
    resume();
    return;
  }
  if (mode !== "play") return;
  go("pause");
  panel(
    room ? "Match in progress" : "Paused",
    (room ? "<p>The online match keeps running.</p>" : "") +
      btn("resume", "Back to game", "btn green") +
      btn("helpGame", "Controls", "small", "help") +
      (g.c.mode === 6 && me === 0 ? btn("finish", "Finish night") : "") +
      (me === 0
        ? btn("lobby", room ? "Return everyone to room" : "Change game", "btn")
        : "") +
      btn(room ? "leave" : "home", room ? "Leave room" : "Main menu", "small"),
    "resume",
  );
}
function equip(i) {
  let id = tab + "-" + i;
  if (!prefs.owns.includes(id)) {
    let price = costOf(tab, i);
    if (prefs.cash < price) {
      toast("Bank more loot to unlock this");
      return;
    }
    prefs.cash -= price;
    prefs.owns.push(id);
  }
  if (tab === 0) prefs.hat = i;
  if (tab === 1) prefs.fur = i;
  if (tab === 2)
    prefs.decor = prefs.decor.includes(i)
      ? prefs.decor.filter((n) => n !== i)
      : [...prefs.decor, i];
  save();
  view.title(prefs);
  den(prefs, tab);
}
function execute(cmd) {
  unlock();
  play("click");
  if (cmd.startsWith("quest")) {
    let i = +cmd.slice(5);
    conf = { ...conf, map: missions[i][2], mission: i, mode: 0, duration: 240 };
    start();
    return;
  }
  if (cmd.startsWith("tab")) {
    tab = +cmd.slice(3);
    den(prefs, tab);
    return;
  }
  if (cmd.startsWith("wear")) {
    equip(+cmd.slice(4));
    return;
  }
  if (cmd.startsWith("pref")) {
    let k = ["sound", "music", "quality"][+cmd.slice(4)];
    prefs[k] = +!prefs[k];
    save();
    soundSettings(prefs);
    view.high = !!prefs.quality;
    view.resize();
    settings();
    return;
  }
  switch (cmd) {
    case "mute":
      prefs.sound = !prefs.sound;
      prefs.music = prefs.sound;
      soundSettings(prefs);
      save();
      title(prefs);
      break;
    case "settings":
      settings();
      break;
    case "home":
      home();
      break;
    case "help":
      go("help");
      howto("home");
      break;
    case "helpGame":
      howto("resume");
      break;
    case "solo":
    case "lobby":
      showLobby();
      break;
    case "start":
    case "again":
      start();
      break;
    case "pause":
      pause();
      break;
    case "resume":
      resume();
      break;
    case "finish":
      finish(g);
      room?.broadcast(snapshot(g));
      end();
      break;
    case "leave":
      leave();
      break;
    case "cancel":
      if (g && !g.over) resume();
      else if (g) {
        go("results");
        score(g, me, true, ...reward);
      } else showLobby();
      break;
    case "online":
      close();
      online();
      break;
    case "host":
    case "retryHost":
      connect(true);
      break;
    case "retryJoin":
      connect(false, room.code);
      break;
    case "join":
      connect(false, $("#code").value.toUpperCase().trim());
      break;
    case "copy":
      clipboard(root + "#room=" + room.code);
      break;
    case "pairHost":
      pairHost();
      break;
    case "generate":
      generate();
      break;
    case "copyPair":
      clipboard(invite);
      break;
    case "pasteOffer":
      pasteOffer();
      break;
    case "reply":
      respond();
      break;
    case "copyReply":
      clipboard(reply);
      break;
    case "answer":
      room
        .answer($("#answer").value)
        .then(() => toast("Connecting…"))
        .catch(() => toast("Check the reply or make a new invite"));
      break;
    case "missions":
      go("missions");
      challenges(prefs);
      break;
    case "den":
      go("den");
      tab = 0;
      den(prefs, 0);
      break;
  }
}
ui.addEventListener("click", (e) => {
  let b = e.target.closest("[data-cmd]");
  if (b) execute(b.dataset.cmd);
});
ui.addEventListener("input", (e) => {
  if (e.target.id === "name") {
    prefs.name = identity({ name: e.target.value }).name;
    save();
  }
});
ui.addEventListener("change", (e) => {
  let el = e.target;
  if (el.tagName !== "SELECT" || (room && !room.host)) return;
  let i = +el.value;
  if (el.id === "mode") conf.mode = i;
  if (el.id === "place") conf.map = i;
  if (el.id === "skill") conf.difficulty = i;
  if (el.id === "length") conf.duration = [120, 240, 360, 600][i];
  showLobby();
});
ui.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && e.target.id === "code") execute("join");
});
controls(() => mode === "play", pause, view);
function loop(now) {
  let dt = Math.min(0.2, (now - prev) / 1000);
  prev = now;
  if (g && !ended && (mode === "play" || (room && mode !== "error"))) {
    if (count > 0) {
      if (mode === "play")
        $("#notice").textContent =
          (g.c.mode === 2
            ? "Bring the piano home!"
            : g.c.mode === 5 && me === 0
              ? "Guard the houses!"
              : g.c.mode === 3
                ? "Collect your three items!"
                : "Sneak past the sleepers") +
          " · " +
          Math.ceil(count);
      count = Math.max(0, count - dt);
      if (count === 0) play("event");
    } else {
      let move = mode === "play" ? read(view, dt) : { b: 0, x: 0, z: 0 };
      pressed |= move.b;
      clock += dt;
      while (clock >= DT && !g.over) {
        clock -= DT;
        move.b = pressed;
        pressed = 0;
        if (!room || room.host) {
          inputs[0] = move;
          for (let i = 1; i < 4; i++)
            if (now - lastInput[i] > 400) inputs[i] = {};
          tick(g, inputs);
          for (let i of inputs) if (i) i.b = 0;
          if (room && (++frameCount % 2 === 0 || g.over))
            room.broadcast(snapshot(g));
        } else {
          room.send(room.link, { kind: "input", value: move, seed: g.c.seed });
          latest = move;
          if (now - received < 320)
            stepPlayer(g, g.players[me], move, DT, true);
        }
      }
      if (g.over) end();
      if (mode === "play") {
        listen(g, me, view.yaw);
        for (let msg of g.feed)
          if (msg.n > seq) {
            seq = msg.n;
            if (msg.p === me || msg.p < 0) {
              toast(msg.txt, msg.p < 0 ? 2700 : 1350);
              play(msg.kind);
            } else if (msg.kind === "bank")
              play(
                "pop",
                clamp((g.players[msg.p].x - g.players[me].x) / 8, -1, 1),
              );
          }
        if (now > hudTime) {
          hudTime = now + 115;
          updateHUD(g, me, view.yaw);
        }
      }
    }
  }
  if (
    mode === "play" ||
    now - lastDraw > (mode === "home" || mode === "den" ? 32 : 240)
  ) {
    view.draw(now / 1000, dt);
    lastDraw = now;
  }
  requestAnimationFrame(loop);
}
let prev = performance.now(),
  lastDraw = 0;
if (matchMedia("(pointer:coarse)").matches)
  document.body.classList.add("touch");
let hash = location.hash;
home();
if (hash.startsWith("#room=")) online(hash.slice(6, 13));
if (hash.startsWith("#pair=")) pasteOffer(hash.slice(6));
requestAnimationFrame(loop);
window.addEventListener("pagehide", () => room?.close());
