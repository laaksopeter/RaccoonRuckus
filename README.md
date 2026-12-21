# Neighborhood Wars

[Play on GitHub Pages](https://laaksopeter.github.io/RaccoonRuckus/) · [Play the original Raccoon Ruckus](https://laaksopeter.github.io/RaccoonRuckus/ruckus.html) · [Original game guide](RUCKUS.md)

Four homes, a street full of witnesses and one Golden Flamingo. Win Neighbor of the Year by building the best property on the block. A rival can ruin the next inspection, but earlier points stay banked.

## Your first weekend

1. Choose **Play solo** for three AI neighbors. For family play, choose **Play online → Host a room** and send the link or seven-character code before starting. Set names and outfits before joining. A room with three people gets one AI.
2. Try **Weekend Warriors** for 15 minutes. You have two inspections and the last one counts double. For teams, choose **Family Matters**. Seats 1 and 3 play against 2 and 4.
3. Press **E** to fix your mower, then **E** again to ride. Drive over the tall grass. Park with **E**. Pick up junk, host a barbecue out back or work a shift at Construction.
4. Order a garden in the shop. Follow the arrow to the kit. **F** lifts it, the green preview shows a valid site, and **E** starts construction. Stay still until it finishes.
5. Open the report to review your six ratings and any security incidents. Curb appeal, property value, cleanliness, entertainment, reputation and creativity are each worth up to 100 points. Variety pays more than repeating the same improvement.

## Controls

| Action                                 | Keyboard and mouse              |
| -------------------------------------- | ------------------------------- |
| Move, run, sneak, jump                 | WASD or arrows, Shift, V, Space |
| Use, ride, park, repair, struggle free | E                               |
| Lift, assist, load or unload           | F                               |
| Set down, throw, shove, ask for help   | G, Q, C, X                      |
| Cycle nearby targets                   | Tab                             |
| Shop, pranks, trade, jobs              | B, P, T, N                      |
| Map and waypoints, report, help, menu  | M, R, H, Esc                    |
| Rotate, tilt, zoom and recenter        | Drag, wheel, J / L, K           |

On a phone use the stick, drag the scene to turn and tap **More** for extra actions. See the in-game guide for controller bindings. A browser with WebGL 2 and hardware acceleration works best. Detailed shadows can be disabled in Settings.

## Modes and persistence

| Mode              | How to win                                                    |
| ----------------- | ------------------------------------------------------------- |
| Neighborhood Wars | Highest total across four inspections                         |
| Weekend Warriors  | Two inspections, double points on Sunday                      |
| HOA From Hell     | Meet six increasingly strict targets to avoid penalties       |
| Property Tycoon   | Finish with the highest net worth                             |
| Prank Wars        | Earn points by getting away with mischief                     |
| Family Matters    | Highest combined inspection points in pairs                   |
| Sandbox           | Free purchases and construction with no timer                 |
| Neighborhood Life | Continue across days with recurring inspections and no ending |

One autosave per mode lives in the host browser on this site. Use **Continue** on the same browser to resume alone or host another room. Returning players should join in the same order for their previous lots. The world advances while playing. Clearing site data removes saves. Solo menus pause play. In an online room the host runs the simulation and play continues behind menus. Keep the host tab open and in the foreground. A disconnected guest can return in the same tab with the room code. An AI takes over meanwhile.

Online play uses PeerJS signaling and WebRTC data channels. If signaling is unavailable, use **Direct pairing**. Exchange one invitation and answer per guest privately. Both paths require a working peer connection. Restrictive networks can block it. There is no dedicated server or host migration. Share rooms only with people you trust.

## Develop and verify

Run `npm ci`, `npm run build`, then `npm start`. Open [localhost](http://127.0.0.1:4173/). Source is on `main`. The contents of `dist/`, including `.nojekyll`, are published to `gh-pages`. Fonts, models and browser dependencies ship with the site. See `NOTICE.txt` in the build.

- `npm test` runs both simulation suites.
- `npm run test:block` checks desktop and emulated touch play, saving, four browser clients, rejoining, direct pairing, scoring and rematches. Use Playwright Chromium or set `CHROME` to a Chromium executable.
- `npm run test:rooms` and `npm run test:pair` exercise the original game.
- `neighborhood/` contains the new simulation, renderer, art, menus, controls, saves and snapshot format. `src/room.js` accepts separate input and identity handlers for each game.
