# Voidline upgrade plan

## What exists today
- One static page: `index.html` (HTML, CSS and the game script), `vendor/three.min.js` (three.js r128), `vendor/peerjs.min.js` (PeerJS 1.5.4). No build step, deployed on Vercel.
- Rendering: three.js WebGL, procedural canvas textures, one shadowed sun light, four point lights, procedural planet, starfield and station props.
- Physics: hand-written AABB collision with step-up, gravity, stances (stand, crouch, prone), jump pads.
- Weapons: hitscan rifle and sniper, melee blade, frag and smoke grenades with simple physics.
- Multiplayer: PeerJS star. The room creator's browser relays everyone's state (full JSON "presence" every 50 ms). Match clock and match state come from the host. Each shooter decides its own hits and tells the victim.
- Practice: three bots that wander to random points and shoot with a dice roll.

## Problems found
1. **Hits are trusted without checks.** The shooter decides the hit and the victim accepts up to 250 damage. A modified client can kill anyone.
2. **Remote players snap and jitter.** Positions are smoothed toward the newest packet with no timestamps or buffer, so uneven packet timing shows as stutter.
3. **Recoil never recovers.** Every shot adds to camera pitch permanently, so aim climbs during spray.
4. **Grenade explosions cause a frame hitch.** Each blast adds a new PointLight, which makes three.js recompile every lit material.
5. **Allocation churn.** Each tracer and spark makes and disposes a new material; long fights create garbage-collection pauses.
6. **Shadows re-render every frame** for a scene that is almost all static.
7. **About 120 separate meshes** for the map, one draw call each.
8. **Fixed pixel ratio up to 2** with antialiasing, heavy on laptop GPUs; no quality settings.
9. **No settings**: sensitivity, FOV, volume, key bindings and graphics are fixed.
10. **Host leaving ends the room**; a dropped connection is not retried.
11. **Bots** have no navigation, no cover use and no difficulty levels.
12. **Audio** is not positional; no footsteps or ambience.

## Hosting constraint
Vercel serves static files only, with no long-running WebSocket server. A true dedicated server is therefore not possible on Vercel alone.
- **Chosen now:** the room host's browser becomes the authority. It validates hits against rewound player positions (lag compensation), rejects impossible movement, applies damage and announces kills. Clients predict their own movement and interpolate others from a timestamped buffer.
- **Optional later:** a small Node WebSocket server in `server/` that anyone can deploy on Render, Railway or Fly. It would add public matchmaking and a neutral authority. Public matchmaking is not possible without such a server, so it is not shown in the game until a server exists.

## Phases (each tested before the next)
1. **Core feel:** acceleration and friction, sprint, smooth stance changes, landing, recoil with recovery, weapon sway, aim-down-sights for the rifle, reload animation, fix the explosion hitch and effect churn.
2. **HUD and settings:** mini-map, connection indicator, settings panel (sensitivity, FOV, invert Y, graphics preset, volume, fullscreen, key rebinding), all saved in the browser.
3. **Multiplayer:** host-authoritative hits with lag compensation, timestamped interpolation, movement checks, ping display, team deathmatch, automatic reconnection.
4. **Bots:** grid navigation, cover points, engage, take cover, reload and flank, three difficulty levels, walk animation.
5. **Audio:** positional (HRTF) sounds, footsteps, layered weapon sounds, reload stages, station ambience. All synthesized, so no licensing.
6. **Visuals:** first-person hands, better character models, muzzle flash, impact sparks and marks, dust particles, industrial details (pipes, catwalks, railings), static shadows baked once.
7. **Performance:** merged static geometry, instancing, pooled effects, dynamic resolution, planet level of detail, FPS and memory overlay.
8. **Testing:** automated jsdom tests for gameplay and networking, measured download size and script cost, and a manual checklist for Chrome, Edge, Firefox and Safari.
9. **Mobile (landscape):** touch controls (move stick, drag to look, fire, aim, jump, crouch and prone, reload, weapon switch, grenade), a rotate-your-phone prompt in portrait, fullscreen on tap, no pointer lock on touch, lighter graphics by default on phones.

## Progress
- Phase 1 done: `fff218b`. Phase 2 done: `e428858`. Phase 3 done: `9cf0763`. Phase 4 done (bots, plus smoother remote movement timed by the sender's clock). Phase 5 done (positioned sound, layered weapons with room echo, footsteps, station ambience). Phase 6 done (gloved hands, bullet marks, scorches, casings, pipes, catwalks, railings, signs, vents, figure armour; checked by tests, not yet seen rendered here). Phase 7 done (static station pieces merged by look: about 311 drawn objects down to about 155 in a practice round; Medium draws station shadows once and gives pilots soft contact shadows, High keeps live shadows; Auto resolution lowers render resolution in 10% steps, never below 60%, when play runs under about 50 FPS and gives it back after 4 quick seconds; simpler planet on Low. Real frame rates are not measured here, because this environment has no GPU). Phase 8 done: test results, download size and the browser checklist are in `docs/TESTING.md`. Phase 9 done: touch controls for phones and tablets in landscape, a phone-detected message asking to turn to landscape, full screen on start, Low graphics by default on phones; checked by tests at phone sizes, not yet on a real phone.

## Known limits after phase 3
- The host is trusted. It checks everyone else's hits, but a modified host browser could still cheat.
- If the host leaves or crashes, the room ends after 20 seconds; there is no host migration.
- Public matchmaking needs a server and is not shown in the game.
- Your own movement is predicted locally and never corrected by the host; the host only flags impossible jumps and speeds and refuses hits from flagged players.

## Files
- `index.html`: most changes (the game is one file; it stays one file unless it becomes hard to manage).
- `docs/UPGRADE_PLAN.md`: this plan. `docs/TESTING.md`: test results and the browser checklist.
- `server/` (optional, later): Node WebSocket server for public matchmaking.

## Assets and licences
All models, textures and sounds are generated in code, so the download stays small (about 0.7 MB, mostly three.js) and there is nothing to license. If outside assets are added later, only CC0 assets will be used and credited in `CREDITS.md`.
