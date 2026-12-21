import { catalog } from "./data.js";
import { rebuild } from "./world.js";

// Self-contained snapshots allow dropping frames on congested connections.
const fields = [
  "id",
  "k",
  "x",
  "z",
  "a",
  "owner",
  "y",
  "life",
  "user",
  "level",
  "active",
  "cool",
  "tint",
  "build",
  "empty",
  "vy",
  "house",
];
const defaults = [
  0,
  null,
  0,
  0,
  0,
  -1,
  0,
  100,
  -1,
  0,
  0,
  0,
  0,
  "",
  false,
  0,
  -1,
];
const rnd = (n) => (typeof n === "number" ? Math.round(n * 100) / 100 : n);
export function pack(g) {
  const { blocks, seed, serial, history, players, items, people, ...meta } = g;
  return JSON.stringify(
    {
      ...meta,
      history: history.slice(-1),
      players: players.map(({ ai, ...p }) => p),
      people: people.map(({ goal, way, ...n }) => n),
      items: items.map((o) => {
        const row = fields.map((k, i) => rnd(o[k] ?? defaults[i]));
        while (row.length > 5 && row.at(-1) === defaults[row.length - 1])
          row.pop();
        return row;
      }),
    },
    (k, v) => rnd(v),
  );
}
export function unpack(value) {
  if (typeof value !== "string" || value.length > 120000) throw Error();
  const g = JSON.parse(value);
  if (g.version !== 2 || g.players.length !== 4 || g.items.length > 260)
    throw Error("Bad game version");
  g.items = g.items.map((row) => {
    if (!Object.hasOwn(catalog, row[1])) throw Error();
    const o = {};
    for (let i = 0; i < fields.length; i++)
      o[fields[i]] = row[i] ?? defaults[i];
    return o;
  });
  rebuild(g);
  return g;
}
export function encodeSave(g) {
  const { blocks, ...state } = g;
  return JSON.stringify(state);
}
export function decodeSave(str) {
  const g = JSON.parse(str);
  if (
    !g ||
    g.version !== 2 ||
    g.ended ||
    g.players?.length !== 4 ||
    g.yards?.length !== 4 ||
    !Array.isArray(g.items)
  )
    return null;
  rebuild(g);
  return g;
}
