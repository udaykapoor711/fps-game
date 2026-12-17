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
| mobile | 31 | touch mode, phone-detected landscape message, full screen, move stick, look drag, every button, two thumbs at once, pause, portrait pause, button layout at 8 screen sizes |

Total: 249 checks.

The net suite depends on real timers. Its reconnect check used to look once, 0.3 s after the drop, and could miss the message when the test reconnected faster than that; it now watches for the message during that time.

## Download size

| File | Size | Compressed (gzip) |
|---|---|---|
| index.html | 158 KB | 55 KB |
| vendor/three.min.js (r128) | 603 KB | 149 KB |
| vendor/peerjs.min.js (1.5.4) | 93 KB | 25 KB |
| Total | 854 KB | about 229 KB |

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

## Phones and tablets (phase 9)

Touch mode turns on when the screen has no mouse hover and a coarse pointer (most phones and tablets). Add `?touch=1` to the address to try it on a computer with touch emulation, or `?touch=0` to force mouse and keyboard.

What changes in touch mode:
- Held upright, the game shows "Phone detected. Turn your phone sideways to landscape mode to play" and pauses a running match. The start menu also says to play in landscape.
- Starting a match asks for full screen and a landscape lock instead of mouse capture.
- Left thumb: a stick appears where you touch; push fully forward to sprint. Right thumb: drag to look; the Fire button can also be dragged to aim while shooting.
- Buttons: Fire, Aim (tap in and out; hold with the sniper to steady), Reload, Jump, Crouch, Prone, Frag (throws and goes back to your weapon), Switch, Pause and Score (hold).
- Graphics start on Low and without antialiasing. A saved choice still wins.

The button positions were checked by arithmetic at 568x320, 640x360, 667x375, 740x360, 844x390, 915x412, 1024x768 and 1180x820: all fit, none overlap, none sit in the move area or under the top bar. Nothing was rendered, so this still needs a real phone.

### Real phone checklist

1. Open the deployed page on an iPhone (Safari) and an Android phone (Chrome), upright: the phone-detected message shows.
2. Turn sideways: the menu fits and scrolls; Start practice goes full screen on Android. iPhone Safari does not allow full screen for pages; adding the page to the Home Screen gives a full screen app instead.
3. Move, look, fire while dragging, aim, sniper steady, jump, crouch, prone, reload, switch, frag, scoreboard and pause all respond, and two thumbs work at once.
4. Turn upright mid match: the game pauses; turn back and tap to resume.
5. With Show performance on, note FPS on Low and Medium. Auto resolution should keep it near 30 or above on a mid-range phone.
6. Join a room from a phone and a computer together.
7. Check that nothing important is hidden by a notch or rounded corners.
