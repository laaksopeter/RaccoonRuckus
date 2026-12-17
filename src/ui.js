import {
  modes,
  maps,
  loot,
  money,
  hats,
  home,
  colors,
  missions,
  names,
  bin,
  events,
  clamp,
} from "./catalog.js";
import { awards, prompt, load, bagValue, missionProgress } from "./game.js";
export const ui = document.querySelector("#ui"),
  $ = (s) => document.querySelector(s);
const icons = {
  play: "M6 4L20 12 6 20Z",
  next: "M9 5L16 12 9 19",
  back: "M15 5L8 12 15 19",
  team: "M16 21V19A4 4 0 0 0 12 15H6A4 4 0 0 0 2 19V21M9 3A4 4 0 1 1 8.99 3M17 4Q23 7 17 11M19 15Q22 16 22 21",
  gear: "M12 8A4 4 0 1 1 11.99 8M10 2H14L15 5L18 6L21 6L23 10L20 12L22 16L19 19L16 18L14 22H10L9 19L5 18L3 18L1 14L4 12L2 8L5 5L8 6Z",
  help: "M12 2A10 10 0 1 1 11.99 2M9 9Q9 6 12 6Q15 6 15 9Q15 11 12 12V13M12 17V17.2",
  home: "M2 11L12 3L22 11M5 9V21H19V9M10 21V14H14V21",
  copy: "M8 8H21V21H8ZM15 5V3H3V15H5",
  pause: "M8 5V19M16 5V19",
  sound: "M3 9H7L13 4V20L7 15H3ZM17 8Q21 12 17 16M20 5Q26 12 20 19",
  mute: "M3 9H7L13 4V20L7 15H3ZM17 10L22 15M22 10L17 15",
  pencil: "M4 20L9 19L21 7L17 3L5 15ZM14 6L18 10",
  flag: "M5 22V4Q10 1 14 4T22 4V15Q16 18 12 15T5 15",
  bin: "M4 6H20M9 6V3H15V6M6 6L7 21H17L18 6M10 10V17M14 10V17",
  star: "M12 2L15 9 22 10 17 15 18 22 12 18 6 22 7 15 2 10 9 9Z",
};
export const ic = (k) =>
  '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' +
  icons[k] +
  '"/></svg>';
export const safe = (x) =>
  String(x).replace(/[<>&"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
export const btn = (cmd, txt, cls = "btn", icon = "") =>
  '<button class="' +
  cls +
  '" data-cmd="' +
  cmd +
  '" ' +
  (cls === "round" ? 'aria-label="' + txt + '" title="' + txt + '"' : "") +
  ">" +
  (icon ? ic(icon) : "") +
  (cls === "round" ? "" : txt) +
  "</button>";
export function panel(title, body, back = "home", cls = "") {
  ui.innerHTML =
    '<div class="backdrop ' +
    (cls === "den" ? "den" : "") +
    '"><section class="panel ' +
    cls +
    '"><div class="top">' +
    (back ? btn(back, "Back", "round", "back") : "") +
    "<h2>" +
    title +
    "</h2></div>" +
    body +
    "</section></div>";
}
export function title(p) {
  let logo = ["RACCOON", "RUCKUS"]
    .map(
      (t) =>
        "<div>" +
        [...t].map((ch) => "<span>" + ch + "</span>").join("") +
        "</div>",
    )
    .join("");
  ui.innerHTML =
    '<main class="home"><div><h1 class="logo" aria-label="Raccoon Ruckus">' +
    logo +
    '</h1><div class="tagline">Grab what you can. Drag the rest.</div></div><div class="mainbuttons">' +
    btn("solo", "Play solo" + ic("next"), "btn", "play") +
    btn("online", "Play online" + ic("next"), "btn green", "team") +
    '<div class="line">' +
    btn("den", "My den", "small", "home") +
    btn("help", "How to play", "small", "help") +
    '</div></div></main><div class="corner">' +
    btn(
      "mute",
      p.sound ? "Mute" : "Sound",
      "round",
      p.sound ? "sound" : "mute",
    ) +
    btn("settings", "Settings", "round", "gear") +
    "</div>" +
    btn(
      "den",
      safe(p.name) + " <strong>" + money(p.cash) + "</strong>" + ic("pencil"),
      "nameplate",
    );
}
const select = (id, opts, v, disabled) =>
  '<select id="' +
  id +
  '" ' +
  (disabled ? "disabled" : "") +
  ">" +
  opts
    .map(
      (n, i) =>
        '<option value="' +
        i +
        '" ' +
        (i === v ? "selected" : "") +
        ">" +
        n +
        "</option>",
    )
    .join("") +
  "</select>";
export const nameInput = (p) =>
  '<label for="name">Your raccoon</label><input maxlength="14" id="name" autocomplete="nickname" value="' +
  safe(p.name) +
  '"/>';
export function lobby(c, room, p) {
  let visitor = room && !room.host;
  let crew = room?.crew || [p, null, null, null];
  let seats = crew
    .map(
      (a, i) =>
        '<div class="seat" style="color:' +
        colors[i] +
        '"><span></span>' +
        safe(a?.name || "AI raccoon") +
        "<b>" +
        (i === 0 && c.mode === 5
          ? "GUARD"
          : (c.mode === 1 ? "TEAM " + ((i % 2) + 1) + " · " : "") +
            (i === (room?.index || 0) ? "YOU" : a ? "GUEST" : "BOT")) +
        "</b></div>",
    )
    .join("");
  let invite = room
    ? '<div class="row"><span class="code cash">' +
      (room.code || "Direct") +
      "</span>" +
      (!visitor && room.code ? btn("copy", "Invite", "small", "copy") : "") +
      (!visitor ? btn("pairHost", "Pair", "small") : "") +
      "</div>"
    : "";
  let str =
    '<div class="two"><div>' +
    invite +
    (room ? "" : nameInput(p)) +
    "<label>Tonight’s crew</label>" +
    seats +
    '<p class="hint">' +
    (room
      ? "Keep the host tab open. AI takes over disconnected seats."
      : "Bots fill the other seats. Choose a difficulty or try a story challenge.") +
    '</p></div><div><label for="mode">Game mode</label>' +
    select(
      "mode",
      modes.map((m) => m[0]),
      c.mode,
      visitor,
    ) +
    '<p class="hint">' +
    modes[c.mode][1] +
    '</p><label for="place">Neighborhood</label>' +
    select(
      "place",
      maps.map((m) => m[0]),
      c.map,
      visitor,
    ) +
    '<p class="hint">' +
    maps[c.map][1] +
    '</p><div class="line"><div><label for="length">Length</label>' +
    select(
      "length",
      ["2 min", "4 min", "6 min", "10 min"],
      [120, 240, 360, 600].indexOf(c.duration),
      visitor || c.mode === 6,
    ) +
    '</div><div><label for="skill">Difficulty</label>' +
    select("skill", ["Cozy", "Normal", "Wild"], c.difficulty, visitor) +
    "</div></div></div></div>";
  panel(
    room ? "Family room" : "Solo heist",
    str +
      (visitor
        ? "<h3>Waiting for the host…</h3>"
        : btn("start", "Start heist", "btn", "play")) +
      (room ? "" : btn("missions", "Story challenges", "small", "flag")),
    room ? "leave" : "home",
    "large",
  );
}
export function howto(back) {
  let controls = [
    ["Move · sprint · sneak", "WASD / arrows · Shift · V"],
    ["Grab · drop · tag", "E"],
    ["Ride · help · rescue · interact", "F"],
    ["Throw · sniff for loot", "Q · R"],
    ["Jump / vault · tackle", "Space · C"],
    ["Call out · play dead", "X · Z"],
    ["Guard trap · camera", "T · J / L · wheel"],
    ["Menu", "Esc"],
  ];
  panel(
    "How to play",
    "<p>Follow the colored ring under your raccoon. Grab loot, then run up to your matching bin to bank it automatically. Gold sparkles mark valuables.</p>" +
      controls
        .map(
          ([t, k]) =>
            '<div class="listrow">' + t + " <kbd>" + k + "</kbd></div>",
        )
        .join("") +
      '<h3 class="section">Make a clean getaway</h3><p>Stay out of sight, slip through doorways or jump over a windowsill. Sprinting, alarms and thrown loot attract attention. A question mark means a resident is investigating. An exclamation mark means run!</p><p>Use a cart to carry 12 slots. Press F beside a loaded friend to help carry heavy loot for half the payout. Tap Grab repeatedly to escape a cage. Dash into a rival to make them drop something. Banked loot stays safe.</p><h3>On a controller</h3><p>Left stick moves, right stick rotates. A jumps, B dives, X grabs and Y interacts. Bumpers throw and sniff. Hold right trigger to sprint or left to sneak. Press a stick to play dead or set a trap.</p><h3>On touchscreens</h3><p>Drag the left stick gently to sneak, all the way to sprint. Use the buttons on the right. Landscape works best.</p>' +
      btn(back, "Got it"),
    back,
  );
}
export function challenges(p) {
  panel(
    "Story challenges",
    missions
      .map(
        ([t, d, m], i) =>
          '<button class="tile" data-cmd="quest' +
          i +
          '"><span><strong>' +
          (i + 1) +
          ". " +
          t +
          "</strong><small>" +
          maps[m][0] +
          " · " +
          d +
          "</small></span><em>" +
          ("★".repeat(p.stars[i]) || "›") +
          "</em></button>",
      )
      .join("") +
      "<p>Earn one star for the mission, a second for winning the match and a third for avoiding capture.</p>",
    "solo",
    "large",
  );
}
export function den(p, tab) {
  let opts = ["Hats", "Fur", "Decor", "Records"];
  let tabs =
    '<div class="line">' +
    opts
      .map((n, i) => btn("tab" + i, n, "chip " + (i === tab ? "selected" : "")))
      .join("") +
    "</div>";
  let labels = [hats, ["Grey", "Cinnamon", "Snow", "Plum", "Storm"], home][tab];
  let body =
    tab === 3
      ? "<p>" +
        p.matches +
        " heists · " +
        p.wins +
        " wins · Best haul " +
        money(p.best) +
        "</p><h3>Loot book · " +
        p.album.length +
        " / " +
        loot.length +
        "</h3><p>" +
        loot.map(([n], i) => (p.album.includes(i) ? n : "?")).join(" · ") +
        "</p>"
      : '<label>Choose or unlock with banked cash</label><div class="grid">' +
        labels
          .map((label, i) => {
            let id = tab + "-" + i,
              cost = costOf(tab, i),
              on = [p.hat === i, p.fur === i, p.decor.includes(i)][tab];
            return btn(
              "wear" + i,
              label +
                "<small>" +
                (on
                  ? "Equipped"
                  : p.owns.includes(id)
                    ? "Owned"
                    : money(cost)) +
                "</small>",
              "small " + (on ? "selected" : ""),
            );
          })
          .join("") +
        "</div>";
  panel(
    'My den <span class="cash">' + money(p.cash) + "</span>",
    tabs + body + nameInput(p) + btn("home", "Done", "btn green"),
    "home",
    "den",
  );
}
export const costOf = (t, i) => [180, 300, 250][t] + i * 85;
export function score(g, i, online, earned, stars) {
  let p = g.players[i],
    won = g.winner.includes(i),
    title =
      g.c.mode === 6
        ? "Night complete"
        : g.c.mission >= 0
          ? won
            ? "Mission complete"
            : "Try another night"
          : won
            ? "You won!"
            : g.winner.length
              ? g.winner.map((k) => safe(g.players[k].name)).join(" & ") +
                " won!"
              : "No winner tonight";
  let a = awards(g);
  let rows = [...g.players]
    .sort((a, b) => b.score - a.score)
    .map(
      (q) =>
        '<div class="seat" style="color:' +
        colors[q.i] +
        '"><span></span><div>' +
        safe(q.name) +
        (q.i === i ? " · You" : "") +
        '<div class="hint">' +
        a[q.i] +
        " · " +
        q.caught +
        ' caught</div></div><b style="font-size:17px;color:inherit">' +
        (q.guard ? q.count + " tags" : money(q.score)) +
        "</b></div>",
    )
    .join("");
  panel(
    title,
    (stars ? '<h3 class="cash">' + "★".repeat(stars) + "</h3>" : "") +
      rows +
      "<p>" +
      p.count +
      (p.guard ? " tags" : " items banked") +
      " · " +
      p.steals +
      " steals · " +
      p.assists +
      ' assists</p><h3>Den earnings <span class="cash">+' +
      money(earned) +
      "</span></h3>" +
      (i === 0
        ? btn("again", "Rematch", "btn", "play") +
          btn("lobby", "Change game", "btn green")
        : "<p>Waiting for the host to start a rematch…</p>") +
      btn(
        online ? "leave" : "home",
        online ? "Leave room" : "Main menu",
        "small",
      ),
    null,
  );
}
export function hud() {
  ui.innerHTML =
    '<div class="hud"><section class="block left" id="stats"></section><section id="clock" class="center block"></section><div class="right"><canvas id="map" width="296" height="238"></canvas>' +
    btn("pause", "Pause", "round", "pause") +
    '</div><div id="standings" class="block board"></div><div class="notice" id="notice"></div><div class="guide" id="guide"></div><div id="touch"><div id="stick"><i></i></div><div id="pad">' +
    [
      ["Grab", 1],
      ["Use", 32],
      ["Throw", 2],
      ["Jump", 4],
      ["Dash", 8],
      ["Sniff", 16],
      ["Call", 64],
      ["Flop", 128],
      ["Trap", 256],
    ]
      .map(([n, b]) => '<button data-bit="' + b + '">' + n + "</button>")
      .join("") +
    "</div></div></div>";
}
export function updateHUD(g, me, yaw) {
  let p = g.players[me],
    m = g.c.mode,
    c = colors[me],
    time = Math.ceil(m === 6 ? g.time : g.left),
    total = g.players.reduce((s, q) => s + q.score, 0);
  let danger = g.actors.some((a) => a.target === me && a.mad),
    inHouse = g.w.houses.find(
      (h) => Math.abs(p.x - h.x) < 10 && Math.abs(p.z - h.z) < 7,
    );
  let info = prompt(g, p);
  $("#stats").innerHTML =
    '<div class="score" style="color:' +
    c +
    '">' +
    (p.guard ? p.count + " / 7 tags" : money(p.score)) +
    '</div><span class="tiny">' +
    (p.guard
      ? "T · Trap " + (p.trapCD ? Math.ceil(p.trapCD) : "ready")
      : "Bag " +
        load(g, p) +
        "/" +
        (p.ride >= 0 && p.ride % 4 === 0 ? 12 : 5) +
        " · " +
        money(bagValue(g, p))) +
    '</span><div class="meter"><i style="width:' +
    p.energy +
    "%;background:" +
    c +
    '"></i></div><span class="tiny">' +
    (danger
      ? "CHASE!"
      : p.hidden
        ? "Hidden"
        : p.sneak
          ? "Sneaking"
          : p.noise > 4
            ? "Noisy"
            : "Quiet") +
    (inHouse ? " · Alert " + Math.round(g.heat[inHouse.i]) + "%" : "") +
    "</span>";
  $("#clock").innerHTML =
    '<div class="time" style="color:' +
    (m !== 6 && time <= 30 ? "#ff8678" : "") +
    '">' +
    Math.floor(time / 60) +
    ":" +
    String(time % 60).padStart(2, "0") +
    '</div><div class="tiny">' +
    (g.c.mission >= 0 ? "Story" : modes[m][0]) +
    "</div>";
  $("#standings").innerHTML = [...g.players]
    .sort((a, b) => b.score - a.score)
    .map(
      (q) =>
        '<div class="row" style="color:' +
        colors[q.i] +
        '"><strong>' +
        safe(q.name) +
        "</strong>" +
        (q.guard ? q.score + " tags" : money(q.score)) +
        "</div>",
    )
    .join("");
  let promptText =
    m === 1
      ? "Team " +
        ((me % 2) + 1) +
        " · " +
        money(p.score + g.players[(me + 2) % 4].score)
      : m === 2
        ? "Crew " +
          money(total) +
          " / $3,000 · Piano " +
          (g.players.some((q) => q.piano) ? "delivered" : "needed")
        : m === 3
          ? "Find " +
            p.list
              .filter((k) => !p.found.includes(k))
              .map((k) => loot[k][0])
              .join(" · ")
          : m === 4
            ? "Hold the golden gnome at sunrise"
            : m === 5
              ? "Guard " +
                g.players[0].count +
                "/7 · Thieves " +
                money(total - g.players[0].count) +
                " / $2,000"
              : g.time < 13
                ? "Grab loot and return to your bin"
                : g.event >= 0
                  ? events[g.event][0] +
                    " · " +
                    Math.ceil(g.until - g.time) +
                    "s"
                  : maps[g.c.map][0];
  if (g.c.mission >= 0)
    promptText =
      missions[g.c.mission][1] + " " + missionProgress(g, p).join(" / ");
  $("#notice").textContent = p.cage
    ? "Tap Grab to escape!"
    : danger
      ? "Run! Someone spotted you."
      : info.o && !p.guard
        ? info.grab
        : info.v
          ? "Use · " + info.v.label
          : promptText;
  $("#guide").innerHTML = [
    ["WASD", "Move"],
    ["E", p.guard ? "Tag" : info.o ? "Grab" : p.bag.length ? "Drop" : "Grab"],
    ["F", info.v?.label || "Use"],
    ["Q", "Throw"],
    ["Space", "Jump"],
    ["C", "Dash"],
    ["R", p.scent ? Math.ceil(p.scent) + "s" : "Sniff"],
    ["Shift", "Sprint"],
  ]
    .map(([k, v]) => "<span><kbd>" + k + "</kbd> " + v + "</span>")
    .join("");
  let a = $("#map").getContext("2d");
  a.fillStyle = "#111932ed";
  a.fillRect(0, 0, 296, 238);
  a.save();
  a.translate(148, 119);
  a.rotate(yaw);
  a.scale(4.42, 4.42);
  for (let h of g.w.houses) {
    a.fillStyle = g.heat[h.i] > 55 ? "#8e4554" : "#424e76";
    a.fillRect(h.x - 10, h.z - 7, 20, 14);
  }
  for (let o of g.items)
    if (
      o.owner === -1 &&
      (p.scan ||
        (m === 3 && p.list.includes(o.id)) ||
        (m === 2 && o.id === 19) ||
        (m === 4 && o.id === 20) ||
        loot[o.id][1] >= 190)
    ) {
      a.fillStyle = "#ffe680";
      a.fillRect(o.x - 0.43, o.z - 0.43, 0.86, 0.86);
    }
  for (let q of g.players) {
    let b = bin(q.i);
    a.fillStyle = colors[q.i];
    a.fillRect(b.x - 1, b.z - 1, 2, 2);
    a.beginPath();
    a.arc(q.x, q.z, q.i === me ? 1.46 : 1.01, 0, Math.PI * 2);
    a.fill();
    if (q.i === me) {
      a.lineWidth = 0.49;
      a.strokeStyle = "white";
      a.stroke();
    }
  }
  a.restore();
}
