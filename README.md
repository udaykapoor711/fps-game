# Voidline

A sci-fi first-person arena shooter that runs in the browser. Up to 12 pilots per room, peer-to-peer, on a 128 m station deck with hangars, container yards and raised walkways. Pick one of four suits: Vanguard, Scout, Engineer or Marksman.

## Play
Open the site, pick a name, then:
- **Create room**: you get a five-letter code and an invite link. You choose the match length (5, 10, 15 minutes or custom) and start the match.
- **Join**: enter a friend's code, or open their invite link.
- **Practice**: solo against drones.

Controls: WASD move, mouse aim, left click fire, right click to aim or scope (tap to stay aimed, or hold), E to aim, Ctrl+click or a trackpad pinch to aim on a laptop, double click to scope with the sniper, Space jump, C crouch, Z prone, R reload, 1 to 5 or wheel or Q to switch weapons, Tab scoreboard.

On a phone or tablet: hold it sideways (landscape). The first tap goes full screen where the browser allows it; on iPhone, use Share, then Add to Home Screen, for a full screen app. A floating stick under the left thumb moves you, dragging on the right looks, a big Fire button sits under the right thumb with a second one on the left, Aim, Jump, Crouch, Prone, Reload, Frag and Smoke are arranged around the right thumb, and weapon tabs run along the bottom. Look speed, look speed when aiming, button size and the left Fire button can be changed in Settings. Details in [docs/TESTING.md](docs/TESTING.md).

## How multiplayer works
Rooms are peer-to-peer over WebRTC using PeerJS and its free public broker. The room creator's browser hosts the match, so the creator must keep their tab open. Some strict networks block peer-to-peer connections.

## Deploy
It is a static site with no build step. On Vercel: New Project, import this repository, Framework preset "Other", Deploy.
Locally: `npx serve .` or any static file server.

## Libraries
three.js r128 (MIT) and PeerJS 1.5.4 (MIT), in `vendor/`.

## Tests
Headless tests run the real page in jsdom with a stub renderer and a mock PeerJS broker:
`cd tests && npm install && npm test`. They check movement, recoil, sights, reload, pooling, settings, key rebinding, graphics presets, volume, the mini map, damage direction, rooms, hits, kills, assists, grenades, match flow and errors. The network suite checks ping, host hit checks against forged claims, walls and lag compensation, teleport and speed flags, movement smoothing, reconnects, team deathmatch and the host leaving. The bot suite checks the navigation grid, paths onto the deck, difficulty levels, reaction time, reloads, hearing, hunting, cover, flanking and that drones never get stuck. The audio suite checks positioned sounds, the listener following your view, layered gunfire with room echo, duller distant shots, footsteps and the station ambience. The visual suite checks first-person hands, the reload hand, bullet marks on surfaces, blast scorches, ejected casings and that the station details never block play. The performance suite checks merged station geometry, that hits still land where walls are drawn, shadow settings per preset, contact shadows, planet detail and automatic resolution. The mobile suite checks touch mode, the landscape message, the stick, look drag, every touch button and the button layout at phone sizes. The round2 suite checks the suits, the bigger map and its cover, every way to aim on a trackpad or mouse, and the footsteps. They do not render pixels, so visuals and frame rate still need a real browser. Results, download size and a checklist for Chrome, Edge, Firefox and Safari are in [docs/TESTING.md](docs/TESTING.md).
