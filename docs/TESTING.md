# Testing Voidline

## Automated tests (run on every phase)

`cd tests && npm install && npm test` runs the real `index.html` in jsdom (Node 22, jsdom 24.1.3) with a stub WebGL renderer, a stub Web Audio context and a mock PeerJS broker that links several pages in one process.

Latest run on the `upgrade` branch, all passing:

| Suite | Checks | What it covers |
|---|---|---|
| feel | 18 | movement, acceleration, recoil, sights, reload, effect pooling |
| hud | 40 | menus, settings, key rebinding, graphics presets, volume, mini map, damage direction |
| multiplayer | 40 | rooms by code, joining, hits, kills, assists, grenades, revive, match flow |
| net | 35 | ping, host hit checks against forged claims, walls, lag compensation, teleport and speed flags, smooth remote movement, reconnect, team deathmatch, host leaving |
| bots | 31 | navigation grid, paths, difficulty, reaction time, reloads, hearing, cover, flanking, never stuck |
| audio | 15 | positioned sound, listener following the view, layered gunfire, room echo, footsteps, ambience |
| visual | 15 | first-person hands, reload hand, bullet marks, scorches, casings, station details never blocking play |
| perf | 24 | merged geometry, hits landing where walls are drawn, shadows per preset, contact shadows, planet detail, automatic resolution |

Total: 218 checks.

The net suite depends on real timers. In one of about ten runs during phase 7 a single timing check failed and then passed on every rerun, so a lone failure there should be rerun before it is treated as a bug.

## Download size

| File | Size | Compressed (gzip) |
|---|---|---|
| index.html | 148 KB | 51 KB |
| vendor/three.min.js (r128) | 603 KB | 149 KB |
| vendor/peerjs.min.js (1.5.4) | 93 KB | 25 KB |
| Total | 844 KB | about 225 KB |

There are no image, model or audio files: textures and sounds are generated in the browser at start.

## Draw calls (counted in the test page)

A practice round with three bots drew about 311 objects before phase 7 and about 155 after. On Medium, 16 objects cast sun shadows and the shadow map is drawn once, instead of 181 objects every frame.

## What these tests cannot measure

- Frame rate and frame time. This environment has no GPU and no real browser, so the 60 FPS laptop and 30 FPS low-end targets are not measured. Use the Show performance switch in settings during play to read FPS, frame time, draw calls and resolution.
- How it looks: lighting, shadows, materials, the planet, effects.
- How it sounds through real speakers or headphones.
- Pointer lock, fullscreen and audio start rules in each real browser.
- Real network conditions between two homes. PeerJS uses its free public signalling server and public STUN; some strict networks (some offices, schools, mobile carriers) block direct peer connections, and there is no relay (TURN) server.

## Browser checklist

Run each of these in Chrome, Edge, Firefox and Safari (desktop), on the deployed page, with Show performance turned on.

1. The menu loads with no errors in the developer console.
2. Practice: click to play, the mouse is captured, Escape releases it and opens the pause menu.
3. Move, sprint, jump, crouch, go prone, reload, swap weapons, aim, throw a frag and a smoke.
4. Shots leave marks on walls, casings bounce, grenades scorch the deck.
5. Sound starts after the first click; gunfire behind you sounds behind you (use headphones).
6. Bots on Easy, Normal and Hard: they hunt, take cover and flank.
7. Graphics Low, Medium and High: each changes sharpness and shadows; note the FPS for each.
8. Auto resolution: on a weak laptop the resolution figure in the performance line drops during heavy fights and returns afterwards.
9. Two browsers or two computers: create a room, join by code and by link, play free for all and team deathmatch, check the ping figure, close the host tab and confirm the other player is told the room ended.
10. Leave the tab for a minute and come back: the game keeps working and the frame rate recovers.

Known browser differences handled in code:
- Firefox has no listener position parameters in Web Audio; the code falls back to the older listener calls.
- Safari only starts audio after a click; audio starts on the first click to play.
- `requestPointerLock` returns a promise in some browsers and nothing in others; both are handled, and a message shows if the mouse cannot be captured.
