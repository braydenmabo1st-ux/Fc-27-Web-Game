# FC 27 Ultimate Team

Run node serve.cjs from this folder and open the printed local address. The startup menu has separate Ultimate Team, Kickoff, and Co-op buttons. Squad Battles is Ultimate Team’s match mode.

## Club loop

Use the starter squad or choose a slot to assign a player from Club Storage. Open Bronze, Silver, Gold, Players, or Elite packs with coins or Squad Battle Tokens. Duplicates remain in storage and cannot occupy two squad slots. The four deterministic opponent tiers are Bad (58–66), OK (68–74), Decent (76–82), and Hard (84+); each squad mixes Premier League, LaLiga, Bundesliga, and International players. Play all four before resetting the deck. The first 12 matches each week award rank points and rewards; further replays are marked unranked and award zero rank points. Weekly rank resets Monday UTC.

The club, squad, coins, rank and reward packs are saved in browser localStorage. Export or import a JSON save from Club Hub. Use the same browser and local address to retain your save.

## Local card overrides

Edit data/fc27_cards.json to override card OVR or position for existing roster identities. The version 1 schema is {"version":1,"cards":[{"league":"premier_league","teamId":"BOU","playerId":"ea:269626","overall":79,"position":"GK"}]}. The league field is optional. Supported leagues are premier_league, laliga, bundesliga and international. Unknown identities and invalid values are ignored. No external database is fetched.

## Tests

Run node tests/check-ultimate-team.cjs, node tests/check-roster-flow.cjs, node tests/check-walkout.cjs and node tests/validate-pipeline.cjs. For Chrome integration and walkout rig checks run node tests/check-release.cjs and node tests/check-visual-overhaul.cjs. Set CHROME_PATH if Chrome is installed elsewhere. Browser evidence is saved under validation.

---

## Historical Kickoff engineering notes

The following notes document the Kickoff match controls, also used by Squad Battles.

# FC 27 Ultimate Team

Run node serve.cjs from this folder and open the printed local address. The startup menu has separate Ultimate Team, Kickoff, and Co-op buttons. Squad Battles is Ultimate Team’s match mode.

## Club loop

Use the starter squad or choose a slot to assign a player from Club Storage. Open Bronze, Silver, Gold, Players, or Elite packs with coins or Squad Battle Tokens. Duplicates remain in storage and cannot occupy two squad slots. The four deterministic opponent tiers are Bad (58–66), OK (68–74), Decent (76–82), and Hard (84+); each squad mixes Premier League, LaLiga, Bundesliga, and International players. Play all four before resetting the deck. The first 12 matches each week award rank points and rewards; further replays are marked unranked and award zero rank points. Weekly rank resets Monday UTC.

The club, squad, coins, rank and reward packs are saved in browser localStorage. Export or import a JSON save from Club Hub. Use the same browser and local address to retain your save.

## Local card overrides

Edit data/fc27_cards.json to override card OVR or position for existing roster identities. The version 1 schema is {"version":1,"cards":[{"league":"premier_league","teamId":"BOU","playerId":"ea:269626","overall":79,"position":"GK"}]}. The league field is optional. Supported leagues are premier_league, laliga, bundesliga and international. Unknown identities and invalid values are ignored. No external database is fetched.

## Tests

Run node tests/check-ultimate-team.cjs, node tests/check-roster-flow.cjs, node tests/check-walkout.cjs and node tests/validate-pipeline.cjs. For Chrome integration and walkout rig checks run node tests/check-release.cjs and node tests/check-visual-overhaul.cjs. Set CHROME_PATH if Chrome is installed elsewhere. Browser evidence is saved under validation.

---

## Historical Kickoff engineering notes

The following notes document the Kickoff match controls, also used by Squad Battles.

# FC 27 Kickoff

Unofficial local 11 v 11 soccer game using native WebGL.

## Play

Open `FC27-Kickoff.html` in a WebGL-capable desktop browser, or open
`index.html` in this source folder. Choose Kickoff, select clubs, configure the
match and start. In Club Select, use LB/RB to change leagues and the D-pad or
stick to scroll. International includes 50 national teams with 26 players
each. The two 3D models preview the selected kits.

Use View roster on either team card or in Match setup. Select a player, choose
Mark for swap, select a substitute and confirm. Goalkeepers can only swap with
goalkeepers. Changes persist in the current session and apply at kickoff.
Kickoff checks all 22 identities, numbers, positions and appearance references
against the inspector. The browser console lists the verified lineup.

During a match, pause and open Substitutions / Team management. Choose a
starter, mark them, choose an available bench player and confirm. Each side
has five substitutions. Sent-off players cannot be replaced and players who
have left cannot return. Goalkeepers can only replace goalkeepers.

Press R3, Tab or V to open player details in squad views, substitutions or
during play. The details chip also opens the card. Use R3, Tab, V, Escape or
B/Circle to close it. The live card leaves gameplay running. Scroll details
with the right stick or Page Up / Page Down.

| Action | Keyboard / mouse | Controller |
| --- | --- | --- |
| Move / aim | WASD or arrows | Left stick |
| Sprint | Shift | RT / R2 |
| Controlled sprint dribble | B + direction | RB / R1 + direction |
| Face-up strafe dribble | N + direction | LB / L1 + direction |
| Skill moves | Hold R + direction | Right-stick flick (R1 modifier for Ball Roll) |
| Ground pass / switch | Hold Space, release | Hold A / Cross, release |
| Through ball | Hold K, release | Hold Y / Triangle, release |
| Lob / slide | Hold E, release | Hold X / Square, release |
| Pass-and-go | Hold Q + Space | Hold LB / L1 + A / Cross |
| Trigger run | Tap Q while aiming | Tap LB / L1 while aiming |
| Shoot / clear | Hold L or left click, release | Hold B / Circle, release |
| Finesse | C | RB / R1 |
| Jockey | Hold C near opponent | Hold RB / R1 near opponent |
| Standing tackle | F / Right Click | B / Circle |
| Slide tackle | E | X / Square |
| Power shot | Hold Q + C + L or click | Hold LB / L1 + RB / R1 + B / Circle |
| Chip shot | Hold Q + L or click | Hold LB / L1 + B / Circle |
| Player details | Tab / V | R3 / right stick click |
| Squad inspector | Y home, X away in team selection or setup | Triangle home, Square away |
| Pause / back | Escape | Start / Options, B / Circle |
| Menu navigation | Arrows / WASD, Enter | D-pad / stick, A / Cross |
| Telemetry | F3 | Enable in Settings |

The browser may require a controller button press before exposing the pad.
The Pause menu includes a Dribble Moves reference with platform bindings and move tips. Controls can be opened from the main menu, pause menu or match HUD. Back,
Escape or B/Circle returns to the previous view.

AI Defending in Match setup and Settings defaults to FC 27 Nerfed. Defenders
hold their zones and leave challenges to the controlled player. Hold C or
RB/R1 near the ball to jockey, or use E / X / Square to slide. Balanced adds
more pressure and close-contact challenges.

Ground and through passes use assisted target selection and rolling friction.
Charge controls arrival speed. The active-player HUD shows stamina, charge,
skill moves and weak foot. The referee signals cards and awards free kicks or
penalties. Use the pass or shoot controls to take a set piece.

## Stadium and replay

The stadium includes a batched 3D crowd, animated flags, illuminated boards and floodlights. Crowd movement responds to play near the box and goals. The Tele camera follows attacks and frames the goal and net. Goals include a short replay of the preceding play. Press Space, Enter or A/Cross to skip it.

The ratings and appearance audit explains which entries match EA records and which profiles still need review. Team ratings recalculate when the starting XI changes.

## Source

- `rosters.js` contains 58 clubs and 50 international teams, with ratings, formations, kit colors and editable appearance profiles.
- `engine.js` renders the stadium and meshes. `footballer-rig.js` builds the
  anatomical surfaces and hair. `players.js` animates the joint hierarchy,
  creates individual materials and applies player-specific kit textures.
- `ball-visual.js` generates the spherical panel texture and uses the same
  0.11 m radius as the ball physics.
- `playstyles.js` adds PlayStyles, PlayStyle+ and player bio fields to the
  roster objects. Named signature assignments and deterministic estimates
  supply the traits. These are gameplay approximations, not a verified EA
  PlayStyle database.
- `player-details.js` renders details and enforces substitution rules.
- `goalkeeper.js` manages timed goalkeeper distribution.
- `tactics.js` computes formation movement, passing support and avoidance.
- `squad.js` manages pre-match selections, the squad inspector and kickoff
  snapshots. Match entities, the HUD and overhead tags use the same player entries.
- `game.js` contains the fixed-step simulation, input and menu flow.
- `officiating.js` handles referee movement, decisions and whistle audio.
- `player-hud.js` controls the active-player display. Its
  `PlayerHud.options.showPlayerCard` flag defaults to false.
- `style.css`, `roster-ui.css` and `match-ui.css` style the interface.
- `DATA-SOURCES.md` explains provenance and approximations.

Player faces, hairstyles, boots and kits are procedural, stylized approximations.
Some ratings and appearances remain unverified. See `APPEARANCE-AUDIT.csv` for
each entry. Missing weights are estimated from height and build.

## Rebuild and test

With Node.js installed, run `node build-standalone.cjs [output-path]` to create
a single HTML file. Run `node tests/check-roster-flow.cjs` for the simulated
match and input checks. These include lineup identity, materials, joint motion,
PlayStyles, in-match substitutions and timed keeper distribution. Physical
controllers still require browser testing.

## Sculpted player model

Run node serve.cjs from this folder and open http://127.0.0.1:8080/.
The GLB, Three.js, GLTFLoader and SkeletonUtils are bundled locally.
WebGL 2 is required for the skinned model. Opening the HTML with file:// uses
the procedural fallback. The browser console lists the imported mesh materials.

The supplied GLB has one sculpt and nine generically named material textures.
The bridge maps those textures to skin, face, eyes, hair, kit, socks, shorts
and boots, and drives the ValveBiped bones from the match pose. Face geometry
is shared across players. Kit UV placement and baked logos may need art refinement.

The walkout stage resolves the roster player and club/Icon kit before cloning
the GLB, drives its cloned bones through stride, arrival, celebration and
breathing poses, and keeps layered hair attached to the head bone. Walkout
jersey sleeves and grounded contact shadows are isolated from match rendering.
