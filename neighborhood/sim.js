import {
  catalog,
  shops,
  modes,
  money,
  profile,
  folks,
  clamp,
  dist,
  local,
  point,
  parcel,
  lots,
  mail,
  indoor,
  night,
  light,
  teams,
  events,
  count,
  jobs,
  pranks,
  costs,
  random,
  rides,
  security,
  projects,
  landmarks,
  road,
} from "./data.js";
import {
  spawn,
  furnish,
  tile,
  atTile,
  item,
  rebuild,
  visible,
  blocked,
  slide,
  ahead,
  plan,
  clearSpace,
  stations,
  steer,
  moveToward,
} from "./world.js";
export const DT = 1 / 30;
export const duration = (g) => g.minutes * 60;
export const inspectionTime = (g) =>
  g.minutes ? ((g.round + 1) * duration(g)) / count(g) : (g.round + 1) * 360;
export const normalize = (o) => ({
  x: clamp(Number(o.x) || 0, -1, 1),
  z: clamp(Number(o.z) || 0, -1, 1),
  run: !!o.run,
  sneak: !!o.sneak,
  cmd: typeof o.cmd === "string" ? o.cmd.slice(0, 44) : "",
});
export function create(opts = {}, crew = []) {
  const mode = clamp(opts.mode | 0, 0, 7);
  const g = {
    mode,
    minutes: mode >= 6 ? 0 : clamp(opts.minutes || modes[mode][1], 1, 90),
    time: 0,
    seed: opts.seed || Math.floor(Math.random() * 2147483647),
    serial: 1,
    version: 2,
    hour: 8,
    day: 0,
    round: 0,
    ended: false,
    nextEvent: 45,
    event: -1,
    until: 0,
    log: [],
    seq: 0,
    items: [],
    yards: [],
    players: [],
    people: [],
    history: [],
    winners: [],
    style: opts.style || 0,
  };
  const cast = folks.map((_, i) => i);
  for (let i = 5; i > 0; i--) {
    let j = Math.floor(random(g) * (i + 1));
    [cast[i], cast[j]] = [cast[j], cast[i]];
  }
  for (const h of lots) {
    const i = h.i,
      b = cast[i],
      name = folks[b];
    g.yards.push({
      grass: Array(35).fill(1),
      paint: i,
      dirt: 0,
      flood: 0,
      power: 0,
      water: 0,
      dry: 0,
      party: 0,
      lock: 0,
      remote: 0,
      redirect: -1,
      trap: 0,
      watch: 0,
      tape: [],
      alert: 0,
      grudge: -1,
    });
    const who =
      crew[i]?.name === "Neighbor"
        ? { ...crew[i], name: "Neighbor " + (i + 1) }
        : crew[i] || {
            name,
            hat: [0, 4, 2, 0, 1, 3][b],
            shirt: i,
            skin: b % 4,
            hair: b % 5,
            stache: b !== 2,
          };
    g.players.push({
      ...profile(who),
      ...point(h, -3, 7),
      i,
      bot: !crew[i],
      trait: b,
      level: 0,
      house: i,
      y: 0,
      a: Math.atan2(h.s, 0),
      vx: 0,
      vz: 0,
      vy: 0,
      cash: 500,
      bank: 0,
      rep: 50,
      score: 0,
      mowed: 0,
      prank: 0,
      lastLot: -1,
      prankCD: 0,
      fines: 0,
      earned: 0,
      projects: 0,
      ko: 0,
      safe: 0,
      cool: 0,
      wet: 0,
      heat: 0,
      noise: 0,
      jail: 0,
      hidden: 0,
      sleep: 0,
      trap: 0,
      alarm: 0,
      carry: -1,
      ride: -1,
      tow: -1,
      held: -1,
      by: -1,
      help: -1,
      drill: false,
      walking: false,
      sneak: false,
      job: 0,
      done: 0,
      moneyCD: 0,
      select: -1,
      combo: 0,
      brawls: 0,
      offer: null,
      delivery: 0,
      call: 0,
      action: "",
      work: 0,
      ai: { until: 0, aim: 0, state: "lawn", idle: 0, turn: 0 },
    });
    g.people.push({
      i,
      ...point(h, -8, 15),
      a: 0,
      kind: i,
      goal: mail(h),
      state: "Strolling",
      watch: 0,
      target: -1,
      wait: 0,
    });
  }
  g.people.push({
    i: 4,
    x: 0,
    z: 2,
    a: 0,
    kind: 4,
    goal: road(34, 2),
    state: "Patrol",
    watch: 0,
    target: -1,
    wait: 0,
  });
  furnish(g);
  rebuild(g);
  scores(g);
  return g;
}
export const own = (g, i, k) =>
  g.items.find(
    (o) =>
      o.owner === i &&
      o.k === k &&
      o.life > 0 &&
      o.user < 0 &&
      parcel(o)?.i === i,
  );
export const say = (g, p, text, sound = "pop") => {
  g.log.push({ n: ++g.seq, to: p?.i ?? -1, text, sound, t: g.time });
  if (g.log.length > 9) g.log.shift();
};
const bits = ["trash", "leaves", "scrap", "chicken"];
const del = (g, o) => {
  const i = g.items.indexOf(o);
  if (i >= 0) g.items.splice(i, 1);
};
const account = (p, v) => {
  p.cash = Math.max(0, p.cash + v);
  if (v > 0) p.earned += v;
};
export function progress(g, p, j, n = 1) {
  if (j !== p.job) return;
  p.done += n;
  if (p.done >= [12, 3, 1, 1, 1, 1, 1, 4, 1][j]) {
    const v = jobs[j][2];
    account(p, v);
    p.rep = clamp(p.rep + 5, 0, 100);
    say(g, p, jobs[j][0] + " done! +" + money(v), "cash");
    p.job = (p.job + 1) % jobs.length;
    p.done = 0;
  }
}
export function evaluate(g, i) {
  const p = g.players[i],
    l = g.yards[i],
    land = lots[i];
  const grass = l.grass.filter((v) => v === 0).length;
  const row = [
    Math.round(grass * 1.8) - l.dry,
    10,
    85 - l.dirt - l.flood,
    0,
    p.rep,
    0,
  ];
  const seen = {},
    types = new Set();
  let worth = p.cash;
  for (const o of g.items) {
    if (o.owner === i) worth += Math.round((catalog[o.k][1] * o.life) / 100);
    if (o.user >= 0 || parcel(o) !== land) continue;
    if (bits.includes(o.k)) {
      row[2] -= 9;
      continue;
    }
    if (!o.life) {
      row[2] -= 5;
      continue;
    }
    if (o.owner !== i && o.last !== i) continue;
    const cat = catalog[o.k][4],
      pts = catalog[o.k][5];
    if (cat < 0) continue;
    types.add(o.k);
    const num = (seen[o.k] = (seen[o.k] || 0) + 1);
    if (num <= 3)
      row[cat] += Math.round(
        (pts * (o.empty || (o.k === "lights" && !light(g, i)) ? 0.12 : 1)) /
          num,
      );
  }
  row[5] += Math.min(42, Math.max(0, types.size - 11) * 3);
  if (l.party > 0) row[3] += 20;
  if (l.paint === 7) row[0] -= 20;
  if (l.power > 0) row[1] -= 12;
  const parts = row.map((x) => Math.round(clamp(x, 0, 100)));
  return { parts, value: parts.reduce((a, b) => a + b), worth, grass };
}
export function scores(g) {
  for (const p of g.players) {
    p.rate = evaluate(g, p.i);
    p.score = g.mode === 3 ? p.rate.worth : g.mode === 4 ? p.prank : p.bank;
  }
}
export function judge(g, bonus = false) {
  scores(g);
  const multiplier = bonus ? 0.5 : g.mode === 1 && g.round === 1 ? 2 : 1;
  const results = [];
  for (const p of g.players) {
    const penalty =
      g.mode === 2 ? Math.max(0, 230 + g.round * 28 - p.rate.value) : 0;
    if (penalty) account(p, -Math.min(120, penalty));
    const score = Math.round((p.rate.value - penalty) * multiplier);
    results.push({ score, parts: [...p.rate.parts], penalty });
    p.bank += score;
    account(p, Math.max(35, Math.round(p.rate.value * 0.35)));
  }
  if (!bonus) g.round++;
  g.history.push({ bonus, results, t: g.time });
  if (g.history.length > 10) g.history.shift();
  scores(g);
  for (const p of g.players)
    if (!p.bot) {
      const r = results[p.i];
      say(
        g,
        p,
        (bonus ? "Bonus inspection" : "Inspection " + g.round) +
          " · " +
          (g.mode === 3
            ? money(p.rate.worth) + " net worth"
            : g.mode === 4
              ? p.prank + " prank points"
              : (r.score >= 0 ? "+" : "") +
                r.score +
                " pts" +
                (r.penalty ? " · HOA penalty" : "")),
        "judge",
      );
    }
}
export function finish(g) {
  if (g.ended) return;
  if (g.round < count(g) && g.minutes && ![3, 4].includes(g.mode)) judge(g);
  scores(g);
  g.ended = true;
  const values = g.players.map(
    (p, i) => p.score + (g.mode === 5 ? g.players[(i + 2) % 4].score : 0),
  );
  g.winners = g.players
    .filter((p) => values[p.i] === Math.max(...values))
    .map((p) => p.i);
}
export function nextEvent(g, id = Math.floor(random(g) * events.length)) {
  g.event = id;
  g.until = g.time + Math.min(55, Math.max(18, g.minutes * 2));
  g.nextEvent = g.until + 43 + random(g) * 32;
  say(g, null, events[id].join(" · "), "judge");
  if (id === 7)
    spawn(g, "dog", { x: 0, z: -6 }, -1, { active: g.until - g.time });
  if (id === 9)
    spawn(g, "tub", { x: 0, z: -34 }, -1, { expires: g.time + 130 });
  for (const h of lots) {
    const l = g.yards[h.i];
    if (id === 0 || id === 8)
      spawn(g, id ? "leaves" : "trash", point(h, random(g) * 8 - 10, 11), h.i, {
        expires: g.time + 160,
      });
    if (id === 1) {
      l.flood = Math.min(80, l.flood + (own(g, h.i, "wall") ? 0 : 18));
      l.dry = 0;
    }
    if (id === 6) l.dry = 24;
    if (id === 7) l.dirt = Math.min(32, l.dirt + 3);
  }
}
function shout(g, p, n) {
  p.noise = Math.max(p.noise, n);
  for (const q of g.people)
    if (
      dist(q, p) < n * (g.event === 1 ? 0.52 : 1) &&
      !p.level &&
      q.state !== "Asleep" &&
      q.target < 0
    ) {
      q.state = "Heard something";
      q.goal = road(p.x, p.z);
      q.wait = 0;
      q.way = null;
      q.watch = 5;
    }
  for (const q of g.players)
    if (q.sleep && dist(q, p) < n) {
      q.sleep = 0;
      say(g, q, "A noise woke you up!", "alert");
    }
}
export function sees(g, n, p) {
  if (n.state === "Asleep" || p.level || p.hidden) return false;
  let d = dist(n, p),
    range =
      (n.kind === 4 ? 13 : 10) * (night(g) ? 0.74 : 1) * (p.sneak ? 0.67 : 1);
  return (
    d < range &&
    (d < 1.9 ||
      Math.sin(n.a) * (p.x - n.x) + Math.cos(n.a) * (p.z - n.z) > d * 0.47) &&
    visible(g, n, p)
  );
}
export function crime(g, p, i, what, volume = 5, frame = -1) {
  if (i < 0 || teams(g, i, p.i) || g.mode === 6) return false;
  const y = g.yards[i],
    q = g.players[i],
    inside = parcel(p)?.i === i;
  const camera = inside && light(g, i) && own(g, i, "camera"),
    alarm = inside && light(g, i) && own(g, i, "alarm");
  let witness = g.people.find((n) => sees(g, n, p));
  const owner =
    q.level === p.level &&
    !q.sleep &&
    !q.ko &&
    !q.jail &&
    dist(q, p) < (p.sneak ? 4 : 10) &&
    visible(g, q, p);
  const seen = witness || owner || camera || alarm || y.alert > 0;
  const accused = !seen && frame >= 0 ? g.players[frame] : p;
  y.grudge = accused.i;
  y.watch = 45;
  if (seen || frame >= 0) {
    const source = camera
      ? "Camera"
      : alarm
        ? "Alarm"
        : owner
          ? "Owner"
          : witness
            ? "Witness"
            : y.alert > 0
              ? "Guard"
              : "Evidence";
    y.tape.unshift(source + " · " + accused.name + " · " + what);
    y.tape.length = Math.min(y.tape.length, 5);
    accused.heat = clamp(accused.heat + 48, 0, 100);
    accused.rep = clamp(accused.rep - 7, 0, 100);
    say(g, q, source + " caught " + accused.name + " · " + what, "alert");
    say(g, accused, source + " reported you. Lose patrol!", "alert");
    const cop = g.people[4];
    cop.target = accused.i;
    cop.way = null;
    cop.goal = road(accused.x, accused.z);
    cop.watch = 6;
  } else if (!p.prankCD || p.lastLot !== i) {
    p.prank += p.lastLot === i ? 10 : 25;
    p.lastLot = i;
    p.prankCD = 22;
    say(g, p, "Undetected · " + what, "sneak");
  }
  shout(g, p, volume);
  return !!seen;
}
export function prank(g, p, index) {
  const h = parcel(p),
    op = pranks[index];
  if (p.level || p.ride >= 0) return say(g, p, "Park and step outside first");
  if (!op || !h || teams(g, p.i, h.i))
    return say(g, p, "Stand on a rival’s property");
  const [name, price, , kind] = op;
  if (p.cool > 0) return say(g, p, "Catch your breath");
  if (p.cash < price && g.mode !== 6) return say(g, p, "Need " + money(price));
  const i = h.i,
    y = g.yards[i],
    held = item(g, p.carry),
    q = g.players[i];
  let frame = -1;
  if (kind === "frame") {
    if (!held || held.owner < 0 || held.owner === i || held.owner === p.i)
      return say(g, p, "Carry a third neighbor’s tool");
    frame = held.owner;
    release(g, p);
  }
  if (["flag", "drain", "deck", "wheel"].includes(kind)) {
    const o = sabotageTarget(g, p, index);
    if (!o) return say(g, p, "No suitable target here");
    if (kind === "flag") o.tint = p.i;
    if (kind === "wheel") {
      o.life = 0;
      const wheel = spawn(g, "wheel", clearSpace(g, p), i, {
        expires: g.time + 100,
        last: p.i,
      });
      if (wheel && p.carry < 0 && p.held < 0) lift(g, p, wheel);
    }
    if (kind === "drain") o.empty = true;
    if (kind === "deck") {
      o.life = 0;
      spawn(g, "scrap", clearSpace(g, p), -1, { expires: g.time + 130 });
    }
  }
  if (kind === "ducks" || kind === "hens")
    for (let j = 0; j < 6; j++)
      spawn(
        g,
        kind === "ducks" ? "duck" : "chicken",
        clearSpace(g, { ...p, a: j }, 2 + random(g) * 2),
        p.i,
        { active: 30, expires: g.time + 62 },
      );
  if (kind === "pink") y.paint = 7;
  if (kind === "seed") y.grass.fill(2);
  if (kind === "flood") y.flood = clamp(y.flood + 38, 0, 75);
  if (kind === "mail") y.redirect = p.i;
  if (kind === "power") y.power = 45;
  if (kind === "party") {
    y.party = 0;
    y.water = 18;
  }
  if (kind === "remote") {
    y.lock = 0;
    y.remote = 45;
  }
  if (kind === "water" && !sabotageTarget(g, p, index))
    return say(g, p, "No running hose or sprinkler");
  if (kind === "water") {
    g.yards[p.i].water = 25;
    y.dry = 22;
    const pool = own(g, p.i, "pool");
    if (pool) pool.empty = false;
  }
  if (kind === "noise") {
    q.sleep = 0;
    q.alarm = 16;
    shout(g, p, 18);
  }
  if (g.mode !== 6) account(p, -price);
  p.cool = 3;
  crime(g, p, i, name, p.sneak ? 3 : 9, frame);
}

export function choices(g, p) {
  let entries = [];
  const add = (o, r, bonus = 0) => {
    const d = dist(p, o);
    if (d > r || !visible(g, p, o)) return;
    const dot =
      ((o.x - p.x) * Math.sin(p.a) + (o.z - p.z) * Math.cos(p.a)) / (d || 1);
    entries.push({ o, s: d - 0.67 * dot + bonus });
  };
  for (const o of g.items)
    if (o.user < 0 && o.level === p.level)
      add(o, 2.15 + catalog[o.k][3] * 0.32);
  if (!p.level)
    for (let j = 0; j < stations.length; j++) {
      const s = stations[j];
      add({ ...s, id: -2 - j, fixed: true }, s.owner < 0 ? 6 : 2.4, -0.18);
    }
  for (const q of g.players)
    if (q !== p && !q.jail && q.level === p.level && q.by < 0)
      add(
        { ...q, id: -100 - q.i, person: true, k: q.name },
        2.42,
        q.ko ? -0.7 : 0.4,
      );
  return entries.sort((a, b) => a.s - b.s).map((e) => e.o);
}
export function target(g, p) {
  let list = choices(g, p);
  return list.find((o) => o.id === p.select) || list[0];
}
export function describe(g, p) {
  const o = target(g, p),
    carry = item(g, p.carry),
    r = item(g, p.ride);
  if (p.jail)
    return ["Police station", "Back home in " + Math.ceil(p.jail) + "s"];
  if (p.ko || p.by >= 0) return ["Seeing stars", "Tap E to struggle free"];
  if (p.trap) return ["Locked in the shed", "Tap E to break out"];
  if (p.sleep || p.hidden)
    return [p.sleep ? "Snoozing" : "Hidden", "Move or press E to leave"];
  if (p.action) return [p.action, Math.ceil(p.work * 100) + "% · stay close"];
  if (p.held >= 0) return [g.players[p.held].name, "Q  Toss   ·   G  Release"];
  if (r)
    return [
      catalog[r.k][0] + "  ·  " + Math.ceil(r.life) + "%",
      p.tow >= 0
        ? "F  Unload   ·   E  Park"
        : r.k === "mower"
          ? "Drive over grass   ·   E  Park"
          : "E  Park   ·   F  Tow or load",
    ];
  if (p.level && carry)
    return [
      catalog[carry.k][0],
      "E  Take upstairs or downstairs   ·   G  Drop",
    ];
  if (carry) {
    if (carry.k === "kit")
      return [
        catalog[carry.build][0],
        plan(g, p, carry.build).error || "E  Build here   ·   G  Set down",
      ];
    if (carry.k === "box") return ["Delivery", "E  Deliver at any mailbox"];
    if (dist(p, road(39, 37)) < 6)
      return ["Salvage yard", "E  Sell " + catalog[carry.k][0]];
    return [
      catalog[carry.k][0],
      "E  " +
        (catalog[carry.k][6] || "Place") +
        "   ·   G  Set down   ·   Q  Throw",
    ];
  }
  if (p.level)
    return [
      p.level === 1 ? "Cellar" : "Attic",
      "E  Return to house   ·   F  Pick up",
    ];
  if (o?.person)
    return [
      o.name,
      o.ko ? "F  Lift   ·   E  Help up" : "T  Trade   ·   C  Shove",
    ];
  if (o?.fixed)
    return [
      o.k,
      {
        Mailbox: "E  Check mail",
        Breaker: "E  Restore power",
        Workbench: "E  Repair job",
        Cellar: "E  Go downstairs",
        Attic: "E  Go upstairs",
        Gutter: "E  Clear gutter",
        "Back door": "B  Home security",
        Hardware: "B  Shop at 25% off",
        Salvage: "Sell a carried item here",
        Pond: "E  Go fishing",
        Park: "E  Community work",
        Construction: "E  Day job",
        "Quick Stop": "E  Take delivery",
      }[o.k] || "E  Use",
    ];
  if (o)
    return [
      o.k === "kit" ? catalog[o.build][0] + " kit" : catalog[o.k][0],
      (!o.life
        ? "E  Repair"
        : o.k === "kit"
          ? "F  Carry to build"
          : "E  " + (catalog[o.k][6] || "Pick up")) +
        (o.k === "kit" ? "" : "   ·   F  Lift") +
        "   ·   Tab  Next",
    ];
  return null;
}
export function order(g, p, k) {
  if (
    !Object.hasOwn(catalog, k) ||
    !shops.some((s) => s[1].split(" ").includes(k))
  )
    return;
  const cost = costs(g, k, p);
  if (p.cash < cost) return say(g, p, "Need " + money(cost - p.cash) + " more");
  let y = g.yards[p.i],
    i = y.redirect >= 0 ? y.redirect : p.i;
  const h = lots[i];
  let loc = point(h, 3.9, 6);
  for (let j = 0; j < 32; j++) {
    const pos = point(h, 3.7 + 1.63 * (j % 6), 4.4 + Math.floor(j / 6) * 1.75);
    if (
      !blocked(g, {}, pos.x, pos.z, 0.48) &&
      g.items.every((o) => o.user >= 0 || dist(o, pos) > 1.42)
    ) {
      loc = pos;
      break;
    }
  }
  const o = spawn(g, projects.includes(k) ? "kit" : k, loc, p.i, {
    build: projects.includes(k) ? k : "",
    last: p.i,
  });
  if (!o) return say(g, p, "Block is full. Sell or recycle something.");
  account(p, -cost);
  p.delivery = o.id;
  y.redirect = -1;
  say(
    g,
    p,
    i === p.i
      ? catalog[k][0] + " delivered to your drive"
      : "Redirected! Check the map.",
    "cash",
  );
}
function unlink(g, p) {
  if (p.held >= 0) {
    g.players[p.held].by = -1;
    p.held = -1;
  }
  if (p.by >= 0) {
    g.players[p.by].held = -1;
    p.by = -1;
  }
}
function unload(g, p) {
  let o = item(g, p.tow);
  if (o)
    Object.assign(o, clearSpace(g, { ...p, a: p.a + Math.PI }, 2.75, 0.45), {
      y: 0,
      user: -1,
      level: 0,
    });
  p.tow = -1;
}
export function release(g, p, force = 0) {
  const q = g.players[p.held];
  if (q) {
    unlink(g, p);
    q.y = 1.05;
    q.ko = Math.max(0.8, q.ko);
    q.vy = force ? 5 : 0;
    q.vx = Math.sin(p.a) * force;
    q.vz = Math.cos(p.a) * force;
    const shed = own(g, p.i, "shed");
    if (shed && dist(p, shed) < 3.7 && !teams(g, p.i, q.i)) {
      q.trap = 8;
      q.ko = 0;
      say(g, q, "Locked in! Tap E to break out", "alert");
    }
    return;
  }
  if (p.tow >= 0) unload(g, p);
  let o = item(g, p.carry),
    v = item(g, p.ride);
  if (v) {
    v.user = -1;
    v.x = p.x;
    v.z = p.z;
    v.a = p.a;
    p.ride = -1;
  }
  if (!o) return;
  const heavy = catalog[o.k][2] >= 3;
  let pos = clearSpace(g, p, heavy ? 2.22 : 1.26, heavy ? 0.67 : 0.28);
  Object.assign(o, pos, {
    user: -1,
    y: p.y + (force ? 1.23 : 0.04),
    level: p.level,
    house: p.house,
    a: p.a,
    vy: force ? 4.65 : 0,
    vx: (force * Math.sin(p.a)) / (heavy ? 2 : 1),
    vz: (force * Math.cos(p.a)) / (heavy ? 2 : 1),
  });
  if (force) {
    shout(g, p, 7);
    say(g, p, "Incoming!", "throw");
  }
  p.carry = -1;
  p.select = -1;
  p.action = "";
  p.work = 0;
}
function knock(g, q, p, power) {
  if (q.safe || q.ko || q.jail || q.by >= 0 || q.trap) return;
  release(g, q, 2);
  unlink(g, q);
  q.hidden = q.sleep = 0;
  q.action = "";
  q.ko = 2.95;
  q.safe = 5.55;
  q.vy = 4.1;
  q.vx = Math.sin(p.a) * power;
  q.vz = Math.cos(p.a) * power;
  q.y += 0.08;
  q.walking = false;
  say(g, q, "Knocked down · tap E", "hit");
}
function lift(g, p, o) {
  if (!o || o.fixed) return say(g, p, "Move closer to a loose object");
  const v = item(g, p.ride);
  if (o.person) {
    const q = g.players[o.i];
    if (q.ko > 0 && !q.trap && !v) {
      q.by = p.i;
      p.held = q.i;
      say(g, p, "Q to toss or drop by your shed");
    } else if (q.carry >= 0) {
      p.help = q.i;
      say(g, p, "Team lift · stay close");
    } else say(g, p, "Use C to knock a rival down");
    return;
  }
  if (v) {
    if (
      v.k === "mower" ||
      o.k === "truck" ||
      o.k === "tractor" ||
      catalog[o.k][2] > (v.k === "truck" || v.k === "tractor" ? 7 : 3)
    )
      return say(g, p, "Too heavy to tow");
    if (o.owner !== p.i) crime(g, p, o.owner, "Towing", 15);
    p.tow = o.id;
    o.user = o.last = p.i;
    o.expires = 0;
    return;
  }
  if (["truck", "tractor"].includes(o.k) || catalog[o.k][2] >= 6)
    return say(g, p, "Use a pickup or tractor to tow this");
  if (o.k === "dog") return say(g, p, "Try petting it instead");
  if (o.last !== p.i) crime(g, p, o.owner, "Theft", p.sneak ? 3 : 9);
  p.carry = o.id;
  o.user = o.last = p.i;
  o.expires = 0;
  o.vx = o.vz = o.vy = 0;
  p.select = -1;
  if (p.delivery === o.id) p.delivery = 0;
  say(
    g,
    p,
    o.k === "kit"
      ? "Find clear space on your lot"
      : "Carrying " + catalog[o.k][0],
    "lift",
  );
}
function takeOut(g, p, o) {
  del(g, o);
  if (o.id === p.carry) p.carry = -1;
  p.action = "";
}
function payout(g, p, v, job, label) {
  if (p.moneyCD) return say(g, p, "Next job in " + Math.ceil(p.moneyCD) + "s");
  account(p, v);
  p.moneyCD = 19;
  progress(g, p, job);
  p.rep = clamp(p.rep + 2, 0, 100);
  say(g, p, label + " +" + money(v), "cash");
}
function facility(g, p, o) {
  const k = o.k,
    l = g.yards[o.owner];
  if (k === "Mailbox") {
    if (l.redirect >= 0 && o.owner === p.i) {
      l.redirect = -1;
      return say(g, p, "Address restored");
    }
    if (o.owner !== p.i) return prank(g, p, 0);
    return say(g, p, l.tape[0] || "No complaints. Your address is correct.");
  }
  if (k === "Hardware" || k === "Back door")
    return say(
      g,
      p,
      k === "Hardware"
        ? "B opens the discounted catalog"
        : "B opens home security",
    );
  if (k === "Attic" || k === "Cellar") {
    Object.assign(p, point(lots[o.owner], -4, -1), {
      level: k === "Cellar" ? 1 : 2,
      house: o.owner,
      y: 0,
    });
    return;
  }
  if (k === "Breaker") {
    if (o.owner !== p.i) return prank(g, p, 7);
    l.power = 0;
    l.lock = 0;
    return say(g, p, "Power on · garage unlocked");
  }
  if (k === "Quick Stop") {
    const b = spawn(g, "box", p, -1, { expires: g.time + 90 });
    if (b) lift(g, p, b);
    return;
  }
  if (k === "Workbench") {
    if (o.owner === p.i) {
      for (const t of g.items)
        if (t.owner === p.i && t.life < 100) t.life = 100;
      l.flood = 0;
      l.dirt = 0;
      l.paint = p.i;
      l.power = 0;
      l.lock = 0;
    }
    return payout(g, p, 55, 3, "Repair work");
  }
  if (k === "Gutter") {
    l.flood = 0;
    return payout(g, p, 30, 3, "Gutter cleared");
  }
  if (k === "Pond")
    return payout(g, p, 25 + Math.round(random(g) * 45), -1, "Fish caught");
  if (k === "Park" || k === "Construction")
    return payout(g, p, k === "Park" ? 42 : 72, -1, "Shift complete");
  say(g, p, "Carry an item here to sell it");
}
function work(g, p, dt) {
  const o = item(g, p.carry);
  if (!o || dist(p, p.start) > 0.7) {
    p.action = "";
    return;
  }
  const helpers = g.players.filter((q) => q.help === p.i && dist(q, p) < 4);
  p.work += (dt * (p.drill ? 2 : 1) * (helpers.length ? 1.7 : 1)) / 3.4;
  if (p.work < 1) return;
  const k = o.build,
    check = plan(g, p, k);
  if (check.error) {
    p.action = "";
    return say(g, p, check.error);
  }
  Object.assign(o, check, {
    k,
    user: -1,
    level: 0,
    owner: p.i,
    y: 0,
    life: 100,
    build: "",
    empty: k === "pool",
  });
  p.carry = -1;
  p.action = "";
  p.work = 0;
  p.projects++;
  helpers.forEach((q) => account(q, 30));
  progress(g, p, 6);
  say(g, p, catalog[k][0] + " complete!", "judge");
}
function use(g, p, o) {
  let v = item(g, p.ride),
    carry = item(g, p.carry);
  if (p.level) {
    Object.assign(
      p,
      point(
        lots[p.house],
        p.level === 1 ? -8.4 : 0.85,
        p.level === 1 ? 0.05 : -3.3,
      ),
      { level: 0, y: 0 },
    );
    return;
  }
  if (v || p.held >= 0) {
    release(g, p);
    return;
  }
  if (carry && dist(p, road(39, 37)) < 6 && !p.level) {
    const sale =
      Math.round(
        (catalog[carry.build || carry.k][1] * 0.46 * carry.life) / 100,
      ) + 4;
    account(p, sale);
    takeOut(g, p, carry);
    progress(g, p, 8);
    return say(g, p, "Salvaged +" + money(sale), "cash");
  }
  if (carry?.k === "box") {
    if (!lots.some((h) => dist(mail(h), p) < 3))
      return say(g, p, "Deliver to a mailbox");
    takeOut(g, p, carry);
    account(p, 65);
    progress(g, p, 2);
    return say(g, p, "Package delivered +$65", "cash");
  }
  if (carry?.k === "kit") {
    const site = plan(g, p, carry.build);
    if (site.error) return say(g, p, site.error);
    p.action = "Building " + catalog[carry.build][0];
    p.work = 0;
    p.start = road(p.x, p.z);
    return;
  }
  if (carry) o = carry;
  if (!o) return say(g, p, "Move closer · B to shop");
  if (o.fixed) return facility(g, p, o);
  if (o.person) {
    const q = g.players[o.i];
    if (q.ko || q.trap) {
      q.ko = q.trap = 0;
      q.safe = 3;
      p.rep = Math.min(100, p.rep + 4);
      unlink(g, q);
      return say(g, p, "Helped " + q.name, "cash");
    }
    return say(g, p, "Open Trade with T");
  }
  const k = o.k,
    h = parcel(p) || lots[p.i],
    l = g.yards[h.i],
    mine = g.yards[p.i];
  if (o.life <= 0) {
    o.life = 100;
    progress(g, p, 3);
    return say(g, p, "Repaired", "lift");
  }
  if (bits.includes(k)) {
    const reward =
      k === "scrap" ? 36 : k === "chicken" ? 26 : g.event === 0 ? 44 : 22;
    takeOut(g, p, o);
    account(p, reward);
    progress(g, p, 1);
    return say(g, p, "Cleaned up +" + money(reward), "cash");
  }
  if (rides[k] && !carry) {
    if (p.level) return;
    crime(g, p, o.owner, "Joyride", 12);
    p.ride = o.id;
    o.user = p.i;
    p.a = o.a;
    p.sneak = false;
    return say(
      g,
      p,
      k === "mower" ? "Drive over tall grass" : "F loads nearby cargo",
      "motor",
    );
  }
  if (o.cool > 0) return say(g, p, "Ready in " + Math.ceil(o.cool) + "s");
  if (o.owner >= 0 && !teams(g, p.i, o.owner) && !carry && k !== "dog")
    crime(g, p, o.owner, "Trespass", 5);
  switch (k) {
    case "bed":
    case "sofa":
    case "chair":
    case "tub":
      p.sleep = 15;
      p.heat = Math.max(0, p.heat - 15);
      return say(g, p, "Resting · move to wake");
    case "can":
      p.hidden = 15;
      return say(g, p, "Hiding · move to leave");
    case "kit":
      return lift(g, p, o);
    case "garden":
      o.cool = 42;
      return payout(g, p, 80, 4, "Vegetables sold");
    case "stand":
      return payout(g, p, 75, -1, "Lemonade sold");
    case "court":
      o.cool = 12;
      return payout(g, p, 48, -1, "Swish!");
    case "shed":
    case "lock":
      l.lock = l.lock ? 0 : 60;
      return say(g, p, l.lock ? "Garage secured · 60s" : "Garage open");
    case "lamp":
    case "camera":
    case "alarm":
    case "sentry":
      return say(g, p, l.tape[0] || "Security online · no reports");
    case "dog":
      o.cool = 28;
      l.alert = 0;
      return say(g, p, "Good dog · distracted", "lift");
    case "coop":
      for (let n = 0; n < 3; n++)
        spawn(g, "chicken", clearSpace(g, { ...p, a: n * 2 }, 2), p.i, {
          expires: g.time + 90,
        });
      o.cool = 55;
      break;
    case "tv":
    case "clock":
      o.active = 18;
      shout(g, p, 16);
      break;
    case "drill":
      p.drill = true;
      return say(g, p, "Drill fitted · twice as fast", "lift");
    case "garage":
    case "wheel":
      for (let t of g.items) if (t.owner === p.i && rides[t.k]) t.life = 100;
      progress(g, p, 3);
      break;
    case "grill":
    case "kitchen":
      l.party = 47;
      o.cool = 60;
      account(p, g.event === 5 ? 130 : 45);
      progress(g, p, 5);
      break;
    case "ladder":
    case "trampoline":
    case "treehouse":
    case "ramp":
      p.vy = k === "ladder" ? 13 : 16;
      p.y += 0.05;
      shout(g, p, 7);
      break;
    case "float":
      o.vy = 14;
      o.vx = 6;
      o.vz = -3;
      if (carry) release(g, p, 12);
      break;
    case "lights":
      o.active = o.active ? 0 : 90;
      break;
    case "flag":
      o.tint = p.i;
      break;
    case "deck":
      o.life = 0;
      spawn(g, "scrap", clearSpace(g, p), -1, { expires: g.time + 130 });
      break;
    case "pool":
      o.empty = !o.empty;
      break;
    case "paint":
      l.paint = (l.paint + 1) % 7;
      break;
    case "cord":
      mine.power = 0;
      if (h.i !== p.i) l.power = 30;
      break;
    case "tunnel": {
      const next = g.items.find(
        (t) => t.k === "tunnel" && t !== o && t.user < 0,
      );
      Object.assign(p, next ? road(next.x, next.z) : point(h, -4, 5));
      break;
    }
    case "hose":
    case "irrigation":
    case "sprinkler":
      o.active = 14;
      l.water = 18;
      l.dry = 0;
      for (let t of g.items)
        if (t.k === "pool" && parcel(t) === h) t.empty = false;
      for (let q of g.players) if (q !== p && dist(p, q) < 6) q.wet = 5;
      break;
    case "fertilizer":
      l.grass.fill(2);
      takeOut(g, p, o);
      break;
    case "washer":
    case "blower":
      l.dirt = l.flood = 0;
      o.active = 6;
      if (k === "blower" && g.event === 8)
        for (let i = 0; i < 35; i++)
          if (dist(atTile(h, i), p) < 5) l.grass[i] = 0;
      for (const t of g.items)
        if (t !== o && t.user < 0 && dist(t, p) < 6 && catalog[t.k][2] <= 1) {
          t.vy = 4;
          t.vx = Math.sin(p.a) * 9;
          t.vz = Math.cos(p.a) * 9;
          t.last = p.i;
        }
      break;
    case "flamingo":
    case "duck":
      o.a += Math.PI * 0.5;
      shout(g, p, 10);
      break;
    default:
      if (carry) release(g, p);
      else lift(g, p, o);
      return;
  }
  say(g, p, catalog[k][6] || catalog[k][0], "lift");
}
function trade(g, p, mode, i, price) {
  if (mode === "no") {
    p.offer = null;
    return;
  }
  if (mode === "yes") {
    const offer = p.offer,
      s = g.players[offer?.from],
      o = item(g, offer?.id);
    p.offer = null;
    if (
      !offer ||
      !o ||
      o.user !== s.i ||
      s.carry !== o.id ||
      p.cash < offer.price ||
      p.carry >= 0 ||
      p.ride >= 0 ||
      p.held >= 0 ||
      p.level !== s.level ||
      dist(p, s) > 5 ||
      g.time > offer.until
    )
      return say(g, p, "Trade expired · stand close with empty hands");
    account(p, -offer.price);
    account(s, offer.price);
    s.carry = -1;
    s.action = "";
    p.carry = o.id;
    o.user = o.last = o.owner = p.i;
    say(g, null, s.name + " sold " + catalog[o.k][0] + " to " + p.name, "cash");
    return;
  }
  const q = g.players[i],
    o = item(g, p.carry);
  if (
    !q ||
    q === p ||
    dist(q, p) > 5 ||
    !visible(g, p, q) ||
    !Number.isInteger(price) ||
    price < 0 ||
    price > 500
  )
    return say(g, p, "Stand near your trading partner");
  if (mode === "pay") {
    if (price > p.cash) return say(g, p, "Insufficient funds");
    account(p, -price);
    account(q, price);
    say(g, null, p.name + " paid " + q.name + " " + money(price), "cash");
  } else if (o) {
    q.offer = { from: p.i, id: o.id, price, until: g.time + 18 };
    say(g, q, p.name + " offers " + catalog[o.k][0] + " · T for trade", "lift");
    if (q.bot) {
      if (
        price <= catalog[o.k][1] * 0.8 &&
        q.cash >= price &&
        !q.ko &&
        !q.jail &&
        !q.action &&
        q.ride < 0 &&
        q.carry < 0
      ) {
        trade(g, q, "yes");
        release(g, q);
      } else say(g, p, q.name + " declined");
    } else say(g, p, "Offer sent");
  } else say(g, p, "Carry the item you want to sell");
}
// Physical targets make high-impact sabotage a trip onto the property.
export function sabotageTarget(g, p, index) {
  const h = parcel(p);
  if (!h || teams(g, p.i, h.i)) return null;
  const k = pranks[index]?.[3];
  const station = {
    mail: "Mailbox",
    power: "Breaker",
    flood: "Gutter",
    remote: "Workbench",
  }[k];
  if (station) return stations.find((s) => s.owner === h.i && s.k === station);
  const types = {
    wheel: ["mower", "tractor", "truck"],
    flag: ["flag"],
    deck: ["deck"],
    drain: ["pool", "tub"],
    water: ["hose", "sprinkler"],
  }[k];
  if (!types) return null;
  return g.items
    .filter(
      (o) =>
        o.owner === h.i &&
        o.user < 0 &&
        !o.level &&
        parcel(o) === h &&
        o.life > 0 &&
        (k !== "drain" || !o.empty) &&
        types.includes(o.k),
    )
    .sort((a, b) => dist(a, p) - dist(b, p))[0];
}
function attempt(g, p, id) {
  const o = sabotageTarget(g, p, id);
  if (o && (dist(p, o) > 3.7 || !visible(g, p, o))) {
    p.mark = { x: o.x, z: o.z, until: g.time + 30 };
    return say(
      g,
      p,
      "Get close to the " + (catalog[o.k]?.[0] || o.k) + ", then try again",
    );
  }
  p.mark = null;
  return prank(g, p, id);
}
function action(g, p, cmd) {
  const [key, v, w] = cmd.split(":");
  if (key === "job" && jobs[+v] && Number.isInteger(+v)) {
    if (p.job !== +v) {
      p.job = +v;
      p.done = 0;
    }
    return;
  }
  if (key === "order") return order(g, p, v);
  if (key === "prank") return attempt(g, p, +v);
  if (["offer", "yes", "no", "pay"].includes(key))
    return trade(g, p, key, +v, +w);
  if (key === "call") {
    p.call = 8;
    return say(g, null, p.name + " needs a hand!", "lift");
  }
  if (key === "reset") {
    if (p.safe || p.heat > 0) return say(g, p, "Lose patrol first");
    release(g, p);
    unlink(g, p);
    Object.assign(p, point(lots[p.i], -3, 7), {
      level: 0,
      y: 0,
      safe: 3,
      vx: 0,
      vz: 0,
      vy: 0,
    });
    return;
  }
  if (key === "jump" && p.y < 0.05 && p.ride < 0) {
    p.vy = 7.7;
    shout(g, p, 4);
  }
  if (key === "hit" && p.cool <= 0 && p.held < 0 && p.ride < 0) {
    p.cool = 1.25;
    p.combo = 0.32;
    shout(g, p, 10);
    let t = g.players.find(
      (q) =>
        p !== q &&
        !teams(g, q.i, p.i) &&
        !q.safe &&
        !q.ko &&
        dist(q, p) < 2.42 &&
        visible(g, p, q),
    );
    if (t) {
      p.a = Math.atan2(t.x - p.x, t.z - p.z);
      knock(g, t, p, 10);
      p.brawls++;
      crime(g, p, t.i, "Brawl", 12);
    } else {
      p.vx = Math.sin(p.a) * 11;
      p.vz = Math.cos(p.a) * 11;
    }
  }
  if (key === "next") {
    const list = choices(g, p);
    p.select = list.length
      ? list[
          (list.indexOf(list.find((o) => o.id === p.select) ?? list[0]) + 1) %
            list.length
        ].id
      : -1;
  }
  if (key === "use") use(g, p, target(g, p));
  if (key === "drop" || key === "throw")
    release(g, p, key === "throw" ? 12 : 0);
  if (key === "lift") {
    if (p.tow >= 0) unload(g, p);
    else if (p.help >= 0) p.help = -1;
    else if (p.held >= 0 || p.carry >= 0) release(g, p);
    else lift(g, p, target(g, p));
  }
}
function mow(g, p) {
  const h = parcel(p);
  if (!h) return;
  const k = tile(h, p);
  if (k < 0) return;
  const y = g.yards[h.i];
  if (y.grass[k] !== 0) {
    y.grass[k] = 0;
    p.mowed++;
    account(p, p.i === h.i ? 4 : 8);
    progress(g, p, p.i === h.i ? 0 : 7);
    if (p.i !== h.i) p.rep = clamp(p.rep + 0.5, 0, 100);
    p.spray = 0.28;
  }
}
const cooldowns = [
  "wet",
  "alarm",
  "prankCD",
  "safe",
  "cool",
  "combo",
  "call",
  "noise",
  "moneyCD",
  "spray",
];
function step(g, p, input, dt) {
  let { x, z, cmd, run, sneak } = input;
  for (let k of cooldowns)
    if (p[k] > 0) p[k] = Math.max(0, p[k] - dt * (k === "noise" ? 3.4 : 1));
  if (p.offer?.until < g.time) p.offer = null;
  if (p.mark?.until < g.time) p.mark = null;
  if (p.jail > 0) {
    p.jail = Math.max(0, p.jail - dt);
    if (!p.jail) Object.assign(p, point(lots[p.i], -3, 7), { safe: 5 });
    return;
  }
  if (p.trap > 0) {
    p.trap = Math.max(0, p.trap - dt - (cmd === "use" ? 1.25 : 0));
    return;
  }
  if (p.ko > 0) {
    p.ko = Math.max(0, p.ko - dt - (cmd === "use" ? 0.44 : 0));
    if (!p.ko) unlink(g, p);
    if (p.by >= 0) return;
    slide(g, p, p.vx * dt, p.vz * dt, 0.4, 0.52);
    p.vx *= 0.94;
    p.vz *= 0.94;
    p.vy -= 18 * dt;
    p.y += p.vy * dt;
    if (p.y < 0) {
      p.y = 0;
      p.vy *= -0.26;
    }
    return;
  }
  if (p.hidden || p.sleep) {
    p.heat = Math.max(0, p.heat - 5 * dt);
    p.sleep = Math.max(0, p.sleep - dt);
    p.hidden = Math.max(0, p.hidden - dt);
    p.walking = false;
    if (x || z || cmd) p.hidden = p.sleep = 0;
    return;
  }
  const mag = Math.hypot(x, z);
  if (mag > 1) {
    x /= mag;
    z /= mag;
  }
  p.sneak = !!sneak && p.ride < 0;
  if (mag > 0.1) {
    p.a = Math.atan2(x, z);
    p.select = -1;
  }
  if (p.action) {
    if (cmd === "drop") p.action = "";
    else work(g, p, dt);
  } else if (cmd) action(g, p, cmd);
  const v = item(g, p.ride),
    carry = item(g, p.carry);
  const help = g.players.some((q) => q.help === p.i && dist(p, q) < 3.55);
  if (p.help >= 0) {
    const q = g.players[p.help];
    if (dist(q, p) > 5 || q.carry < 0) p.help = -1;
    else if (mag < 0.1 && dist(q, p) > 1.5) {
      x = (q.x - p.x) * 0.5;
      z = (q.z - p.z) * 0.5;
    }
  }
  let rate = v
    ? rides[v.k] * (p.tow >= 0 ? 0.67 : 1)
    : p.sneak
      ? 2.5
      : run
        ? 7.8
        : 5.25;
  if (carry && !help) rate *= Math.max(0.34, 1 - catalog[carry.k][2] * 0.125);
  if (p.wet || p.held >= 0) rate *= 0.62;
  if (p.action) rate = 0;
  const drag = Math.min(
    1,
    dt *
      (p.combo > 0.22 ? 2 : g.event === 8 ? 4 : g.event === 1 ? 7 : v ? 9 : 23),
  );
  p.vx += (x * rate - p.vx) * drag;
  p.vz += (z * rate - p.vz) * drag;
  const speed = Math.hypot(p.vx, p.vz);
  p.walking = speed > 0.5;
  const hits = slide(
    g,
    p,
    p.vx * dt,
    p.vz * dt,
    v ? 0.72 : 0.385,
    v ? 0.26 : 0,
  );
  if (v && hits && speed > 6 && p.cool <= 0) {
    v.life = Math.max(0, v.life - 9);
    p.cool = 0.55;
    shout(g, p, 15);
    say(g, p, "Watch the paint!", "hit");
  }
  p.vy -= 18 * dt;
  p.y += p.vy * dt;
  if (p.y <= 0) {
    if (p.vy < -9) shout(g, p, 9);
    p.y = p.vy = 0;
  }
  if (v) {
    if (p.walking) {
      v.life = Math.max(0, v.life - dt * (v.k === "mower" ? 0.7 : 0.33));
      if (v.k === "mower" || v.k === "tractor") mow(g, p);
      p.noise = Math.max(6, p.noise);
    }
    if (v.life <= 0) {
      release(g, p);
      say(g, p, "Broken · E to repair", "hit");
    }
  }
  if (p.walking && run && !p.sneak) p.noise = Math.max(p.noise, 3);
  if (!p.level && p.y < 0.12 && p.walking && !p.cool) {
    const ramp = g.items.find(
      (o) =>
        o.user < 0 &&
        o.life > 0 &&
        !o.level &&
        (o.k === "ramp" || o.k === "trampoline") &&
        dist(o, p) < 1.12,
    );
    if (ramp) {
      p.vy = ramp.k === "ramp" ? 11 : 14;
      p.cool = 0.8;
      shout(g, p, 10);
      say(g, p, "Air time!", "hop");
    }
  }
  if (v && speed > 6 && !p.cool && p.y < 0.55) {
    const q = g.players.find(
      (q) =>
        !teams(g, p.i, q.i) &&
        !q.ko &&
        !q.safe &&
        !q.level &&
        q.ride < 0 &&
        !q.jail &&
        !q.hidden &&
        dist(p, q) < 1.47,
    );
    if (q) {
      knock(g, q, p, 10);
      crime(g, p, q.i, "Fender bender", 17);
      p.vx *= -0.32;
      p.vz *= -0.32;
      p.cool = 1;
    }
  }
  if (p.level) {
    p.heat = Math.max(0, p.heat - dt * 2);
    return;
  }
  const h = parcel(p);
  if (h && !teams(g, p.i, h.i)) {
    let l = g.yards[h.i],
      awake = light(g, h.i);
    const guard = own(g, h.i, "dog");
    if (guard && !guard.cool && dist(p, guard) < (p.sneak ? 3 : 8)) {
      if (!l.alert) say(g, p, "Guard dog!", "bark");
      l.alert = 4;
      p.noise = 10;
    }
    if (awake && own(g, h.i, "lamp") && (!p.sneak || p.noise >= 1)) l.alert = 3;
    const sentry = own(g, h.i, "sentry");
    if (awake && sentry && dist(sentry, p) < 6 && l.trap <= 0) {
      l.trap = 5;
      sentry.active = 4;
      p.wet = 5;
      p.vz = 10 * h.f;
      shout(g, p, 11);
      say(g, p, "Sprinkler ambush!", "hit");
    }
    if (awake && own(g, h.i, "alarm") && indoor(h, p) && l.alert <= 0) {
      crime(g, p, h.i, "Break-in", 18);
      l.alert = 8;
    }
  }
  if (p.heat > 0) p.heat = Math.max(0, p.heat - dt * (p.sneak ? 4.4 : 2.05));
}
function physics(g, o, dt) {
  if (o.cool > 0) o.cool = Math.max(0, o.cool - dt);
  if (o.active > 0) o.active = Math.max(0, o.active - dt);
  if (o.k === "dog" && o.owner < 0) {
    if (o.cool) return;
    const h = lots[Math.floor(g.time / 6) % 4];
    if (o.active <= 0) {
      o.gone = true;
      return;
    }
    const q = atTile(h, Math.floor(g.time * 1.6) % 35);
    moveToward(g, o, q, 8.2, dt);
    const k = tile(h, o);
    if (k >= 0) g.yards[h.i].grass[k] = 2;
  }
  if (o.user >= 0) {
    const p = g.players[o.user],
      tow = p.tow === o.id;
    Object.assign(o, tow ? ahead(p, -2.7) : road(p.x, p.z), {
      a: p.a,
      y: p.y,
      level: p.level,
    });
    return;
  }
  if (o.active && ["sprinkler", "irrigation", "hose"].includes(o.k)) {
    for (const q of g.players)
      if (q.level === o.level && q.i !== o.user && dist(o, q) < 3.1) q.wet = 2;
  }
  if (o.k === "chicken" && random(g) < dt * 0.7) {
    o.vx = random(g) * 5 - 2.5;
    o.vz = random(g) * 5 - 2.5;
    o.vy = 2;
  }

  if (o.k === "duck" && o.active) {
    const h = parcel(o);
    if (h) g.yards[h.i].dirt = Math.min(25, g.yards[h.i].dirt + dt * 0.36);
  }
  if (o.y <= 0 && !o.vx && !o.vz && !o.vy) return;
  slide(g, o, o.vx * dt, o.vz * dt, 0.21, 0.48);
  o.vy -= 18 * dt;
  o.y += o.vy * dt;
  if (o.y <= 0) {
    if (o.vy < -7) o.life = Math.max(0, o.life - 9);
    o.y = 0;
    o.vy = o.vy < -4 ? -o.vy * 0.28 : 0;
    o.vx *= 0.77;
    o.vz *= 0.77;
    if (Math.hypot(o.vx, o.vz) < 0.27) o.vx = o.vz = 0;
  }
  if (o.last >= 0 && Math.hypot(o.vx, o.vz) > 6 && o.y < 2.1) {
    const q = g.players.find(
      (q) => q.i !== o.last && q.level === o.level && dist(o, q) < 1 && !q.safe,
    );
    if (q && !teams(g, o.last, q.i) && !q.ko) {
      knock(g, q, { a: Math.atan2(o.vx, o.vz) }, 5);
      crime(g, g.players[o.last], q.i, "Flying furniture", 10);
      o.vx = o.vz = 0;
    }
  }
}
function patrol(g, n, dt) {
  n.wait = Math.max(0, n.wait - dt);
  n.watch = Math.max(0, n.watch - dt);
  const h = lots[n.i];
  if (n.i === 4) {
    const old = g.players[n.target];
    const q =
      old?.heat > 0 ? old : g.players.find((p) => p.heat > 0 && sees(g, n, p));
    if (q && !q.jail) {
      n.target = q.i;
      if (sees(g, n, q) || (q.noise > 4 && dist(n, q) < 10)) {
        n.goal = road(q.x, q.z);
        n.watch = 4;
      }
      n.state = n.watch ? "Pursuit" : "Searching";
      if (!n.watch) {
        n.target = -1;
        n.state = "Patrol";
        n.wait = 1;
        return;
      }
      if (!q.level && !q.hidden && dist(n, q) < 1.57 && visible(g, n, q)) {
        release(g, q);
        unlink(g, q);
        q.fines++;
        q.heat = q.ko = q.trap = q.sleep = 0;
        account(q, -65);
        q.jail = 6;
        q.x = -39;
        q.z = 7;
        q.y = 0;
        n.target = -1;
        n.state = "Patrol";
        n.wait = 2;
        say(g, q, "Caught! $65 fine · station for 6s", "alert");
        return;
      }
      moveToward(g, n, n.goal, 6.1, dt);
      return;
    }
    n.target = -1;
    n.state = "Patrol";
  } else {
    if (night(g) && n.i !== 2 && !n.watch) {
      const door = road(Math.sign(h.x) * 41, Math.sign(h.z) * 19);
      if (dist(n, door) < 1.25) {
        n.state = "Asleep";
        return;
      }
      n.state = "Heading home";
      n.goal = door;
    } else if (!n.watch) {
      const party = g.yards.findIndex((l) => l.party > 0);
      if (party >= 0) {
        n.state = "BBQ";
        n.goal = point(lots[party], n.i * 1.5, -8);
      } else if (n.state !== "Strolling") {
        n.state = "Strolling";
        n.goal = mail(h);
      }
    }
  }
  if (n.wait) return;
  if (dist(n, n.goal) < 1.15) {
    n.wait = 2.5 + random(g) * 4;
    const next = lots[Math.floor(random(g) * 4)];
    n.goal =
      n.i === 4
        ? road(n.x < 0 ? 36 : -36, 0)
        : random(g) < 0.7
          ? point(next, random(g) * 10 - 5, 15)
          : road(1, -35);
    n.way = null;
  } else moveToward(g, n, n.goal, n.i === 4 ? 3.4 : 1.96, dt);
}

// AI homeowners run the same commands and spend their own money.
function brain(g, p) {
  const a = p.ai,
    h = lots[p.i],
    l = g.yards[p.i],
    t = g.time;
  if (p.ko || p.trap || p.by >= 0)
    return { cmd: random(g) < 0.09 ? "use" : "" };
  if (p.jail || p.action || p.sleep || p.hidden) return {};
  function go(q, cmd = "use", range = 1.7, quiet = false) {
    if (dist(p, q) < range && visible(g, p, q)) {
      a.way = null;
      if (q.id !== undefined) p.select = q.id;
      return { cmd, sneak: quiet };
    }
    if (!a.way || dist(a.way, p) < 0.36 || a.way.until < t) {
      a.way = { ...steer(g, p, q), until: t + 0.45 };
    }
    const x = a.way.x - p.x,
      z = a.way.z - p.z,
      d = Math.hypot(x, z) || 1;
    return {
      x: x / d,
      z: z / d,
      run: !quiet,
      sneak: quiet,
      cmd: p.y < 0.1 && a.stalled > 1 ? "jump" : "",
    };
  }
  if (t > a.idle) {
    a.stalled = a.last && dist(p, a.last) < 0.38 ? (a.stalled || 0) + 1 : 0;
    a.last = road(p.x, p.z);
    a.idle = t + 1.6;
    if (a.stalled > 3) {
      a.state = "lawn";
      a.way = null;
      a.stalled = 0;
      p.vy = 10;
      return { cmd: "drop" };
    }
  }
  if (p.heat > 12 && dist(p, g.people[4]) < 10)
    return go(point(h, -3, -7), "", 1);
  const pal = g.players.find(
    (q) => q.call && q !== p && teams(g, p.i, q.i) && q.carry >= 0,
  );
  if (pal && p.carry < 0 && p.ride < 0)
    return p.help >= 0 ? {} : go(pal, "lift");
  if (p.mark) {
    const q = p.mark;
    if (dist(q, p) > 2.1) return go(q, "", 1, true);
    p.mark = null;
  }
  if (p.carry >= 0) {
    const o = item(g, p.carry);
    if (o?.k === "kit") {
      const planHere = plan(g, p, o.build);
      if (!planHere.error) return { cmd: "use" };
      return go(point(h, a.turn++ % 110 < 55 ? -6 : 6, -9), "drop", 0.6);
    }
    return go(point(h, -3, 8), "drop", 1.5);
  }
  if (p.ride >= 0) {
    const v = item(g, p.ride);
    if (!v || v.k !== "mower") return { cmd: "use" };
    let min = Infinity,
      k = -1;
    for (let i = 0; i < l.grass.length; i++)
      if (l.grass[i]) {
        const d = dist(p, atTile(h, i));
        if (d < min) {
          k = i;
          min = d;
        }
      }
    if (k < 0 || (p.trait === 5 && p.mowed >= 7) || v.life < 3) {
      a.state = "tidy";
      a.way = null;
      return { cmd: "use" };
    }
    return go(atTile(h, k), "", 0.05);
  }
  if (t < 3 + p.i || t < a.until) return {};
  if (
    night(g) &&
    p.trait !== 5 &&
    p.trait !== 1 &&
    a.slept !== g.day &&
    dist(p, h) < 13
  ) {
    a.slept = g.day;
    p.sleep = 12;
    return {};
  }
  if (a.state === "lawn") {
    if (l.grass.some(Boolean)) {
      const mower = g.items.find(
        (o) =>
          o.k === "mower" && o.user < 0 && o.owner === p.i && parcel(o) === h,
      );
      if (mower) return go(mower);
    }
    a.state = "tidy";
  }
  if (a.state === "tidy") {
    const junk = g.items.find(
      (o) => o.user < 0 && !o.level && bits.includes(o.k) && parcel(o) === h,
    );
    if (junk) return go(junk);
    a.state = "upgrade";
  }
  if (a.state === "upgrade") {
    const list = [
      ["flowers", "bush", "garden", "irrigation"],
      ["ramp", "lights", "deck", "shed"],
      ["camera", "alarm", "lock", "lamp"],
      ["dog", "lamp", "camera", "wall"],
      ["pool", "trampoline", "lights", "kitchen"],
      ["blower", "coop", "duck", "clock"],
    ][p.trait];
    const k = list[a.turn++ % 4];
    a.state = "deliver";
    a.until = t + 1;
    if (
      p.cash >= costs(g, k, p) &&
      g.items.length < 215 &&
      g.items.filter((o) => o.owner === p.i).length < 34 &&
      g.items.filter((o) => o.owner === p.i && o.k === k).length < 3
    )
      return { cmd: "order:" + k };
  }
  if (a.state === "deliver") {
    const o = item(g, p.delivery);
    if (o && o.user < 0 && o.k === "kit" && dist(o, h) < 14)
      return go(o, "lift");
    a.state = "visit";
    a.aim =
      l.grudge >= 0 ? l.grudge : (p.i + 1 + Math.floor(random(g) * 3)) % 4;
    if (teams(g, p.i, a.aim)) a.aim = (p.i + 1) % 4;
  }
  if (
    a.state === "visit" &&
    (g.mode === 4 ||
      p.trait === 5 ||
      l.grudge >= 0 ||
      random(g) < 0.6 ||
      a.visiting)
  ) {
    a.visiting = true;
    const q = lots[a.aim];
    if (parcel(p) !== q) return go(point(q, 0, 10), "", 1, dist(p, q) < 18);
    const cmd = "prank:" + [2, 4, 5, 6, 8, 9][Math.floor(random(g) * 6)];
    l.grudge = -1;
    a.visiting = false;
    a.state = "return";
    a.until = t + 2;
    const thing = g.items.find(
      (o) =>
        o.user < 0 && o.owner === q.i && dist(p, o) < 2 && catalog[o.k][2] < 3,
    );
    if (thing && p.trait === 5 && random(g) < 0.35) {
      p.select = thing.id;
      return { cmd: "lift", sneak: true };
    }
    if (p.trait === 5 && dist(p, g.players[q.i]) < 2) return { cmd: "hit" };
    return { cmd, sneak: true };
  }
  a.state = "return";
  const job = stations.find((s) => s.owner === p.i && s.k === "Workbench");
  if (dist(p, job) < 2) {
    a.state = "lawn";
    a.until = t + 6 + random(g) * 9;
  }
  return go(job, "use", 2);
}
function second(g) {
  const t = Math.floor(g.time);
  // Only unclaimed event props expire. Ordered items, builds and anything
  // a player has picked up or towed survive across days and save/load.
  g.items = g.items.filter((o) => o.user >= 0 || !o.expires || o.expires > t);
  for (const h of lots) {
    const i = h.i,
      y = g.yards[i],
      p = g.players[i];
    if (y.party > 0) {
      const guests = g.people.filter(
        (n) => n.i !== 4 && dist(n, point(h, 0, -8)) < 7,
      ).length;
      if (t % 4 === 0) {
        account(p, guests * 4);
        p.rep = Math.min(100, p.rep + guests * 0.5);
      }
    }
    if (t % 21 === 0) {
      const n = Math.floor(random(g) * 35);
      if (!y.water && !own(g, i, "irrigation")) y.grass[n] = 1;
      if (!y.water && random(g) < 0.22)
        spawn(g, "leaves", atTile(h, n), i, { expires: g.time + 150 });
      if (own(g, i, "stand")) account(p, 12);
      if (y.watch <= 0) y.grudge = -1;
    }
    if (t % 5 === 0 && y.water) y.dry = Math.max(0, y.dry - 3);
    if (t % 60 === 0 && g.items.filter((o) => o.k === "scrap").length < 6)
      spawn(g, "scrap", point(h, 11.55, -7));
  }
  scores(g);
}
export function tick(g, moves = [], dt = DT) {
  if (g.ended) return;
  let old = g.time;
  g.time += dt;
  const days = g.mode === 1 ? 2 : Math.max(1, Math.round(g.minutes / 6)),
    length = g.minutes ? duration(g) / days : 360;
  const clock = 8 + (24 * g.time) / length;
  g.hour = clock % 24;
  g.day = Math.floor(clock / 24);
  if (g.time >= g.nextEvent) nextEvent(g);
  if (g.event >= 0 && g.time >= g.until) {
    if (g.event === 3) judge(g, true);
    g.event = -1;
  }
  for (let y of g.yards)
    for (let k of [
      "power",
      "water",
      "party",
      "lock",
      "remote",
      "trap",
      "watch",
      "alert",
    ])
      if (y[k] > 0) y[k] = Math.max(0, y[k] - dt);
  rebuild(g);
  for (let p of g.players)
    step(g, p, normalize(p.bot ? brain(g, p) : moves[p.i] || {}), dt);
  for (const p of g.players) {
    if (p.by >= 0) {
      const q = g.players[p.by];
      Object.assign(p, ahead(q, 0.62), { level: q.level, y: q.y + 1.45 });
    }
  }
  for (const o of g.items) physics(g, o, dt);
  if (g.items.some((o) => o.gone)) g.items = g.items.filter((o) => !o.gone);
  for (const n of g.people) patrol(g, n, dt);
  if (Math.floor(g.time) > Math.floor(old)) second(g);
  if (g.time + 0.00001 >= inspectionTime(g) && g.mode !== 6) judge(g);
  if (g.minutes && g.time + 0.00001 >= duration(g)) finish(g);
}
export function seat(g, i, who) {
  const p = g.players[i];
  p.bot = !who;
  if (who)
    Object.assign(
      p,
      profile(
        who.name === "Neighbor" ? { ...who, name: "Neighbor " + (i + 1) } : who,
      ),
    );
  else p.name = folks[p.trait] + " AI";
}
