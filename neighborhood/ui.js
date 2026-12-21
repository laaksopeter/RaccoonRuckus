import {
  catalog,
  shops,
  costs,
  pranks,
  jobs,
  traits,
  landmarks,
  lots,
  streets,
  modes,
  ratings,
  hats,
  shirts,
  money,
  fmtTime,
  colors,
  clamp,
  parcel,
  events,
  dist,
  mail,
  night,
  teams,
} from "./data.js";
import { describe, inspectionTime, duration } from "./sim.js";
import { item } from "./world.js";
const paths = {
  play: "M6 4v16l14-8z",
  online:
    "M15 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2 M12 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M17 4a4 4 0 0 1 0 7 M22 21v-2q0-4-4-5",
  shirt: "M7 3 2 6v6l4-1v10h12V11l4 1V6l-5-3Q12 10 7 3Z",
  book: "M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5Q17 3 12 6v15",
  settings:
    "M3 6h5m5 0h8M3 12h12m5 0h1M3 18h2m5 0h11M8 4h5v4H8zM15 10h5v4h-5zM5 16h5v4H5z",
  pause: "M7 5v14m10-14v14",
  trophy: "M6 3h12v6q0 6-6 6T6 9zM6 5H2q0 6 5 6m11-6h4q0 6-5 6M12 15v5m-5 1h10",
  map: "M2 5l7-2 6 2 7-2v16l-7 2-6-2-7 2zM9 3v16m6 2V5",
  job: "M4 5h3m10 0h3v17H4V5m4-3h8v5H8zM8 14l3 3 5-6",
  trade: "M2 7h19l-5-5m6 15H3l5 5",
  shop: "M2 3h3l3 12h11l3-9H6M10 20a1 1 0 1 1-2 0 1 1 0 1 1 2 0m10 0a1 1 0 1 1-2 0 1 1 0 1 1 2 0",
  prank: "M11 3 2 5l1 8q1 7 9 9 8-2 9-9l1-8-9-2zM7 9l2 1m8-1-2 1m-6 5q4 3 7-1",
  close: "M6 6l12 12M6 18 18 6",
  right: "M9 5l7 7-7 7",
  left: "M15 5l-7 7 7 7",
  home: "M2 11 12 2l10 9M5 9v12h5v-7h4v7h5V9",
  music:
    "M9 18V5l12-3v13M9 18a3 3 0 1 1-6 0 3 3 0 1 1 6 0M21 15a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
  sun: "M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2",
  moon: "M21 15A10 10 0 0 1 9 3a10 10 0 1 0 12 12z",
  clock: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2",
  back: "M4 10a9 9 0 1 1 2 9M4 4v6h6",
  save: "M3 3h14l4 4v14H3zM8 3v6h8V3M8 21v-6h8v6",
  copy: "M9 9h12v12H9zM5 16H3V3h13v2",
  star: "M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z",
};
export const icon = (k) =>
  paths[k]
    ? '<svg class="icon ' +
      k +
      '" viewBox="0 0 24 24" aria-hidden="true"><path d="' +
      paths[k] +
      '"/></svg>'
    : "";
export const esc = (t) =>
  String(t ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const b = (a, t, k = "", cls = "", attr = "") =>
  '<button data-a="' +
  a +
  '" class="' +
  cls +
  '" ' +
  attr +
  ">" +
  icon(k) +
  t +
  "</button>";
const ib = (a, k, name, cls = "") =>
  b(a, "", k, "round " + cls, 'aria-label="' + name + '" title="' + name + '"');
const panel = (title, content, k = "", cls = "", back = "close") =>
  '<div class="veil ' +
  cls +
  '"><section role="dialog" aria-label="' +
  esc(title) +
  '"><header>' +
  icon(k) +
  "<h2>" +
  title +
  "</h2>" +
  (back ? ib(back, "close", "Close") : "") +
  "</header>" +
  content +
  "</section></div>";
const body = (t) => '<div class="body">' + t + "</div>";
const foot = (t) => "<footer>" + t + "</footer>";
const btn = (a, t, k = "play") => b(a, t, k, "gold big");
const line = (k, v) =>
  '<div class="row"><span>' + k + "</span><strong>" + v + "</strong></div>";
const playerName = (p) =>
  '<span class="name" style="--c:' +
  colors[p.i] +
  '">' +
  esc(p.name) +
  "</span>";
const opts = (items, pre, cur) =>
  '<div class="tabs">' +
  items.map((t, i) => b(pre + i, t, "", cur === i ? "selected" : "")).join("") +
  "</div>";
const preset = [2, 5, 15, 20, 30, 45, 60];
const score = (g, n) => (g.mode === 3 ? money(n) : n.toLocaleString("en-US"));
const nameInput = (who) =>
  '<label>Display name<input value="' +
  esc(who.name) +
  '" maxlength="15" id="name" autocomplete="off" spellcheck="false"></label>';
const sign =
  '<h1 aria-label="Neighborhood Wars"><span>NEIGHBORHOOD</span><strong>WARS</strong><i>✦</i><i>✦</i></h1>';
export function home({ saves, prefs }) {
  return (
    '<div class="shade"></div><div class="title">' +
    sign +
    "<nav>" +
    btn("solo", "Play solo") +
    b("online", "Play online", "online", "green big") +
    (saves.length ? b("resume", "Continue", "back", "big") : "") +
    '<div class="flex">' +
    b("outfit", "Wardrobe", "shirt") +
    b("guide", "How to play", "book") +
    '</div></nav></div><div class="corner">' +
    ib(
      "music",
      "music",
      prefs.music ? "Mute music" : "Play music",
      prefs.music ? "" : "off",
    ) +
    ib("settings", "settings", "Settings") +
    '</div><a class="old" href="./ruckus.html">Raccoon Ruckus ' +
    icon("right") +
    "</a>"
  );
}
const modeInfo = (m, mins) =>
  "<h3>" +
  modes[m][0] +
  "</h3><p>" +
  modes[m][2] +
  "</p>" +
  (m < 6
    ? "<h4>Match length in minutes</h4>" +
      opts(preset, "time-", preset.indexOf(mins))
    : "");
function lobby(s) {
  const r = s.room,
    host = !r || r.host,
    crew = r ? r.crew : [s.who, null, null, null];
  let roster = crew
    .map(
      (p, i) =>
        '<div class="seat" style="--c:' +
        colors[i] +
        '"><b>' +
        esc(p?.name || "AI") +
        "</b><small>" +
        (i === s.me ? "You" : p ? (i === 0 ? "Host" : "Online") : "Open seat") +
        (s.mode === 5 ? " · " + (i % 2 ? "B" : "A") : "") +
        "</small></div>",
    )
    .join("");
  let invite = r?.code
    ? '<div class="invite"><span>Room code</span><strong>' +
      esc(r.code) +
      "</strong>" +
      b("share", "Copy link", "copy") +
      "</div>"
    : "";
  let pick =
    host && !s.saved
      ? '<div class="modegrid">' +
        modes
          .map(([t], i) =>
            b("mode-" + i, t, "", s.mode === i ? "selected" : ""),
          )
          .join("") +
        "</div>"
      : "";
  let details =
    host && !s.saved
      ? modeInfo(s.mode, s.minutes)
      : "<h3>" +
        modes[s.mode][0] +
        " · " +
        (s.minutes ? s.minutes + " min" : "Open play") +
        "</h3><p>" +
        (s.saved ? "Continuing your saved neighborhood. " : "") +
        modes[s.mode][2] +
        "</p>";
  return panel(
    r ? "Online lobby" : "Play solo",
    body(
      invite +
        (r ? '<div class="seats">' + roster + "</div>" : "") +
        pick +
        details,
    ) +
      foot(
        host
          ? (r ? b("pair", "Pair directly") : "") +
              btn("start", s.saved ? "Continue game" : "Start game")
          : "Waiting for the host…",
      ),
    r ? "online" : "play",
    "wide",
  );
}
function wardrobe({ who }) {
  const cycle = (k, label, val) =>
    line(
      label,
      '<div class="flex">' +
        ib("prev-" + k, "left", "Previous " + label) +
        "<span>" +
        val +
        "</span>" +
        ib("next-" + k, "right", "Next " + label) +
        "</div>",
    );
  return panel(
    "Wardrobe",
    body(
      nameInput(who) +
        '<h4>Shirt color</h4><div class="swatches">' +
        shirts
          .map((c, i) =>
            b(
              "shirt-" + i,
              "",
              "",
              who.shirt === i ? "chosen" : "",
              'aria-label="Color ' +
                (i + 1) +
                '" style="background:#' +
                c +
                '"',
            ),
          )
          .join("") +
        "</div>" +
        cycle("hat", "Hat", hats[who.hat]) +
        cycle("skin", "Skin", who.skin + 1) +
        cycle("hair", "Hair", who.hair + 1) +
        line("Mustache", b("stache", who.stache ? "On" : "Off")),
    ) + foot(btn("close", "Looking good", "shirt")),
    "shirt",
    "wardrobe",
  );
}
const chapters = [
  [
    "Basics",
    [
      [
        "Take the block",
        "Win the Golden Flamingo by earning the most points across inspections. Banked points are safe. Press R for your report and M for the town map.",
      ],
      [
        "First minute",
        "Press E to repair your red mower, then E again to ride. Drive across 12 patches for a bonus. Park with E. Clear junk with E and fire up the grill behind your house.",
      ],
      [
        "Change the neighborhood",
        "Open the shop with B. Find the yellow delivery tag on your driveway. Lift a kit with F, walk to clear space and face the build site. E on a green preview starts work.",
      ],
      [
        "Family play",
        "Pick Play online and host a room. Share its link before starting. AI fills every open lot. Family Matters pairs seats 1 + 3 against 2 + 4. Keep the host tab open.",
      ],
    ],
  ],
  [
    "Controls",
    [
      [
        "Move",
        "WASD or arrows. Shift runs, V sneaks and Space jumps. Drag to rotate and tilt, scroll to zoom. J / L turn and K resets the camera.",
      ],
      [
        "Interact",
        "E uses the highlighted target. Tab cycles targets. F lifts, loads cargo or helps a carrier. G sets down, Q throws. C shoves or lunges. X calls for help.",
      ],
      [
        "Shortcuts",
        "B shop · P pranks · T trade · N jobs · M map · R report · H guide · Esc menu. Tap the same key again to close.",
      ],
      [
        "Touch",
        "Drag the stick to move. Drag the scene to turn. Tap the context actions or use More for extra controls.",
      ],
      [
        "Controller",
        "Left stick moves. Right stick turns. A uses, B drops, X lifts, Y jumps. Triggers run and sneak. Bumpers shove and throw. Start opens the menu.",
      ],
    ],
  ],
  [
    "Earn & build",
    [
      [
        "Jobs",
        "The green job card shows your current contract. Switching jobs resets its progress. Walk to Construction for a shift or Quick Stop for a delivery. Fish at the pond.",
      ],
      [
        "Upgrade",
        "Hardware gives a 25% discount nearby. Water dry lawns. A fitted drill doubles building speed. A workbench fixes your equipment, restores paint, power and flood damage.",
      ],
      [
        "Make money",
        "Grow vegetables, run a lemonade stand or sell a carried item at Salvage. Pay nearby players or offer what you’re holding through Trade.",
      ],
      [
        "Teamwork",
        "Target someone carrying a heavy object with F to help move it faster or accelerate their build. Use the pickup with F for heavy cargo.",
      ],
    ],
  ],
  [
    "Mischief",
    [
      [
        "Go quietly",
        "Walk onto another property and open Pranks. An arrow points you to any required target. Approach and retry. V reduces your noise and visibility. Watch the direction of faces, break sight behind houses, and use darkness. An unsupervised TV can distract witnesses.",
      ],
      [
        "Fight back",
        "Catch a rival with C, lift them with F, then toss with Q or drop beside a built shed to trap them. E helps a downed friend or lets you struggle out. Nobody gets eliminated.",
      ],
      [
        "Stay out of trouble",
        "Witnesses, guards, alarms and cameras can report you. Lose patrol in a trash can or sneak away. Arrest costs $65 and six seconds. Power cuts disable electronic security.",
      ],
      [
        "Evidence",
        "The report shows the last five security incidents. Carry another rival’s stolen item for a frame job. Check your mailbox to undo a delivery redirect.",
      ],
    ],
  ],
];
const instructions = (i) =>
  opts(
    chapters.map((c) => c[0]),
    "chapter-",
    i,
  ) +
  chapters[i][1].map(([t, x]) => "<h3>" + t + "</h3><p>" + x + "</p>").join("");

const card = (a, t, d, r, cls = "") =>
  b(
    a,
    "<span><strong>" +
      t +
      "</strong><small>" +
      d +
      "</small></span><b>" +
      r +
      "</b>",
    "",
    "card " + cls,
  );
const jobTotal = [12, 3, 1, 1, 1, 1, 1, 4, 1];
function ranking(g, me) {
  const totals = g.players.map(
    (p) => p.score + (g.mode === 5 ? g.players[(p.i + 2) % 4].score : 0),
  );
  return (
    '<div class="leaderboard">' +
    [...g.players]
      .sort((a, b) => totals[b.i] - totals[a.i] || b.rate.value - a.rate.value)
      .map((p) =>
        line(
          playerName(p) +
            (p.i === me ? " · You" : "") +
            "<small>" +
            (p.bot ? traits[p.trait] : "Player") +
            " · " +
            p.rate.value +
            " / 600" +
            (g.mode === 5 ? " · Team " + (p.i % 2 ? "B" : "A") : "") +
            "</small>",
          score(g, totals[p.i]),
        ),
      )
      .join("") +
    "</div>"
  );
}
function report(g, p) {
  const l = g.yards[p.i],
    last = g.history.at(-1)?.results[p.i];
  return (
    "<h3>" +
    modes[g.mode][0] +
    "</h3><p>" +
    modes[g.mode][2] +
    "</p>" +
    ranking(g, p.i) +
    "<h3>Your property · " +
    p.rate.value +
    " / 600</h3>" +
    ratings
      .map((t, i) =>
        line(
          t,
          '<meter value="' +
            p.rate.parts[i] +
            '" max="100"></meter> ' +
            p.rate.parts[i],
        ),
      )
      .join("") +
    (last
      ? line(
          "Last inspection",
          last.score +
            " pts" +
            (last.penalty ? " · penalty " + last.penalty : ""),
        )
      : "") +
    line("Net worth", money(p.rate.worth)) +
    line("Grass cut", p.rate.grass + " / 35") +
    line(
      "Security log",
      l.tape.length ? l.tape.length + " reports" : "All clear",
    ) +
    l.tape.map((t) => "<p>" + esc(t) + "</p>").join("")
  );
}
function results(s, g, p) {
  const host = !s.room || s.room.host;
  const title = g.winners.map((i) => esc(g.players[i].name)).join(" & ");
  return panel(
    "Golden Flamingo",
    body(
      '<div class="award">' +
        icon("trophy") +
        "<h3>" +
        title +
        "</h3><p>Neighbor" +
        (g.winners.length > 1 ? "s" : "") +
        " of the Year</p></div>" +
        ranking(g, p.i) +
        line("Your projects", p.projects) +
        line("Lawn patches", p.mowed) +
        line("Prank points", p.prank) +
        line("Money earned", money(p.earned)),
    ) +
      foot(
        b("quit", "Home", "home") +
          (host
            ? b("lobby", "Change mode") + btn("again", "Rematch", "back")
            : "Waiting for host…"),
      ),
    "star",
    "won",
    null,
  );
}
export function dialog(s) {
  const { screen: a, g, room: r, me, who, prefs, tab } = s,
    p = g?.players[me],
    host = !r || r.host;
  switch (a) {
    case "outfit":
      return wardrobe(s);
    case "lobby":
      return lobby(s);
    case "resume":
      return panel(
        "Continue",
        body(
          "<p>Saved on this device. Host a room to bring friends back into the same neighborhood.</p>" +
            s.saves
              .map(
                (x, i) =>
                  "<h3>" +
                  modes[x.mode][0] +
                  " · Day " +
                  (x.day + 1) +
                  "</h3><p>" +
                  fmtTime(x.time) +
                  " played · " +
                  money(x.players[0].cash) +
                  '</p><div class="flex">' +
                  b("load-" + i, "Play solo", "play", "gold") +
                  b("hostsave-" + i, "Host online", "online", "green") +
                  "</div>",
              )
              .join(""),
        ),
        "back",
      );
    case "replace":
      return panel(
        "Start a new game?",
        body(
          "<p>The existing " +
            esc(s.overwrite) +
            " save will be replaced on this device. Your other neighborhoods will stay saved.</p>",
        ) + foot(b("close", "Cancel") + btn("confirm", "New game")),
        "save",
      );
    case "online":
      return panel(
        "Play online",
        body(
          nameInput(who) +
            '<div class="v">' +
            btn("host", "Host a room", "online") +
            '<label>Room code<div class="flex"><input id="code" autocomplete="off" autocapitalize="characters" maxlength="7" placeholder="7 letters" value="' +
            esc(s.code) +
            '">' +
            b("join", "Join", "right", "green") +
            "</div></label><p>Share a room link with up to three friends. The host keeps the game open and saves the neighborhood.</p>" +
            b("pair", "Direct pairing") +
            "</div>",
        ),
        "online",
      );
    case "waiting":
      return panel(
        "Connecting",
        body("<p>" + esc(s.status) + "</p><progress></progress>"),
        "online",
      );
    case "error":
      return panel(
        "Connection interrupted",
        body("<p>" + esc(s.status) + "</p>") +
          foot(btn("retry", "Try again", "back")),
        "online",
      );
    case "pair":
      return panel(
        "Direct pairing",
        body(
          "<p>Connect without a room code. Each guest needs a separate invitation. Exchange the text privately.</p>" +
            (s.invite
              ? "<label>" +
                (r.host
                  ? "Send this invitation"
                  : "Send this answer to the host") +
                '<textarea readonly id="output">' +
                esc(s.invite) +
                "</textarea></label>" +
                b("copy", "Copy", "copy")
              : "") +
            (!s.invite || r.host
              ? "<label>" +
                (s.invite
                  ? "Paste the guest’s answer"
                  : "Paste an invitation to join") +
                '<textarea id="input"></textarea></label>'
              : ""),
        ) +
          foot(
            s.invite
              ? r.host
                ? btn("answer", "Connect guest")
                : "Waiting for host…"
              : !r?.code
                ? b("direct", "Create invite", "online") +
                  btn("directjoin", "Join")
                : btn("direct", "Create invite"),
          ),
        "online",
      );
    case "guide":
      return panel(
        "How to play",
        body(instructions(s.chapter)),
        "book",
        "wide",
      );
    case "settings":
      return panel(
        "Settings",
        body(
          Object.entries({
            sound: "Sound effects",
            music: "Music",
            high: "Detailed shadows",
            touch: "Touch controls",
            tips: "Starter tips",
          })
            .map(([k, t]) =>
              line(
                t,
                b(
                  "toggle-" + k,
                  prefs[k] ? "On" : "Off",
                  "",
                  prefs[k] ? "green" : "",
                ),
              ),
            )
            .join("") +
            line(
              "Screen",
              b("full", document.fullscreenElement ? "Window" : "Fullscreen"),
            ) +
            "<p>Turn off detailed shadows on slower devices.</p>",
        ),
        "settings",
      );
    case "pause":
      return panel(
        r ? "Game menu" : "Paused",
        body(
          '<div class="v">' +
            btn("close", "Resume") +
            '<div class="flex">' +
            b("guide", "How to play", "book") +
            b("settings", "Settings", "settings") +
            "</div>" +
            b("do-reset", "Return to your lot", "home") +
            (host
              ? b("save", "Save now", "save") +
                (g.mode !== 7 ? b("end", "Final judging", "trophy") : "")
              : "") +
            b("exit", host ? "Save & leave" : "Leave room") +
            "</div><p>" +
            (r
              ? "Online play continues while menus are open. " +
                (r.code ? "Room " + esc(r.code) : "")
              : "Autosaves on this device.") +
            "</p>",
        ),
        "pause",
      );
    case "exit":
      return panel(
        "Leave the block?",
        body(
          "<p>" +
            (r && host ? "This closes the room for everyone. " : "") +
            (host
              ? "Your progress will be saved on this device."
              : "An AI neighbor will take over your lot.") +
            "</p>",
        ) + foot(b("close", "Stay") + btn("quit", "Leave", "home")),
        "home",
      );
    case "end":
      return panel(
        "Judge the block now?",
        body(
          "<p>Finish this game for everyone and clear its current save.</p>",
        ) + foot(b("close", "Cancel") + btn("finish", "Finish", "trophy")),
        "trophy",
      );
    case "won":
      return results(s, g, p);
    case "report":
      return panel("Standings", body(report(g, p)), "trophy");
    case "shop":
      return panel(
        "Hardware & home",
        body(
          opts(
            shops.map((t) => t[0]),
            "cat-",
            tab,
          ) +
            "<p>Delivered to your driveway. " +
            (tab === 0
              ? "Lift the kit with F. E builds on a green preview."
              : "F to lift. G to place. E to use.") +
            '</p><div class="grid">' +
            shops[tab][1]
              .split(" ")
              .map((k) => {
                const [name, , , , cat, pts, verb] = catalog[k],
                  price = costs(g, k, p);
                return card(
                  "do-order:" + k,
                  name,
                  (cat >= 0 ? ratings[cat] + " +" + pts : "") +
                    (verb ? " · " + verb : ""),
                  money(price),
                  p.cash < price ? "poor" : "",
                );
              })
              .join("") +
            "</div>",
        ) + foot("Your budget · " + money(p.cash)),
        "shop",
        "wide",
      );
    case "jobs":
      return panel(
        "Job board",
        body(
          "<p>Complete a job for bonus cash and reputation. Switching jobs resets progress.</p>" +
            jobs
              .map(([n, d, c], j) =>
                card(
                  "do-job:" + j,
                  n + (p.job === j ? " · " + p.done + "/" + jobTotal[j] : ""),
                  d,
                  money(c),
                  p.job === j ? "selected" : "",
                ),
              )
              .join(""),
        ),
        "job",
      );
    case "pranks": {
      let h = parcel(p),
        allowed = h && !teams(g, h.i, me);
      return panel(
        "Prank book",
        body(
          "<p>" +
            (allowed
              ? "Target · " +
                esc(g.players[h.i].name) +
                ". Check for witnesses."
              : "Sneak onto a rival’s property first. Watch for cameras and witnesses.") +
            '</p><div class="grid">' +
            pranks
              .map(([n, c, d], i) =>
                card(
                  "do-prank:" + i,
                  n,
                  d,
                  g.mode === 6 || !c ? "Free" : money(c),
                  allowed ? "" : "poor",
                ),
              )
              .join("") +
            "</div>",
        ),
        "prank",
        "wide",
      );
    }
    case "trade":
      return panel(
        "Trade",
        body(
          (p.offer
            ? "<h3>" +
              esc(g.players[p.offer.from].name) +
              " offers " +
              esc(catalog[item(g, p.offer.id)?.k]?.[0] || "an item") +
              " for " +
              money(p.offer.price) +
              '</h3><div class="flex">' +
              b("do-yes", "Accept", "", "green") +
              b("do-no", "Decline") +
              "</div>"
            : "") +
            '<p>Stand near a neighbor to pay them or offer what you’re holding.</p><label>Price in dollars<input id="price" type="number" min="0" max="500" value="50"></label>' +
            g.players
              .filter((q) => q !== p)
              .map((q) =>
                line(
                  playerName(q) +
                    "<small>" +
                    Math.round(dist(p, q)) +
                    " m away</small>",
                  '<div class="flex">' +
                    b("pay-" + q.i, "Pay") +
                    b("offer-" + q.i, "Offer") +
                    "</div>",
                ),
              )
              .join(""),
        ),
        "trade",
      );
    case "map":
      return panel(
        "Block map",
        body(
          '<canvas id="bigmap" width="940" height="760"></canvas><p>Choose a destination for a waypoint. The arrow is you. Gold marks a delivery and red marks patrol.</p><div class="tabs">' +
            [...landmarks.map((v) => v[0]), "Home", "Delivery", "Clear"]
              .map((t, i) => b("pin-" + i, t))
              .join("") +
            "</div>",
        ),
        "map",
        "wide",
      );
    case "extra":
      return panel(
        "More actions",
        body(
          '<div class="grid">' +
            [
              "jump",
              "next",
              "call",
              "drop",
              "throw",
              "hit",
              "sneak",
              "run",
              "zoom",
              "turn",
            ]
              .map((k, i) =>
                b(
                  "extra-" + k,
                  [
                    "Jump",
                    "Next target",
                    "Call for help",
                    "Drop",
                    "Throw",
                    "Shove",
                    "Toggle sneak",
                    "Toggle run",
                    "Zoom",
                    "Reset camera",
                  ][i],
                ),
              )
              .join("") +
            "</div>",
        ),
        "settings",
      );
    default:
      return "";
  }
}
export function hud(touch) {
  return (
    '<div id="hud" class="' +
    (touch ? "touch" : "") +
    '"><div class="stats">' +
    b("report", '<span id="balance"></span>', "trophy", "dark") +
    b("jobs", '<span id="contract"></span>', "job", "dark") +
    '</div><div class="time dark" id="time"></div><div class="radar">' +
    b(
      "map",
      '<canvas id="mini" width="348" height="280"></canvas>',
      "",
      "dark",
      'aria-label="Map"',
    ) +
    ib("pause", "pause", "Pause", "dark") +
    '</div><div class="actions">' +
    [
      ["shop", "shop", "Shop", "B"],
      ["pranks", "prank", "Pranks", "P"],
      ["trade", "trade", "Trade", "T"],
      ["map", "map", "Map", "M"],
      ["report", "trophy", "Scores", "R"],
    ]
      .map(([a, k, t, v]) => b(a, t + "<kbd>" + v + "</kbd>", k, "dark"))
      .join("") +
    '</div><div id="prompt" class="dark"></div><div id="status"></div>' +
    (touch
      ? '<div id="pad"><div></div></div><div class="thumb">' +
        b("do-lift", "Lift", "", "dark") +
        b("do-hit", "Shove", "", "dark") +
        b("extra", "More", "", "dark") +
        b("do-use", "Use", "", "gold") +
        "</div>"
      : "") +
    "</div>"
  );
}
const $ = (id) => document.getElementById(id);
function print(id, t) {
  const o = $(id);
  if (o && o._text !== t) {
    o.innerHTML = t;
    o._text = t;
  }
}
export function refresh(s) {
  let { g, me, prefs } = s,
    p = g.players[me];
  if (!p || !$("hud")) return;
  let h = Math.floor(g.hour),
    minute = String(Math.floor(g.hour * 60) % 60).padStart(2, "0"),
    hour = (h % 12 || 12) + ":" + minute + (h < 12 ? " AM" : " PM");
  let t = fmtTime(Math.max(0, Math.ceil(inspectionTime(g) - g.time)));
  print(
    "balance",
    money(p.cash) +
      " <em>· " +
      (g.mode === 3
        ? money(p.score)
        : g.mode === 4
          ? p.prank + " pts"
          : g.mode === 6
            ? p.rate.value + " / 600"
            : p.bank + " pts") +
      "</em><small>" +
      esc(p.name) +
      " · " +
      (p.level
        ? p.level === 1
          ? "Cellar"
          : "Attic"
        : streets[parcel(p)?.i] || "Clover Court") +
      "</small>",
  );
  print(
    "contract",
    jobs[p.job][0] +
      " · " +
      p.done +
      "/" +
      jobTotal[p.job] +
      "<small>Contract +" +
      money(jobs[p.job][2]) +
      "</small>",
  );
  print(
    "time",
    "<strong>" +
      icon(night(g) ? "moon" : "sun") +
      hour +
      "</strong><small>" +
      (g.mode === 6
        ? "Sandbox"
        : g.mode === 7
          ? "Day " + (g.day + 1) + " · " + t
          : "Inspection " + (g.round + 1) + " · " + t) +
      "</small>",
  );
  const context = describe(g, p);
  let tip = prefs.tips && g.time < 32 && p.mowed < 12 && p.job === 0;
  let text = esc(context?.[1] || "");
  if (prefs.touch)
    text = text
      .replaceAll("F  Lift", "Lift")
      .replaceAll("Tab  Next", "More › Next")
      .replaceAll(/\b(E|Q|G|B|T|C|F|Tab)\s+/g, (a, k) =>
        k === "E" ? "Use to " : k === "F" ? "Lift to " : "",
      );
  else text = text.replaceAll(/\b(E|Q|G|B|T|C|F|Tab)\s+/g, "<kbd>$1</kbd> ");
  print(
    "prompt",
    (context
      ? "<strong>" + esc(context[0]) + "</strong>" + text
      : tip && !prefs.touch
        ? "<strong>Explore your property</strong>WASD to move · E to use · F to lift"
        : "") +
      (p.action ? '<progress value="' + p.work + '" max="1"></progress>' : ""),
  );
  let prompt = $("prompt");
  prompt.hidden = !prompt.textContent;
  const notice = p.offer
    ? "Trade offer · open Trade"
    : p.heat
      ? "Wanted · " + Math.ceil(p.heat) + "%"
      : p.sneak
        ? "Sneaking"
        : p.wet
          ? "Soaked!"
          : g.event >= 0
            ? events[g.event][0] + " · " + fmtTime(Math.ceil(g.until - g.time))
            : g.minutes && duration(g) - g.time < 30
              ? "Final seconds!"
              : tip
                ? p.ride >= 0
                  ? prefs.touch
                    ? "Move with the stick"
                    : "WASD to drive"
                  : prefs.touch
                    ? "Tap Use to repair or ride"
                    : "WASD to move · drag to rotate"
                : "";
  print("status", notice ? '<span class="dark">' + notice + "</span>" : "");
  drawMap($("mini"), s, false);
}
export function waypoint(s) {
  const { g, pin, me } = s;
  if (pin === 7) return item(g, g.players[me].delivery);
  if (pin === 6) return lots[me];
  if (pin >= 0 && pin < 6)
    return { x: landmarks[pin][1], z: landmarks[pin][2] };
}
export function drawMap(c, s, big = true) {
  if (!c) return;
  const { g, me } = s,
    p = g.players[me],
    ctx = c.getContext("2d");
  const point = (x, z) => [x + 54, z + 44];
  ctx.setTransform(c.width / 108, 0, 0, c.height / 88, 0, 0);
  ctx.fillStyle = "#5f9555";
  ctx.fillRect(0, 0, 108, 88);
  ctx.fillStyle = "#6c797d";
  ctx.fillRect(49, 0, 10, 88);
  ctx.fillRect(0, 40, 108, 8);
  for (const h of lots) {
    const [x, z] = point(h.x, h.z);
    ctx.fillStyle = "#98c86b";
    ctx.fillRect(x - 14, z - 14, 28, 28);
    ctx.fillStyle = colors[h.i];
    ctx.strokeStyle = "#123746";
    ctx.lineWidth = 0.63;
    ctx.fillRect(x - 10, z - 5, 20, 8);
    ctx.strokeRect(x - 10, z - 5, 20, 8);
    if (big) {
      ctx.textAlign = "center";
      ctx.font = "bold 2.7px Nunito";
      ctx.fillStyle = "#102c36";
      ctx.fillText(g.players[h.i].name, x, z, 19);
    }
  }
  for (let [t, x, z] of landmarks) {
    ctx.fillStyle = "#ffdf92";
    ctx.fillRect(x + 51, z + 41, 6, 6);
    if (big) {
      ctx.lineWidth = 1;
      ctx.strokeStyle = "#193c39";
      ctx.textAlign = "center";
      ctx.font = "3px Lilita";
      ctx.fillStyle = "#fffceb";
      ctx.strokeText(t, x + 54, z + 45);
      ctx.fillText(t, x + 54, z + 45);
    }
  }
  function dot(o, c, r) {
    if (!o) return;
    ctx.beginPath();
    ctx.arc(...point(o.x, o.z), r, 0, 7);
    ctx.fillStyle = c;
    ctx.fill();
    ctx.strokeStyle = "#142e37";
    ctx.lineWidth = 0.68;
    ctx.stroke();
  }
  for (let q of g.players)
    if (q !== p && !q.hidden && !q.sneak && !q.level) dot(q, colors[q.i], 1.99);
  dot(g.people[4], "#ff5246", 1.88);
  dot(item(g, p.delivery), "#ffd945", 2);
  dot(p.mark || waypoint(s), "white", 2.65);
  ctx.save();
  ctx.translate(...point(p.x, p.z));
  ctx.rotate(-s.view.yaw);
  ctx.beginPath();
  ctx.moveTo(0, -4);
  ctx.lineTo(3, 2.94);
  ctx.lineTo(0, 1.9);
  ctx.lineTo(-3, 2.94);
  ctx.closePath();
  ctx.fillStyle = "#fff";
  ctx.strokeStyle = "#0a3040";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fill();
  ctx.restore();
}
export { preset };
