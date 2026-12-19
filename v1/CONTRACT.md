# Tiny Works: shared blueprint
Idle factory game. Cozy and colorful + sleek minimal: rounded toy-like shapes, warm cream, soft shadows, generous space, readable numbers, springy motion. Original look only.
Vanilla JS, classic scripts on global `TW`, no libraries, no build, no network or CDN requests. Must also work opened from file://.

## Ownership (edit ONLY your files)
- Lead: index.html, js/data.js (shape), js/main.js, CONTRACT.md
- Systems: js/engine.js, dev/tests.html; may tune numbers in js/data.js
- World: js/world.js, dev/world.html (harness with its own fake engine)
- Interface & Sound: js/ui.js, js/audio.js, css/style.css, dev/ui.html (harness with its own fake engine)

## Rules
- Stations chain wood -> plank -> toy -> music. A station with level 0 is locked. New game: 0 coins, wood level 1.
- Cycle: a station runs if `auto` (helper hired) or after a manual `tapStation`. At cycle START it consumes inputs (need * output units, scaled down to what is in stock; if zero available it is `starved`). At cycle END it adds goods to its own stock.
- Selling: `selling` toggle per station. Selling stations' stock is sold continuously at price. The next station must get first claim on inputs, so a working chain is not starved by selling. Defaults on; sensible balance is Systems' job.
- Milestone levels double that station's output. Boost multiplies output and is global. Stars: +10% all sale value each, permanent.
- Orders: ask for N of an unlocked good, reward clearly better than selling. Fulfilled by player click when stock suffices; stock needed for an active order must be protected from auto-sale (reserve it).
- Offline: capped, reduced rate, coins only, computed from recent/steady income.
- Franchise: resets run (coins, stations, helpers, order), keeps stars and settings, adds new stars.

## Engine API: `TW.createEngine({storage, now?, random?})`
State (read-only to others) `engine.state`:
{ coins, runEarned, totalEarned, stars, incomePerSec (smoothed actual coin rate),
  stations: { wood: { level, auto, selling, stock, progress 0..1, running, starved, outPerCycle, cycleTime }, ... },
  boost: { active, timeLeft, cooldownLeft },
  order: null | { goodId, amount, reward, timeLeft, duration },
  settings: { sound: true, music: true, reducedMotion: false } }
Methods (actions return true/false for success):
tick(dt); tapStation(id); buyCost(id, n) ; maxAffordable(id); buyLevels(id, n) (first level unlocks); hireHelper(id);
toggleSelling(id); activateBoost(); fulfillOrder(); dismissOrder(); nextMilestone(id) -> number|null;
pendingStars(); canFranchise(); franchise(); setSetting(k, v);
save(); load() -> {seconds, coins}|null; applyOffline(seconds) -> {seconds, coins}; reset(); on(event, fn) -> unsubscribe
Events (single object payload):
produce {id, amount}; consume {id, amount} (id = good consumed); sell {id, amount, coins} (batched, at most ~2/s per station);
buy {id, level}; unlock {id}; milestone {id, level}; hire {id}; tap {id}; boostStart {}; boostEnd {}; order {order}; orderDone {reward}; orderExpired {}; franchise {stars}

## World API: `TW.createWorld(canvas, engine)`
Subscribes to engine events and reads state. `render(dt)` each frame; `stationAnchor(id)` -> {x,y} CSS px in viewport; `onStationTap(fn)` -> fn(id) (world reports the press, UI calls engine.tapStation); handles own resize/DPR, fits its canvas container.
Shows all 4 stations in a chain, goods physically travelling between them, helpers as little characters, locked stations as charming empty plots. Coins fly on sale.

## UI API: `TW.createUI(root, engine, {world, audio})`
`update(dt)` (cheap, throttle DOM writes); `showOffline({seconds, coins})`. Owns page layout in CSS: #stage holds the world, #ui overlays it. Desktop (>=900px): #stage fills the left, a 380px panel on the right. Narrow: #stage is the top ~46%, panel beneath, scrollable. Never cover the world's centre. Exposes `TW.format(n)`.
Includes: coin total + income, station cards (buy x1/x10/max, hire, sell toggle, milestone progress), boost, order card, franchise dialog, settings (sound, music, reduced motion, reset with confirm), gentle first-steps hints.

## Audio API: `TW.createAudio(engine)`
WebAudio synthesis only, starts on first user gesture, respects settings, subscribes to events, rate-limited, gentle. Method `click()`.

## Palette
cream #FFF6E9, paper #FFFFFF, ink #3B3346, muted #756B80, mint #7CCBA2, plus station colours in data.js.

## Testing
No Node here. Server: http://127.0.0.1:8123/ is already running. Use your OWN browser tab (tabs_create, pass tabId on every call), never close or reuse others' tabs. Do not spawn agents, do not start or stop servers, no git.
