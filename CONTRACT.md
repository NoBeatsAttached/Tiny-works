# Tiny Works v2: shared blueprint
Cozy, colorful, sleek-minimal idle factory. Vanilla JS, classic scripts on global `TW`, no libraries, build, network or CDN. Works from file://. v1 behaviour stays unless changed here; v1 is kept in v1/.
Player feedback driving v2: "build 2 more districts", "the music sucks", "I wanna be able to click more to get to the automation a little faster".

## Where
Work ONLY inside `next/`. The parent folder is the playable v1: do not touch it. Server: http://localhost:8123/next/ (already running).
NEVER open any index.html: it shares the player's save in localStorage. Integrate through dev/demo.html, which keeps saves in memory.
Use your OWN browser tab (tabs_create; tabId on every call). Cache-bust if code looks stale. No agents, no git, do not start or stop servers.

## Ownership
- Lead: index.html, js/main.js, js/data.js shape, dev/demo.html, CONTRACT.md
- Systems: js/engine.js, dev/tests.html, numbers in js/data.js
- World: js/world.js (may split into js/world-harbor.js and js/world-peak.js, already in the pages' script lists, loaded BEFORE world.js), dev/world.html
- Interface & Sound: js/ui.js, js/audio.js, css/style.css, dev/ui.html

## Districts
`TW.DATA.districts` in order; stations are one flat list with a `district` field; chains never cross districts. All open districts simulate together and share coins, boost and one order slot.
Opening a district costs coins, requires the previous district open and `stars` lifetime stars, and gives its first station at level 1. Franchise closes districts 2 and 3 again (re-bought, faster with stars).
Twists:
- ferry (harbor): away for `interval`, then docked for `stay`; while docked harbor goods sell at x`mult`. Holding goods with Sell off and releasing at the dock is the intended clever play. Auto-selling must still be fine without it.
- starfall (peak): while peak is open, shooting stars appear; catching one adds a glow stack (+`glowPer` output for peak), fading after `glowHold` s without a catch. Simulation must not need catches.

## Clicking (main pacing change)
- Each tap adds `push` x tap power of a cycle to that station, starting the cycle if idle; overflow carries on (a strong tap can finish more than one cycle). It works on automated stations too, always returning true if the station is open and has inputs.
- Tap power = (1 + perLevel x gloves level) x streak. Streak climbs with rapid taps of any station, fades smoothly after `hold`.
- Gloves: a coin upgrade, reset on franchise. Cap accepted taps at 15/s in total so autoclickers do not break the game.
- Pacing targets for a clicker doing ~5 taps/s: Moss ~30-40 s, Sawmill ~1.5 min, Pip ~2 min, Toy Bench ~4 min, Juno ~6 min, Music Studio ~10 min, Otto ~15 min, Sugar Harbor ~20 min, first franchise ~40-50 min, Starlight Peak ~15-25 min into the second run. A light tapper (1 tap/s, first minutes only) must still be well served, about 1.5x slower.

## Engine additions
state.districts: { toytown:{open}, harbor:{open}, peak:{open} }
state.tap: { gloves, streak (1..max), power }
state.ferry: { docked, timeLeft } (time to the next change; meaningful when harbor open)
state.starfall: { glow (stacks), timeLeft }
Methods: canOpenDistrict(id) -> {ok, needCoins, needStars, needPrev}; openDistrict(id); glovesCost(); buyGloves(); catchStar(starId)
Events: tap {id, power, streak}; gloves {level}; district {id}; ferryDock {}; ferryLeave {}; star {id, life} (spawn); starCaught {id, glow}; glowEnd {}
settings adds musicVolume and soundVolume (0..1, default 0.6 and 0.8) beside the on/off flags.
v1 saves (same storage key) must load into v2 with all progress kept.

## World additions
world.setDistrict(id) (short, pretty transition; opens on toytown), world.district(), onStarTap(fn) -> fn(starId) (reported like onStationTap; UI wires it to engine.catchStar), onDistrictTap not needed. Off-screen districts must cost almost nothing to render. stationAnchor works for the shown district.
A locked district can be previewed: a silhouetted or misty version of its island.

## UI additions
District switcher (3 tabs: name, open/locked state, ferry-docked and star alerts), cards for the shown district only, district opening card with clear requirements, tap power and streak display, gloves upgrade, ferry countdown, glow stacks, volume sliders. Expose ui.showDistrict(id): the one place that switches world, audio and cards together.

## Audio
audio.setDistrict(id) changes the music theme with a smooth crossfade at a musical boundary.

## Neighbour bonus
Each newly opened district multiplies the sale value of all earlier districts by `neighborBonus`.

## Production chains
Rule for every district: a player must be able to see each good inside the next one.
- Toy Town: logs > planks > toys > gifts (wrapped toys)
- Sugar Harbor: berries > jam > jam sponges > layer cakes (stacked sponges)
- Chocolate Jungle: cocoa beans > chocolate bars > bonbons > bonbon boxes (open, bonbons visible)

## Round 3: Chocolate Jungle replaces Starlight Peak
The player called Starlight Peak "horrible overall"; the theme and products were the main problem (abstract, hard to recognise). Everything about the peak goes: night sky, stars, glass, lenses, telescopes, lanterns, purple.
Ids: district `jungle` (was peak); stations cocoa, choc, bonbon, box (were dust, glass, lantern, globe). Data, engine, tests and dev pages are already renamed. Where older text above says peak, read jungle.
Twist: engine names stay (`twist: 'starfall'`, state.starfall, events star / starCaught / glowEnd, catchStar, onStarTap), but the player sees GOLDEN BUTTERFLIES that flutter across and are caught with a tap. Each adds +10% jungle output for a while: call the effect a "sugar rush". Never mention stars or glow for it (franchise stars are a different thing and keep their name).
Look: bright lush daytime jungle; readable big goods; strong value contrast between ground, buildings and goods (brown goods must never sit on brown ground).
Work in next/ only. Never open index.html. Test on http://localhost:8123/next/dev/... in your own tab. Show the browser pane state in mind: a hidden pane slows animation, so do not read frame rates from it.

## Round 4: every district at the jungle's standard
The player says Chocolate Jungle stands out far better than the other two. It is now the quality bar. What makes it work, to be matched with each district's OWN identity (never copied):
1. The scene fills the frame edge to edge: layered background, midground, and big foreground framing. No empty backdrop.
2. One large animated landmark.
3. Every building is a giant version of what it makes, readable at a glance.
4. Rich saturated colour and strong contrast between ground, plots, belts and goods.
5. Liveliness in the surroundings, and characterful helpers.
Keep: station ids, goods and chains, economy, engine events, tap targets, labels, ferry twist and its timing, names of stations and helpers.
Chocolate Jungle itself does not change.

## Round 5: more districts
The player asked for three more levels, simple play (twist: null, no new event). First: Robot Canyon, district `canyon`, stations ore > bar > gear > robot, helpers Dusty, Ember, Cog, Bolt. Art in js/world-canyon.js. Two more will follow, so the game must hold six districts everywhere: tabs, cards, music, art loading, phone width.
Chain: ore chunks with visible metal > shiny metal bars > gears cut from that metal > robots with those gears visible on them. Bars must not look like chocolate bars.
Setting: sunny red-rock canyon that fills the frame, turquoise sky or river for contrast, rails and mine carts, giant friendly robot as the moving landmark. Every Round 4 rule applies. Must not look like the jungle (brown) or Toy Town (bricks, train loop).
Hosted build: everything stays self-contained (no network, no downloads); dev/build.py packs it.

### The other two (player's choice)
**Monster Carnival** `carnival`: pumpkin > jack > mask > costume. Whole pumpkins > carved glowing jack-o'-lanterns > masks made from those carved faces > monster costumes wearing that mask. Helpers Hazel, Fang, Boo, Stitch: cute, never scary. Glowing haunted fairground at dusk (carousel or haunted big top as the landmark; Toy Town already has the Ferris wheel).
**Space Station** `space` (the finale): rock > fuel > rocket > fleet. Moon rocks with glowing green crystals > canisters of that glowing fuel > rockets with a window showing the green fuel > a fleet of three such rockets on a pad. Helpers Luna, Zip, Orbit, Commander Nova. BRIGHT moon base, big colourful planets, a large rocket launching as the landmark.
Warning: the old Starlight Peak was scrapped as "horrible": purple on purple, small fussy goods. Both night-ish scenes need light plots, strong contrast, saturated varied colour and big readable goods.
