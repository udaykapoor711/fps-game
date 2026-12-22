# Voidline

A first-person shooter that runs in the browser. Up to 12 players per room, peer-to-peer. You are tiny, about the height of a hand, fighting across a real-size open-plan office: rows of wooden desks with monitors, keyboards, papers, pen cups and mesh chairs, wooden cabinets with plants along a pale walkway, olive pillars with wall fans, glass meeting cabins, a dark ceiling with zigzag light strips, and windows onto the city. Chairs, desks, keyboards and cabinets are all places to stand and shoot from. Pick one of four office characters: Manager, Intern, IT tech or Director.

## Play
Open the site, pick a name, then:
- **Create room**: you get a five-letter code and an invite link. You choose the match length (5, 10, 15 minutes or custom) and start the match.
- **Join**: enter a friend's code, or open their invite link.
- **Practice**: solo against three practice bots.

Controls: WASD move, mouse aim, left click fire, right click to aim or scope (tap to stay aimed, or hold), E to aim, Ctrl+click or a trackpad pinch to aim on a laptop, double click to scope with the sniper, Space jump (press again in the air to climb onto the chair, desk or cabinet beside you), C crouch, Z prone, R reload, 1 to 5 or wheel or Q to switch weapons, Tab scoreboard.

On a phone or tablet: hold it sideways (landscape). The first tap goes full screen where the browser allows it; on iPhone, use Share, then Add to Home Screen, for a full screen app. A floating stick under the left thumb moves you, dragging on the right looks, a big Fire button sits under the right thumb with a second one on the left, Aim, Jump, Crouch, Prone, Reload, Frag and Smoke are arranged around the right thumb, and weapon tabs run along the bottom. Look speed, look speed when aiming, button size and the left Fire button can be changed in Settings. Details in [docs/TESTING.md](docs/TESTING.md).

## How multiplayer works
Rooms are peer-to-peer over WebRTC using PeerJS and its free public broker. The room creator's browser hosts the match, so the creator must keep their tab open. Some strict networks block peer-to-peer connections.

## Deploy
It is a static site with no build step. On Vercel: New Project, import this repository, Framework preset "Other", Deploy.
Locally: `npx serve .` or any static file server.

## Libraries and models
three.js r128 with its GLTFLoader and SkeletonUtils (MIT) and PeerJS 1.5.4 (MIT), in `vendor/`.
The office people (Microsoft Rocketbox, MIT licence), their moves (Quaternius) and the rifles (Pichuliru) in `assets/` are free models; see [CREDITS.md](CREDITS.md). They can be turned off in Settings, Graphics, "3D models", and the game falls back to its light built-in figures if they cannot load. The office itself (desks, chairs, monitors, cabinets, plants, pillars, glass cabins, ceiling and lights) is built in code, so it needs no download. Gunfire, gun handling and footsteps are real recordings in the public domain (an AR-15 and a Tikka .30-06 rifle, and Kenney's footsteps on concrete, carpet and wood), in one 160 KB file; see [CREDITS.md](CREDITS.md).

## Tests
Headless tests run the real page in jsdom with a stub renderer and a mock PeerJS broker:
`cd tests && npm install && npm test`. They check movement, recoil, sights, reload, pooling, settings, key rebinding, graphics presets, volume, the mini map, damage direction, rooms, hits, kills, assists, grenades, match flow and errors. The network suite checks ping, host hit checks against forged claims, walls and lag compensation, teleport and speed flags, movement smoothing, reconnects, team deathmatch and the host leaving. The bot suite checks the navigation grid, paths up onto chair seats and desks, difficulty levels, reaction time, reloads, hearing, hunting, cover, flanking and that bots never get stuck. The audio suite checks positioned sounds, the listener following your view, layered gunfire with room echo, duller distant shots, footsteps and the office ambience. The visual suite checks first-person hands, the reload hand, bullet marks on surfaces, blast scorches, ejected casings and that the office details never block play. The performance suite checks merged office geometry, that hits still land where the office is drawn, shadow settings per preset, contact shadows, the ceiling and automatic resolution. The mobile suite checks touch mode, the landscape message, the stick, look drag, every touch button and the button layout at phone sizes. The round2 suite checks the characters, the office's cover, shooting down from a desk, hiding under one, every way to aim on a trackpad or mouse, and the footsteps. The aim suite checks that the auto rifle sight stays clear and shots land under it. The sounds suite checks that the recordings load after the first tap, that every clip starts on its sound and never clips, the right shot for each rifle near, nearby and far off, the sniper's bolt after each shot, both reloads, footsteps that match the surface and never repeat the same take twice running. The models suite checks that the 3D characters and guns load, keep the same fair hit zones in every stance, animate, fall when eliminated, show your character on the menu and when you go down, that every chair can be climbed and every seat leads up to its desk, and that the game still plays if the models can't load. They do not render pixels, so visuals and frame rate still need a real browser. Results, download size and a checklist for Chrome, Edge, Firefox and Safari are in [docs/TESTING.md](docs/TESTING.md).
