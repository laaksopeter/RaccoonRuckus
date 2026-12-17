# Raccoon Ruckus

**Grab what you can. Drag the rest.**

[Play on GitHub Pages](https://laaksopeter.github.io/RaccoonRuckus/)

A 3D browser game for one to four people. Loot the neighborhood, ride a shopping cart, dodge the dog and bring your haul back to your own colored dumpster. Gold sparkles mark items worth at least $150. Your first night is a good time to try Classic Heist or The Big Score on Cozy.

## Play together

1. Use a modern browser with WebGL 2 and hardware acceleration. Each person plays on their own device.
2. One person selects **Play online**, sets their name and chooses **Host a room**.
3. Choose **Invite** to copy the private link. Friends can also type the seven-character code under **Play online**. Each guest sets a name and chooses **Join room**.
4. Wait until everyone's names appear, then choose **Start heist**. Bots play in open seats. The host selects **Rematch** or **Change game** after each round.
5. Keep the host tab active and the device awake. The game runs on the host's device. Leaving as host closes the room. A guest can rejoin in the original tab with the same code while the room still exists. A bot covers a disconnected seat.

If room codes are unavailable, the host can select **Direct pairing** or **Pair**. Create a separate invite for each guest. Send the private link, have that guest select **Make my reply** and send the reply back, then paste it under **Their reply** and select **Connect**. The guest should leave their tab open. To add someone else, return to **Pair** in the room. Expired invitations require a new exchange.

Rooms use PeerJS signaling and WebRTC data channels. Direct pairing exchanges the connection descriptions manually. Both methods depend on network routing and browser ICE support. Restrictive networks can block both methods. Invites and replies may expose network addresses. Only share them privately with people you trust. Room codes are possession-based, with no accounts or password recovery. There is no voice chat or public matchmaking. Local progress belongs to the browser profile and can be lost when site data is cleared.

## Controls

| Action | Keyboard | Standard gamepad |
| --- | --- | --- |
| Move | WASD or arrows | Left stick |
| Sprint / sneak | Shift / V | Right / left trigger |
| Grab, drop, wiggle free or tag | E | X |
| Ride, interact, help lift or rescue | F | Y |
| Throw | Q | Left bumper |
| Jump or vault | Space | A |
| Dash or tackle | C | B |
| Sniff for loot | R | Right bumper |
| Call for help | X | Select |
| Play dead | Z | Left stick click |
| Set a guard trap | T | Right stick click |
| Rotate / zoom | J and L / scroll wheel | Right stick to rotate |
| Menu | Escape | On-screen pause button |

Touch controls appear on touch devices. Drag gently to sneak or all the way to sprint. Landscape orientation gives the controls more room.

## What to play

| Mode | Goal |
| --- | --- |
| Classic Heist | Bank the most cash before dawn. |
| Partners in Crime | Mint and pink compete against orange and blue. Each raccoon banks at its own bin. |
| The Big Score | Bank $3,000 together, including the grand piano. Use F to help the carrier. |
| Shopping Spree | Be the first to deliver your three listed items. |
| Raccoon Royale | Hold the golden gnome at sunrise. Tackle its carrier to knock it loose. |
| Homeowner Havoc | The host guards the houses. Make seven tags or prevent the thieves from banking $2,000. |
| Endless Night | Practice without a deadline. The host can finish from the pause menu. |

Explore eight themed variations of the neighborhood. Select **Play solo → Story challenges** for eight objectives with three stars each. The den has fur colors, hats, decorations, career records and a 60-item collection book.

## Develop and test

Use Node 22 or newer and npm. The lockfile pins the build dependencies.

```sh
npm ci
npm test
npm run build
npm start
```

Open [the local game](http://127.0.0.1:4173/). The build writes static files to `dist/` with relative URLs for project subpaths. Run `npm run build` after edits. The published site serves the contents of `dist/` from the root of the `gh-pages` branch. Keep source and the lockfile on `main`.

```sh
npx playwright install chromium
npm run test:rooms
npm run test:pair
npm run test:visual
```

Run the browser checks individually with ports 4173, 9000 and 3478 available. Set `CHROME` to use an existing Chromium executable. The room tests run real browser data channels over local signaling and a loopback-only STUN responder. Passing these checks does not demonstrate internet connectivity across different routers. Use a home network and a second mobile network for a WAN test.

## Architecture

- `src/game.js` runs a fixed 30 Hz host simulation. It handles movement, inventory, throws, NPCs, match rules and scoring. `src/world.js` builds the seeded map, collision grid and shared navigation fields.
- `src/room.js` handles signaling, admission and connection lifecycle. The host accepts controls and sends independent state frames at 15 Hz. `src/wire.js` encodes dynamic state. Guests predict movement between authoritative snapshots.
- `src/models.js`, `src/scenery.js` and `src/view.js` build the Three.js scene, batch rigid meshes, animate characters and draw labels. The models are generated in code. Audio is synthesized in the browser.
- The app uses lightweight collision and projectile physics. The themed maps reuse a common four-property layout. There is no dedicated match server, server-side inventory, or host migration.

Third-party notices for bundled software and fonts are in [NOTICE.txt](https://laaksopeter.github.io/RaccoonRuckus/NOTICE.txt).
