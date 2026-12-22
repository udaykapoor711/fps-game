# Testing Voidline

## Automated tests (run on every phase)

`cd tests && npm install && npm test` runs the real `index.html` in jsdom (Node 22, jsdom 24.1.3) with a stub WebGL renderer, a stub Web Audio context and a mock PeerJS broker that links several pages in one process.

Latest run on the `sound` branch (real gun and footstep recordings and a plain home screen, on top of `office4`), all passing:

| Suite | Checks | What it covers |
|---|---|---|
| feel | 18 | movement, acceleration, recoil, sights, reload, effect pooling |
| hud | 41 | menus, settings, key rebinding, graphics presets, volume, mini map, damage direction, health and ammo on a dark backing that reads on a white wall or dark carpet (at least 4.5:1 contrast) |
| multiplayer | 41 | rooms by code, joining, hits, kills, assists, grenades, revive, match flow, a double jump beside a chair landing on its seat, a second one from the seat landing on the desk, and a single jump not reaching either |
| net | 35 | ping, host hit checks against forged claims, walls, lag compensation, teleport and speed flags, smooth remote movement, reconnect, team deathmatch, host leaving |
| bots | 33 | navigation grid on two and a half levels (floor, chair seats, desk tops), desk tops walkable, paths from the walkway up onto a desk through a seat and never in one step from the floor, cover that stays hidden even half a metre off the spot, difficulty, reaction time, reloads, hearing, flanking, never stuck |
| audio | 15 | positioned sound, listener following the view, room echo, footsteps, ambience (with the synthesized sounds that play until the recordings load) |
| visual | 15 | first-person hands, reload hand, bullet marks, scorches, casings, office details (windows, signs, radiators) never blocking play |
| perf | 25 | merged geometry, hits landing where the office is drawn (also through a cabinet), shadows per preset, contact shadows on the floor, mid jump and on a desk top, the dark ceiling with its zigzag light strips drawn as one, automatic resolution |
| mobile | 46 | touch mode, phone-detected landscape message, full screen on first tap, iPhone home screen tip, move stick, look drag, both fire buttons, weapon tabs, every button, aim look speed, button size and left fire settings, two thumbs at once, pause, portrait pause, layout at 10 screen sizes and 3 button sizes, app manifest |
| round2 | 56 | four office characters (Manager, Intern, IT tech, Director) and the bots' own look with the same hit zones, suit choice shared with other players, the full-size office (spawns clear and inside the walls, cabinets, desk legs and glass blocking sight, shooting down from a desk edge, hiding under a desk, no open 100 m lane down the walkway), aim by right click tap or hold, Ctrl+click, sniper double click, E key, trackpad pinch, two finger scroll, footstep variations, reflections, no errors |
| aim | 19 | the auto rifle's name, nothing solid covering the middle of the sight, the red dot exactly on the bullet line, aimed shots landing under the dot (also on a wall), hip shots landing inside the crosshair gap, spread growing while spraying with the crosshair opening to match and settling after, shots following recoil, the sniper keeping its scope |
| models | 45 | the people, the moves and both rifles load (four files, no furniture file any more; the people's pictures load after), every person getting all ten moves on their own skeleton, your character on the menu, the same 11 hit zones with the model's head on the head zone standing, crouching and lying down, idle, run and crouch walk blending, the right gun for the weapon held, every gun pointing the way its owner faces (5 people, both rifles, idle, walk, jog, run, crouch, crouch walk and at rest, turned four ways: 280 cases; before the `office4` fix every third-person gun pointed backwards), opponents falling when eliminated, the real rifle in first person with nothing covering the sight, first-person arms cut from your own character, skinning on, the settings switch, the office: 16 desk rows, 64 keyboards and 64 chair seats, every chair climbable from some side and every seat leading up to its desk, a double jump in open air doing nothing extra, the ceiling and the planter trays on the cabinets, and the game playing on with plain figures if the model files can't load |
| sounds | 18 | the sound file fetched on the menu, a limiter at the end so many shots at once never clip, sound starting on the first tap as phones require, the recordings decoded (through the same decoder kind a browser uses) and every clip cut out (3 auto rifle and 2 sniper takes each beside the shooter, nearby and far off, both reloads, the bolt, dry fire, 5 footsteps on each of three surfaces), every clip starting on its sound within 8 ms and never past full scale, your auto rifle shot starting the instant you fire, the sniper sounding different with its bolt worked about 0.4 s later, other players' shots picking the nearby or far-off recording and playing from where they were fired, at most 12 shot tails ringing in a long burst, both reloads, footsteps matching walkway, carpet and desk top, no take repeated twice running and a different pitch each step, two footfalls on landing |

Total: 407 checks.

### Real 3D renders

The jsdom tests use a stub renderer, so they can't show how the game looks. For the `fix3d`, `office` and `office2` rounds the real `index.html` was also drawn with real WebGL (headless-gl in Xvfb, software rendering) from the same spots before and after the fixes: first person view, a bot up close, containers, small crates, walls, a hangar and the menu suit. For the office round: first person with the auto rifle and while aiming, cubicles, server rows, a meeting room, a wooden mezzanine, the windows, all five characters up close and at fighting distance, both rifles up close, the menu and a phone-sized landscape screen. For the `office3` round (tiny players in a full-size office): a view from a person's eye height down the walkway, matched to the angle of the reference photo, the same walkway at tiny player height, under a desk, on a desk top, on a cabinet, people standing on a desk up close, a bot on a chair seat, and the view shooting down from a desk edge. For `office4`: people running across the walkway seen from the side (to check the guns point forward), the walkway at tiny height and at a person's eye height with the phone's Low settings and with Medium, and a desk top with its clutter. A headless double jump run landed on a seat (4.8 m in game units) and then on the desk (7.7). Software rendering is slow (about 15 fps), so frame rate there says nothing about a real GPU.

The net suite depends on real timers. Its reconnect check used to look once, 0.3 s after the drop, and could miss the message when the test reconnected faster than that; it now watches for the message during that time.

## Download size

| File | Size | Compressed (gzip) |
|---|---|---|
| index.html (the whole office is built in here) | 214 KB | 75 KB |
| vendor/three.min.js (r128) | 603 KB | 149 KB |
| vendor/peerjs.min.js (1.5.4) | 93 KB | 25 KB |
| vendor/GLTFLoader.js + SkeletonUtils.js | 108 KB | 24 KB |
| assets/people.glb + assets/people/ pictures (office people) | 2.2 MB | about 1.7 MB (the pictures are already compressed) |
| assets/moves.glb (animations) | 211 KB | 76 KB |
| assets/rifle.glb + sniper.glb | 390 KB | 76 KB |
| assets/sounds.mp3 (gunfire, gun handling, footsteps) | 160 KB | 160 KB (already compressed) |
| Total | about 4.0 MB | about 2.5 MB |

The office round (`office3`) dropped the 118 KB furniture file (`assets/arena.glb`): desks, chairs, monitors, keyboards, cabinets, plants and the ceiling are built in code.

The 3D models and arena pieces load after the menu is already showing, so the game starts as fast as before; the built-in figures and plain boxes are used until the models arrive, and for good if they fail to load or are turned off in Settings. Turning the models off skips their download. Textures are still generated in the browser. Gunfire, gun handling and footsteps come from one 160 KB recording file (`assets/sounds.mp3`), fetched while the menu shows and decoded on the first tap; until then, or if it cannot load, the synthesized sounds play.

## Draw calls (counted in the test page)

A practice round with three bots drew about 311 objects before phase 7 and about 155 after. On Medium, 16 objects cast sun shadows and the shadow map is drawn once, instead of 181 objects every frame.

## What these tests cannot measure

- Frame rate and frame time. This environment has no GPU and no real browser, so the 60 FPS laptop and 30 FPS low-end targets are not measured. Use the Show performance switch in settings during play to read FPS, frame time, draw calls and resolution.
- How it looks: lighting, shadows, materials, the planet, effects, and how the 3D characters' animations look in motion.
- How the 3D characters affect frame rate on phones. Each one is a skinned model of about 14,000 triangles plus armour; a full room of 5 players is about 75,000 extra triangles.
- How the office affects frame rate on phones. Counted in the test page, the whole office is about 67,000 triangles in about 108 drawn objects, desk clutter included (the `office2` version was about 201,000 in 166), plus about 22,000 for the people in a practice round.
- How the office looks under a real GPU. The pictures sent so far come from a software renderer.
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
- Full screen: the first tap anywhere asks for full screen and a landscape lock where the browser allows it (Android Chrome, iPad), and the start menu has a Play full screen button. Starting a match asks again if full screen was left.
- iPhone Safari has no full screen for web pages. The start menu and Settings explain the way round it: Share, then Add to Home Screen, then open Voidline from the new icon. The page now has an app manifest (full screen, landscape) and its own icons, so the home screen version opens without Safari's bars. Installing from Android Chrome works the same way.
- Layout, worked out for each screen size inside the notch and home bar areas:
  - Left thumb: a floating stick appears where you touch in the lower left; push fully forward to sprint. A second Fire button sits above it.
  - Right thumb: drag anywhere on the right half to look. A big Fire button, which can be dragged to aim while shooting, with Aim, Jump, Frag, Smoke, Reload, Crouch and Prone in an arc around it.
  - Bottom middle: Auto (the auto rifle), Sniper and Blade tabs; the one in hand is lit.
  - Top right: Pause and Score (hold). The kill feed moved to the top middle so it stays clear of the left Fire button.
- Settings, touch only: Look speed, Look speed when aiming, Button size (90% to 130%, capped so the buttons always fit the screen height), Left fire button on or off, and Reset touch controls.
- Names and room codes can be typed on iPhone (the no-select rule no longer covers text boxes). Pinch zoom and pull-to-refresh are blocked during play.
- Graphics start on Low and without antialiasing. A saved choice still wins.

The control positions were checked as placed at 568x320, 640x360, 667x375, 740x360, 780x360, 844x390, 915x412, 932x430, 1024x768 and 1180x820, at 90%, 100% and 130% button size: all fit, none overlap, the right thumb buttons stay out of the move area and below the top bar, the weapon tabs stay clear of the stick. Nothing was rendered, so this still needs a real phone.

### Real phone checklist

1. Open the deployed page on an iPhone (Safari) and an Android phone (Chrome), upright: the phone-detected message shows.
2. Turn sideways: the menu fits and scrolls; the first tap goes full screen on Android. On iPhone, type a name and a room code (the keyboard must work), then add the page to the Home Screen and open it from the icon: no Safari bars.
3. Move, look, fire with either Fire button while dragging, aim, sniper steady, jump, crouch, prone, reload, weapon tabs, frag, smoke, scoreboard and pause all respond, and two thumbs work at once.
3a. Try Button size at 90% and 130%, and Look speed when aiming, and check the left Fire button can be turned off.
4. Turn upright mid match: the game pauses; turn back and tap to resume.
5. With Show performance on, note FPS on Low and Medium. Auto resolution should keep it near 30 or above on a mid-range phone.
6. Join a room from a phone and a computer together.
7. Check that nothing important is hidden by a notch, rounded corners or the home bar.

## Round 2 (bigger map, trackpad aim, footsteps, graphics, characters)

What changed:
- Map: 128 m across instead of about 60 m. Four corner hangars with doorways and inside rooms, container yards to the north and south, walls with three doorways on the east and west, raised walkways with rails, cargo lifts and blast shields to break up long open lines. 19 spawn points.
- Aim and zoom without a right button: right click (tap to stay aimed, hold to aim while held, or choose Hold or Tap to switch in Settings), Ctrl+click, double click with the sniper, the E key, and a two finger pinch on a trackpad (pinch out to zoom in, pinch in to zoom out). A two finger scroll on a trackpad now needs a longer swipe before it changes weapon.
- Footsteps: built from heel and toe hits on a metal deck with boot rubber, grit and a little kit rattle, six variations that never repeat back to back, plus heavier landings.
- Graphics: relief on the floor, panels and crates, reflections of the station lights on metal, and softer lighting.
- Characters: four suits to pick on the menu (Vanguard, Scout, Engineer, Marksman), each with its own helmet, visor, pack and gear. Practice drones are now robots.

### Real device checklist for round 2

1. MacBook trackpad: tap with two fingers to aim, hold two fingers to aim while held, Ctrl+click, double click with the sniper, pinch out and in while scoped, the E key. Two finger scrolling should not flick between weapons.
2. Windows laptop trackpad: the left and right click zones, a two finger tap, and pinch (in Chrome and Edge it arrives as Ctrl+scroll).
3. A mouse: right click tap and hold, wheel to switch weapons.
4. Footsteps through headphones: walking on the walkway, on the carpet and on a desk top should each sound different, sprinting, crouching and landing too. Gunfire: the auto rifle and the sniper should sound different, near and far, and the sniper's bolt should follow each shot.
5. Graphics on Low, Medium and High: relief and reflections look right and the frame rate stays close to before.
6. Each suit looks different from the others, both on the menu choice and on another player's screen.
7. The bigger map: walk every area and check nothing traps you and the cover hides you.

## Auto rifle aim fix (Dec 18)

- Cause: when aiming down the sights, the back of the rifle's sight was a solid block, so it covered the middle of the screen and hid the target and the red dot behind it.
- Now the sight is an open frame with clear glass, and the red dot is drawn exactly on the line the bullets travel, so it stays on target even when the gun sways.
- Hip fire: the first shots are tight, holding the trigger spreads them out, and the crosshair opens and closes to show where shots can land. Shots spread in a circle, so they always land inside the crosshair.
- The rifle is now the Pulse auto rifle ("Auto rifle" on the weapon bar, "Auto" on the phone tab).

Real device check: aim with the auto rifle with a mouse, a MacBook trackpad and a phone, and check that the target is clear in the sight and that shots land on the red dot.
