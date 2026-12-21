export const clamp = (n, a, b) => Math.max(a, Math.min(b, n)),
  dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z),
  money = (n) => "$" + Math.round(n).toLocaleString("en-US");
export const colors = ["#22cbb2", "#ff8250", "#8fa8ff", "#f4699d"];
export const streets = [
  "Clover Court",
  "Peach Place",
  "Bluebell Bend",
  "Rose Row",
];
export const folks = ["Greg", "Dale", "Susan", "Earl", "Chad", "Gary"];
export const traits = [
  "Lawn perfectionist",
  "Backyard engineer",
  "HOA watchdog",
  "Early bird",
  "Party king",
  "Prankster",
];
export const shirts = [
  "129f89",
  "ff7945",
  "577ae0",
  "d74478",
  "feb63e",
  "66508f",
  "558644",
  "f9eed1",
];
export const hats = [
  "Ball cap",
  "Bare head",
  "Bucket hat",
  "Cowboy",
  "Hard hat",
  "Crown",
];
export const modes = [
  [
    "Neighborhood Wars",
    30,
    "Earn the most points across four inspections to win the Golden Flamingo.",
  ],
  [
    "Weekend Warriors",
    15,
    "Two days of frantic renovations. Sunday’s inspection is worth double.",
  ],
  [
    "HOA From Hell",
    20,
    "Six inspections. Stay above the rising standards to avoid fines.",
  ],
  [
    "Property Tycoon",
    45,
    "Grow your net worth with cash, construction and equipment.",
  ],
  [
    "Prank Wars",
    15,
    "Score with unwitnessed pranks. Targeting the same lot repeatedly pays less.",
  ],
  [
    "Family Matters",
    30,
    "Team up across the street. Mint and blue face orange and pink.",
  ],
  [
    "Sandbox",
    0,
    "Unlimited spending, no deadline. Try every tool, build and prank.",
  ],
  [
    "Neighborhood Life",
    0,
    "A continuing neighborhood with daily inspections. Autosaves on the host’s device.",
  ],
];
export const ratings = [
  "Curb appeal",
  "Property value",
  "Cleanliness",
  "Entertainment",
  "Reputation",
  "Creativity",
];
// Label, price, carry weight, footprint, score category, points, use.
export const catalog = {
  deck: ["Cedar deck", 150, 5, 4, 1, 14, "Take support"],
  patio: ["Stone patio", 115, 5, 3.5, 1, 11],
  shed: ["Tool shed", 310, 6, 3, 1, 22, "Lock door"],
  pool: ["Swimming pool", 350, 7, 4.6, 3, 26, "Drain pool"],
  gazebo: ["Gazebo", 255, 6, 3, 3, 19],
  garden: ["Vegetable patch", 85, 4, 2.8, 0, 10, "Harvest"],
  wall: ["Retaining wall", 55, 4, 2.6, 1, 6],
  treehouse: ["Treehouse", 300, 7, 3.2, 3, 22, "Climb"],
  lights: ["String lights", 90, 3, 2.6, 5, 12, "Switch lights"],
  kitchen: ["Outdoor kitchen", 225, 5, 2.4, 3, 17, "Host BBQ"],
  court: ["Basketball court", 230, 6, 4, 3, 18, "Shoot hoops"],
  fence: ["Picket fence", 45, 3, 2.4, 0, 6],
  garage: ["Workshop garage", 390, 7, 4.5, 1, 30, "Tune vehicle"],
  tunnel: ["Tunnel hatch", 175, 4, 1.6, 5, 14, "Enter tunnel"],
  irrigation: ["Irrigation", 145, 4, 2, 0, 14, "Run water"],
  ramp: ["Stunt ramp", 95, 4, 2.6, 5, 10, "Launch"],
  flowers: ["Marigolds", 32, 1, 1.25, 0, 6],
  bush: ["Topiary", 60, 2, 1.3, 0, 9],
  flamingo: ["Pink flamingo", 45, 1, 0.85, 5, 8, "Spin"],
  duck: ["Rubber duck", 12, 1, 0.6, 5, 3, "Squeak"],
  float: ["Inflatable", 78, 2, 1.3, 5, 9, "Launch"],
  grill: ["Gas grill", 120, 3, 1.6, 3, 11, "Host BBQ"],
  chair: ["Lawn chair", 30, 1, 1.1, 3, 4, "Rest"],
  gnome: ["Lawn gnome", 26, 1, 0.75, 5, 5],
  trampoline: ["Trampoline", 135, 4, 2.8, 3, 11, "Bounce"],
  flag: ["Flagpole", 55, 3, 1, 5, 6, "Swap flag"],
  stand: ["Lemonade stand", 110, 4, 2, 3, 8, "Sell drinks"],
  coop: ["Chicken coop", 145, 4, 1.8, 5, 10, "Release hens"],
  paint: ["House paint", 65, 1, 0.7, 5, 0, "Paint house"],
  mower: ["Lawnmower", 170, 3, 1.5, 1, 5, "Ride"],
  truck: ["Pickup truck", 490, 7, 2.7, 1, 12, "Drive"],
  tractor: ["Tractor", 450, 6, 2.35, 1, 15, "Drive"],
  cart: ["Shopping cart", 50, 2, 1.2, 5, 2, "Ride"],
  barrow: ["Wheelbarrow", 65, 2, 1.35, 1, 4, "Push"],
  hose: ["Garden hose", 40, 1, 0.9, 0, 2, "Spray"],
  sprinkler: ["Sprinkler", 58, 1, 1, 0, 4, "Spray"],
  cord: ["Extension cord", 26, 1, 0.86, 1, 1, "Hook up"],
  ladder: ["Ladder", 75, 2, 1.1, 1, 4, "Climb"],
  blower: ["Leaf blower", 95, 1, 0.9, 2, 4, "Blow"],
  washer: ["Pressure washer", 100, 2, 1, 2, 4, "Clean"],
  drill: ["Power drill", 100, 1, 0.8, 1, 4, "Fit drill"],
  fertilizer: ["Fertilizer", 24, 1, 0.86, 0, 0, "Spread"],
  can: ["Garbage can", 40, 2, 1.1, 2, 3, "Hide"],
  clock: ["Alarm clock", 36, 1, 0.7, 5, 1, "Set alarm"],
  sofa: ["Sofa", 4 * 35, 4, 2.3, 1, 10, "Rest"],
  tv: ["Television", 110, 2, 1.5, 3, 7, "Play music"],
  table: ["Coffee table", 55, 2, 1.6, 1, 5],
  bed: ["Bed", 120, 4, 2.3, 1, 9, "Sleep"],
  tub: ["Hot tub", 295, 6, 3, 3, 23, "Soak"],
  lock: ["Padlock", 25, 1, 1, 2, 2, "Seal garage"],
  lamp: ["Motion light", 75, 2, 1, 2, 4],
  camera: ["Doorbell camera", 150, 1, 0.8, 2, 7, "Review tape"],
  dog: ["Guard dog", 250, 2, 1.2, 2, 9, "Pet dog"],
  alarm: ["Alarm system", 340, 2, 1, 2, 12, "Reset alarm"],
  sentry: ["Security sprinkler", 425, 2, 1.1, 2, 15, "Test spray"],
  tall: ["High fence", 115, 5, 2.8, 1, 8],
  trash: ["Trash bag", 0, 1, 0.85, -1, 0, "Collect"],
  scrap: ["Salvage", 0, 1, 1, -1, 0, "Collect"],
  box: ["Delivery", 0, 2, 1, -1, 0, "Deliver"],
  leaves: ["Leaf pile", 0, 1, 1.4, -1, 0, "Rake"],
  kit: ["Building kit", 0, 2, 1.4, -1, 0, "Assemble"],
  wheel: ["Spare wheel", 35, 1, 0.85, 1, 1, "Fit wheel"],
  chicken: ["Runaway hen", 0, 1, 0.7, -1, 0, "Catch"],
};
export const shops = [
  [
    "Projects",
    "deck patio shed pool gazebo garden wall treehouse lights kitchen court fence garage tunnel irrigation ramp tall",
  ],
  [
    "Yard",
    "flowers bush flamingo duck float grill chair gnome trampoline flag stand coop paint tub",
  ],
  [
    "Tools",
    "mower tractor cart barrow hose sprinkler cord ladder blower washer drill fertilizer can clock wheel",
  ],
  ["Security", "lock lamp camera dog alarm sentry"],
  ["Home", "sofa tv table bed truck"],
];
export const projects = shops[0][1].split(" ");
export const rides = {
  truck: 10,
  tractor: 7,
  mower: 5.9,
  barrow: 5.5,
  cart: 7,
};
export const security = shops[3][1].split(" ");
export const pranks = [
  ["Mailbox shuffle", 0, "Redirect the next delivery to your driveway", "mail"],
  ["Mud bath", 15, "Flood their basement and stain the siding", "flood"],
  ["Super seed", 25, "Regrow the entire lawn", "seed"],
  [
    "Borrow a wheel",
    0,
    "Disable a parked mower or truck and take its wheel",
    "wheel",
  ],
  ["Bucket of pink", 30, "Repaint the house bubblegum pink", "pink"],
  ["Duck invasion", 20, "Fill the property with squeaky visitors", "ducks"],
  ["Midnight alarm", 15, "Wake a sleeper and draw witnesses", "noise"],
  ["Cut power", 0, "Black out electronic security for 45 seconds", "power"],
  ["BBQ shower", 10, "Run the sprinklers and end a party", "party"],
  ["Hen escape", 25, "Send a flock through the yard", "hens"],
  ["Unplug pool", 0, "Drain a pool or hot tub", "drain"],
  [
    "Blame a rival",
    0,
    "Plant a different neighbor’s tool as evidence",
    "frame",
  ],
  ["Swap the flag", 10, "Put your colors on their flagpole", "flag"],
  ["Unbolt a deck", 0, "Take a support and damage the deck", "deck"],
  ["Siphon water", 15, "Use their tap to fill your pool", "water"],
  [
    "Swap garage remote",
    20,
    "Open their locked garage for 45 seconds",
    "remote",
  ],
];
export const events = [
  ["Garbage day", "Collect trash and leaves for double pay."],
  [
    "Thunderstorm",
    "Soggy basements and slippery turns. Tools make less noise.",
  ],
  ["Yard sale", "Tools and decorations are half price."],
  ["Surprise inspection", "A bonus round of judging is coming."],
  ["Blackout", "All electronic security is offline."],
  ["Block BBQ", "Start a party for extra income and guests."],
  ["Heat wave", "Water the grass to stop it going brown."],
  ["Loose dog", "A runaway dog is digging up lawns."],
  ["Snow squall", "Roads turn icy. Clear snow with a leaf blower."],
  ["Free furniture", "Race to the park for a free hot tub."],
];
export const jobs = [
  ["Mow the lawn", "Finish 12 more patches", 95],
  ["Sanitation crew", "Collect three piles of trash, leaves or scrap", 110],
  ["Courier", "Take a package from Quick Stop to any mailbox", 180],
  ["Handyman", "Use the workshop or repair a broken object", 105],
  ["Garden club", "Harvest a vegetable patch", 135],
  ["Backyard bash", "Start a barbecue", 145],
  ["Builder", "Finish one new construction project", 175],
  ["Good neighbor", "Mow four patches on a rival lawn", 125],
  ["Upcycler", "Sell an object at the salvage yard", 95],
];
export const landmarks = [
  ["Hardware", -44, 0],
  ["Quick Stop", 44, 0],
  ["Salvage", 39, 37],
  ["Park", 0, -37],
  ["Construction", -37, 37],
  ["Pond", 0, 37],
];
export const fmtTime = (n) =>
  Math.floor(n / 60) +
  ":" +
  String(Math.max(0, Math.floor(n % 60))).padStart(2, "0");
export const road = (x, z) => ({ x, z });
export const lots = Array.from({ length: 4 }, (_, i) => ({
  i,
  x: i % 2 ? 18 : -18,
  z: i < 2 ? -18 : 18,
  s: i % 2 ? 1 : -1,
  f: i < 2 ? 1 : -1,
}));
export const point = (h, u, v) => ({ x: h.x + u * h.s, z: h.z + v * h.f });
export const local = (h, p) => [(p.x - h.x) * h.s, (p.z - h.z) * h.f];
export const parcel = (p) =>
  lots.find((h) => Math.abs(h.x - p.x) < 14 && Math.abs(h.z - p.z) < 14);
export const indoor = (h, p) => {
  let [u, v] = local(h, p);
  return Math.abs(u) < 10 && v > -5 && v < 3;
};
export const mail = (h) => point(h, 3, 12.9);
export const light = (g, i) => g.event !== 4 && g.yards[i].power <= 0;
export const night = (g) => g.hour >= 20 || g.hour < 6;
export function random(g) {
  g.seed = (Math.imul(g.seed, 1664525) + 1013904223) >>> 0;
  return g.seed / 4294967296;
}
export const costs = (g, k, p) =>
  Math.ceil(
    catalog[k][1] *
      (g.mode === 6
        ? 0
        : g.event === 2
          ? 0.5
          : p && dist(p, road(-44, 0)) < 7
            ? 0.75
            : 1),
  );
export const teams = (g, i, j) => i === j || (g.mode === 5 && i % 2 === j % 2);
export const count = (g) => (g.mode === 2 ? 6 : g.mode === 1 ? 2 : 4);
export const cleanName = (s) =>
  String(s || "Neighbor")
    .replace(/[^\p{L}\p{N} _.-]/gu, "")
    .trim()
    .slice(0, 15) || "Neighbor";
export const profile = (o = {}) => ({
  name: cleanName(o?.name),
  shirt: clamp(o?.shirt | 0, 0, 7),
  hat: clamp(o?.hat | 0, 0, 5),
  skin: clamp(o?.skin | 0, 0, 3),
  hair: clamp(o?.hair | 0, 0, 4),
  stache: o?.stache !== false,
});
