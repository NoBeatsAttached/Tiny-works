// Tiny Works v2 simulation. Owned by Systems. No DOM access.
window.TW = window.TW || {};
(function () {
  const SAVE_KEY = 'tinyworks.save';
  const SAVE_VERSION = 2; // v1 saves share the key and load with everything kept
  const V1_UNLOCK_EARNED = 2.5e7; // coins for the first star in v1
  const SELL_EVERY = 0.5;      // seconds between sales of surplus stock
  const INCOME_TAU = 8;        // smoothing time of incomePerSec
  const MANUAL_SHARE = 0.5;    // assumed uptime of a hand-run station when sizing orders
  const MAX_TAPS = 15;         // accepted taps per second, all stations together
  const STREAK_FADE = 1;       // seconds a full streak takes to fade away
  const GLOW_FADE = 1.5;       // seconds per glow stack once the glow starts to fade
  const MIN_ORDER_SHARE = 0.15; // districts earning less than this share get no orders
  const MAX_TICK = 86400;      // longest time one tick() call will simulate
  const OFFLINE_REPORT_MIN = 60;

  const num = (v, lo, hi, dflt) => (typeof v === 'number' && isFinite(v) ? Math.min(hi, Math.max(lo, v)) : dflt);
  const OLD_IDS = { jungle: 'peak', cocoa: 'dust', choc: 'glass', bonbon: 'lantern', box: 'globe' }; // the third district used to be Starlight Peak
  const pick = (o, id) => o[id] === undefined ? o[OLD_IDS[id]] : o[id];
  const obj = v => (v && typeof v === 'object' ? v : {});

  TW.createEngine = function (opts) {
    opts = opts || {};
    const D = TW.DATA, defs = D.stations;
    const storage = opts.storage || null;
    const now = opts.now || Date.now;
    const random = opts.random || Math.random;
    const idx = Object.create(null);
    defs.forEach((d, i) => { idx[d.id] = i; });
    const dist = D.districts, distIdx = Object.create(null);
    dist.forEach((d, i) => { distIdx[d.id] = i; });
    // Chains never cross districts: the station before / after in the same district, or -1.
    const prevOf = defs.map((d, i) => (i > 0 && defs[i - 1].district === d.district ? i - 1 : -1));
    const nextOf = defs.map((d, i) => (i + 1 < defs.length && defs[i + 1].district === d.district ? i + 1 : -1));
    const twistOf = defs.map(d => dist[distIdx[d.district]].twist);
    const ferryHome = dist.find(d => d.twist === 'ferry'), starHome = dist.find(d => d.twist === 'starfall');
    const ferryAverage = 1 + (D.ferry.mult - 1) * D.ferry.stay / (D.ferry.interval + D.ferry.stay);
    const maxStep = Math.min(0.1, Math.min.apply(null, defs.map(d => d.cycle)) / 2);

    // The state object and its nested objects keep their identity for the engine's whole life.
    const state = {
      coins: 0, runEarned: 0, totalEarned: 0, stars: 0, incomePerSec: 0,
      stations: {}, boost: { active: false, timeLeft: 0, cooldownLeft: 0 }, order: null,
      districts: {}, tap: { gloves: 0, streak: 1, power: 1 },
      ferry: { docked: false, timeLeft: 0 }, // timeLeft: seconds to the next arrival or departure
      starfall: { glow: 0, timeLeft: 0 },    // timeLeft: seconds until the glow loses a stack
      settings: { sound: true, music: true, reducedMotion: false, musicVolume: 0.6, soundVolume: 0.8 }
    };
    dist.forEach(d => { state.districts[d.id] = { open: false }; });
    defs.forEach(d => { state.stations[d.id] = {}; });
    const list = defs.map(d => state.stations[d.id]);
    let carry, tappedAt, sellTimer, orderTimer, starTimer;
    let clock = 0, tapTimes = [], lastTap = -1e9, starSeq = 0;
    const liveStars = new Map(); // id -> clock time at which the star is gone

    // ---- events ----
    const subs = {};
    function on(event, fn) {
      (subs[event] = subs[event] || []).push(fn);
      return () => { subs[event] = subs[event].filter(f => f !== fn); };
    }
    function emit(event, payload) {
      (subs[event] || []).forEach(fn => {
        try { fn(payload); } catch (e) { console.error('[engine] ' + event + ' listener', e); }
      });
    }

    // ---- derived values ----
    function baseOutput(i, level) {
      let out = defs[i].baseOut * level;
      for (const m of D.milestones) if (level >= m) out *= 2;
      return out;
    }
    const isOpen = i => state.districts[defs[i].district].open;
    function output(i) {
      let out = baseOutput(i, list[i].level) * (state.boost.active ? D.boost.mult : 1);
      if (twistOf[i] === 'starfall') out = Math.floor(out * (1 + D.starfall.glowPer * state.starfall.glow) + 1e-9);
      return out;
    }
    // Every district opened after a station's own makes that station's goods worth more.
    const neighbors = i => { let m = 1; for (let k = distIdx[defs[i].district] + 1; k < dist.length; k++) if (state.districts[dist[k].id].open) m *= D.neighborBonus; return m; };
    const price = i => defs[i].price * (1 + 0.1 * state.stars) * neighbors(i);
    const levelCost = (i, level) => Math.ceil(defs[i].baseCost * Math.pow(defs[i].growth, level));
    function refresh() {
      state.tap.power = (1 + D.tap.gloves.perLevel * state.tap.gloves) * state.tap.streak;
      list.forEach((s, i) => { s.outPerCycle = output(i); s.cycleTime = defs[i].cycle; });
    }

    // Long-run production and income from levels alone: no boost, taps or glow, ferry averaged.
    // manualShare = uptime of stations without a helper.
    function steady(manualShare) {
      const made = [], left = [], byDistrict = {};
      let income = 0;
      list.forEach((s, i) => {
        let r = s.level ? baseOutput(i, s.level) / defs[i].cycle * (s.auto ? 1 : manualShare) : 0;
        const p = prevOf[i];
        if (p >= 0) {
          r = Math.min(r, left[p] / defs[i].need);
          left[p] -= r * defs[i].need;
        }
        made[i] = left[i] = r;
      });
      list.forEach((s, i) => {
        const value = left[i] * price(i) * (twistOf[i] === 'ferry' ? ferryAverage : 1);
        byDistrict[defs[i].district] = (byDistrict[defs[i].district] || 0) + value;
        if (s.selling) income += value;
      });
      return { made, income, byDistrict };
    }

    // ---- state setup ----
    function clearRun() {
      state.coins = 0; state.runEarned = 0; state.incomePerSec = 0; state.order = null;
      Object.assign(state.boost, { active: false, timeLeft: 0, cooldownLeft: 0 });
      list.forEach((s, i) => Object.assign(s, {
        level: 0, auto: false, selling: true, stock: 0, progress: 0,
        running: false, starved: false, outPerCycle: 0, cycleTime: defs[i].cycle,
        batch: 0 // units the running cycle will deliver
      }));
      dist.forEach((d, i) => { state.districts[d.id].open = i === 0; });
      list[0].level = 1;
      Object.assign(state.tap, { gloves: 0, streak: 1, power: 1 });
      resetTwists();
      tappedAt = defs.map(() => -1e9);
      carry = defs.map(() => 0);
      sellTimer = 0;
      orderTimer = D.orders.firstDelay;
      refresh();
    }

    function resetTwists() {
      Object.assign(state.ferry, { docked: false, timeLeft: D.ferry.interval });
      Object.assign(state.starfall, { glow: 0, timeLeft: 0 });
      liveStars.clear();
      starTimer = D.starfall.interval;
    }
    function earn(coins) { state.coins += coins; state.runEarned += coins; state.totalEarned += coins; }

    // ---- production ----
    // Goods an active order holds back from the next station. Ramps up so the chain keeps
    // running while the order fills by half time at the rate it was sized for.
    function orderHold(i) {
      const o = state.order;
      if (!o || idx[o.goodId] !== i) return 0;
      return Math.ceil(o.amount * Math.min(1, (o.duration - o.timeLeft) / (o.duration * 0.5)));
    }
    function inputUnits(i) { // how many units station i could make from the stock it may use
      const p = prevOf[i];
      if (p < 0) return Infinity;
      return Math.floor(Math.max(0, list[p].stock - orderHold(p)) / defs[i].need);
    }
    function start(i) {
      const s = list[i], units = Math.min(output(i), inputUnits(i));
      if (units <= 0) { s.starved = true; return false; }
      s.starved = false; s.running = true; s.batch = units;
      s.progress = Math.min(0.999, carry[i] / defs[i].cycle);
      const p = prevOf[i];
      if (p >= 0) {
        list[p].stock -= units * defs[i].need;
        emit('consume', { id: defs[p].id, amount: units * defs[i].need });
      }
      return true;
    }
    function finish(i) {
      const s = list[i], amount = s.batch;
      s.running = false; s.progress = 0; s.batch = 0; s.stock += amount;
      emit('produce', { id: defs[i].id, amount });
    }
    function sellSurplus() {
      list.forEach((s, i) => {
        if (!s.level || !s.selling) return;
        let keep = 0;
        const j = nextOf[i], next = list[j];
        // The next station's coming batch; two with a helper, so uneven deliveries never leave it short,
        // and more while it is being tapped, because taps get through batches faster.
        if (next && next.level) {
          const tapped = clock - tappedAt[j] < 2 ? Math.ceil(2 * D.tap.push * state.tap.power) + 1 : 0;
          keep += defs[j].need * output(j) * ((next.auto ? 2 : 1) + tapped);
        }
        if (state.order && idx[state.order.goodId] === i) keep += state.order.amount;
        const amount = Math.floor(s.stock - keep);
        if (amount <= 0) return;
        const coins = amount * price(i) * (state.ferry.docked && twistOf[i] === 'ferry' ? D.ferry.mult : 1);
        s.stock -= amount;
        earn(coins);
        state.incomePerSec += coins / INCOME_TAU;
        emit('sell', { id: defs[i].id, amount, coins });
      });
    }

    function stepTwists(dt) {
      if (clock - lastTap > D.tap.streak.hold && state.tap.streak > 1) {
        state.tap.streak = Math.max(1, state.tap.streak - (D.tap.streak.max - 1) / STREAK_FADE * dt);
        refresh();
      }
      if (ferryHome && state.districts[ferryHome.id].open) moveFerry(dt);
      if (starHome && state.districts[starHome.id].open) {
        fadeGlow(dt);
        liveStars.forEach((gone, id) => { if (clock > gone) liveStars.delete(id); });
        if ((starTimer -= dt) <= 0) {
          starTimer = D.starfall.interval * (0.7 + 0.6 * random());
          const id = ++starSeq;
          liveStars.set(id, clock + D.starfall.life);
          emit('star', { id, life: D.starfall.life });
        }
      }
    }
    function moveFerry(dt) {
      const f = state.ferry, was = f.docked;
      dt %= D.ferry.interval + D.ferry.stay; // whole round trips change nothing
      f.timeLeft -= dt;
      while (f.timeLeft <= 1e-9) { f.docked = !f.docked; f.timeLeft += f.docked ? D.ferry.stay : D.ferry.interval; }
      if (f.docked !== was) emit(f.docked ? 'ferryDock' : 'ferryLeave', {});
    }
    function fadeGlow(dt) {
      const g = state.starfall, was = g.glow;
      if (!was) return;
      g.timeLeft -= dt;
      while (g.glow > 0 && g.timeLeft <= 1e-9) { g.glow--; g.timeLeft += GLOW_FADE; }
      if (!g.glow) g.timeLeft = 0;
      if (g.glow !== was) refresh();
      if (!g.glow) emit('glowEnd', {});
    }
    function catchStar(id) {
      const gone = liveStars.get(id), g = state.starfall;
      if (gone === undefined || clock > gone) return false;
      liveStars.delete(id);
      g.glow = Math.min(D.starfall.glowMax, g.glow + 1);
      g.timeLeft = D.starfall.glowHold;
      refresh();
      emit('starCaught', { id, glow: g.glow });
      return true;
    }

    function step(dt) {
      clock += dt;
      stepTwists(dt);
      const b = state.boost;
      if (b.active) {
        if ((b.timeLeft -= dt) <= 1e-9) {
          b.active = false; b.timeLeft = 0; b.cooldownLeft = D.boost.cooldown;
          refresh();
          emit('boostEnd', {});
        }
      } else if (b.cooldownLeft > 0) {
        b.cooldownLeft = Math.max(0, b.cooldownLeft - dt);
      }

      state.incomePerSec *= Math.exp(-dt / INCOME_TAU);
      if (state.incomePerSec < 1e-6) state.incomePerSec = 0;

      list.forEach((s, i) => {
        carry[i] = 0;
        if (!s.running) return;
        s.progress += dt / defs[i].cycle;
        if (s.progress < 1 - 1e-9) return;
        carry[i] = Math.max(0, s.progress - 1) * defs[i].cycle;
        finish(i);
      });
      // Downstream first, so it claims its inputs before anything is sold.
      for (let i = list.length - 1; i >= 0; i--) {
        const s = list[i];
        if (!s.level || s.running) continue;
        if (s.auto) start(i);
        else if (s.starved && inputUnits(i) > 0) s.starved = false;
      }
      sellTimer += dt;
      if (sellTimer >= SELL_EVERY) { sellTimer %= SELL_EVERY; sellSurplus(); }
      stepOrder(dt);
    }

    function tick(dt) {
      if (!(dt > 0)) return;
      const total = Math.min(dt, MAX_TICK);
      const n = Math.ceil(total / maxStep - 1e-9), h = total / n;
      for (let k = 0; k < n; k++) step(h);
    }

    // ---- orders ----
    function stepOrder(dt) {
      const o = state.order;
      if (o) {
        if ((o.timeLeft -= dt) <= 0) { endOrder(); emit('orderExpired', {}); }
        return;
      }
      if (!list.some(s => s.auto)) return; // the first helper comes before the first customer
      if ((orderTimer -= dt) <= 0) newOrder();
    }
    function endOrder() { state.order = null; orderTimer = D.orders.interval; }
    function niceFloor(n) { // two leading digits
      const p = Math.pow(10, Math.max(0, Math.floor(Math.log10(Math.max(1, n))) - 1));
      return Math.max(1, Math.floor(n / p) * p);
    }
    function newOrder() {
      const est = steady(MANUAL_SHARE), dur = D.orders.duration;
      const value = Object.keys(est.byDistrict).reduce((sum, k) => sum + est.byDistrict[k], 0);
      const staffed = i => list[i].auto && (prevOf[i] < 0 || staffed(prevOf[i]));
      // Only goods from districts that matter now, and not ones already piled up in stock.
      let options = defs.map((d, i) => i).filter(i => est.made[i] > 0 &&
        est.byDistrict[defs[i].district] >= MIN_ORDER_SHARE * value && list[i].stock < est.made[i] * dur * 0.2);
      if (options.some(staffed)) options = options.filter(staffed);
      if (!options.length) { orderTimer = 5; return; }
      const i = options[Math.min(options.length - 1, Math.floor(random() * options.length))];
      const amount = niceFloor(est.made[i] * dur * (0.25 + 0.15 * random()));
      // What one unit could become if it went down the rest of the unlocked chain.
      let worth = price(i), div = 1;
      for (let j = nextOf[i]; j >= 0 && list[j].level; j = nextOf[j]) {
        div *= defs[j].need;
        worth = Math.max(worth, price(j) / div);
      }
      const reward = Math.ceil(Math.max(1.8 * price(i) * amount, Math.min(2 * worth * amount, 35 * est.income)));
      state.order = { goodId: defs[i].id, amount, reward, timeLeft: dur, duration: dur };
      emit('order', { order: state.order });
    }
    function fulfillOrder() {
      const o = state.order;
      if (!o) return false;
      const s = state.stations[o.goodId];
      if (s.stock < o.amount) return false;
      s.stock -= o.amount;
      earn(o.reward);
      endOrder();
      emit('orderDone', { reward: o.reward });
      return true;
    }
    function dismissOrder() {
      if (!state.order) return false;
      endOrder();
      return true;
    }

    // ---- player actions ----
    // Pushes a cycle forward, with or without a helper. A strong tap can finish several cycles.
    // False when the station is locked, out of inputs, or more than MAX_TAPS arrive within a second.
    function tapStation(id) {
      const i = idx[id], s = list[i], t = state.tap;
      if (!s || !s.level) return false;
      while (tapTimes.length && clock - tapTimes[0] >= 1 - 1e-9) tapTimes.shift();
      if (tapTimes.length >= MAX_TAPS) return false;
      carry[i] = 0;
      if (!s.running && !start(i)) return false;
      tapTimes.push(clock);
      lastTap = tappedAt[i] = clock;
      t.streak = Math.min(D.tap.streak.max, t.streak + D.tap.streak.perTap);
      refresh();
      let push = D.tap.push * t.power;
      while (push > 1e-9 && s.running) {
        const used = Math.min(push, 1 - s.progress);
        s.progress += used; push -= used;
        if (s.progress >= 1 - 1e-9) { finish(i); if (push > 1e-9 || s.auto) start(i); }
      }
      emit('tap', { id, power: t.power, streak: t.streak });
      return true;
    }
    function glovesCost() { // Infinity once fully upgraded
      const g = D.tap.gloves;
      return state.tap.gloves >= g.max ? Infinity : Math.ceil(g.baseCost * Math.pow(g.growth, state.tap.gloves));
    }
    function buyGloves() {
      const cost = glovesCost();
      if (!(cost < Infinity && cost <= state.coins)) return false;
      state.coins -= cost;
      state.tap.gloves++;
      refresh();
      emit('gloves', { level: state.tap.gloves });
      return true;
    }
    // needCoins and needStars are what is still missing (0 when met); needPrev is true while the district before is closed.
    function canOpenDistrict(id) {
      const k = distIdx[id], d = dist[k];
      if (!d || state.districts[id].open) return { ok: false, needCoins: 0, needStars: 0, needPrev: false };
      const needCoins = Math.max(0, d.cost - state.coins), needStars = Math.max(0, d.stars - state.stars);
      const needPrev = k > 0 && !state.districts[dist[k - 1].id].open;
      return { ok: !needCoins && !needStars && !needPrev, needCoins, needStars, needPrev };
    }
    function openDistrict(id) {
      if (!canOpenDistrict(id).ok) return false;
      const first = defs.findIndex(d => d.district === id);
      state.coins -= dist[distIdx[id]].cost;
      state.districts[id].open = true;
      list[first].level = 1;
      if (dist[distIdx[id]].twist === 'ferry') state.ferry.timeLeft = Math.min(25, D.ferry.interval); // show the twist early
      if (dist[distIdx[id]].twist === 'starfall') starTimer = 3;
      refresh();
      emit('district', { id });
      emit('unlock', { id: defs[first].id });
      return true;
    }
    const canBuy = i => i !== undefined && isOpen(i) && (prevOf[i] < 0 || list[prevOf[i]].level > 0);
    function buyCost(id, n) {
      const i = idx[id];
      if (i === undefined) return Infinity;
      n = n === undefined ? 1 : Math.floor(n);
      let sum = 0;
      for (let k = 0; k < n && sum < Infinity; k++) sum += levelCost(i, list[i].level + k);
      return sum;
    }
    function maxAffordable(id) {
      const i = idx[id];
      if (!canBuy(i)) return 0;
      let n = 0, left = state.coins;
      for (;;) {
        const c = levelCost(i, list[i].level + n);
        if (!(c <= left)) return n;
        left -= c; n++;
      }
    }
    function buyLevels(id, n) {
      const i = idx[id];
      n = n === undefined ? 1 : Math.floor(n);
      if (!canBuy(i) || !(n >= 1)) return false;
      const cost = buyCost(id, n), s = list[i], from = s.level;
      if (!(cost <= state.coins)) return false;
      state.coins -= cost;
      s.level += n;
      refresh();
      if (from === 0) emit('unlock', { id });
      emit('buy', { id, level: s.level });
      for (const m of D.milestones) if (from < m && s.level >= m) emit('milestone', { id, level: m });
      return true;
    }
    function hireHelper(id) {
      const i = idx[id], s = list[i];
      if (!s || !s.level || s.auto || state.coins < defs[i].helper.cost) return false;
      state.coins -= defs[i].helper.cost;
      s.auto = true;
      emit('hire', { id });
      return true;
    }
    function toggleSelling(id) {
      const s = list[idx[id]];
      if (!s) return false;
      s.selling = !s.selling;
      return true;
    }
    function activateBoost() {
      const b = state.boost;
      if (b.active || b.cooldownLeft > 0) return false;
      b.active = true; b.timeLeft = D.boost.duration;
      refresh();
      emit('boostStart', {});
      return true;
    }
    function nextMilestone(id) {
      const s = list[idx[id]];
      if (!s) return null;
      const m = D.milestones.find(x => x > s.level);
      return m === undefined ? null : m;
    }

    // ---- franchise ----
    function pendingStars() { return Math.floor(Math.sqrt(state.runEarned / D.franchise.unlockEarned)); }
    function canFranchise() { return pendingStars() >= 1; }
    function franchise() {
      const stars = pendingStars();
      if (stars < 1) return false;
      state.stars += stars;
      clearRun();
      emit('franchise', { stars });
      save();
      return true;
    }
    function setSetting(k, v) {
      if (!Object.prototype.hasOwnProperty.call(state.settings, k)) return false;
      if (typeof state.settings[k] === 'number') {
        if (typeof v !== 'number' || !isFinite(v)) return false;
        state.settings[k] = Math.min(1, Math.max(0, v));
      } else state.settings[k] = !!v;
      return true;
    }

    // ---- persistence ----
    function save() {
      if (!storage) return false;
      try {
        storage.setItem(SAVE_KEY, JSON.stringify({ v: SAVE_VERSION, t: now(), orderTimer, state }));
        return true;
      } catch (e) { return false; }
    }
    function load() {
      let raw = null;
      try { raw = JSON.parse(storage.getItem(SAVE_KEY)); } catch (e) { return null; }
      if (!raw || typeof raw !== 'object' || !raw.state || typeof raw.state !== 'object') return null;
      // Every field is checked on its own, so damaged or older saves keep whatever is usable.
      const r = raw.state, BIG = 1e300;
      clearRun();
      state.coins = num(r.coins, 0, BIG, 0);
      state.runEarned = num(r.runEarned, 0, BIG, 0);
      state.totalEarned = num(r.totalEarned, 0, BIG, state.runEarned);
      // Stars cost more in v2. Carry progress towards them over, so stars already waiting in a v1 run are not lost.
      if (raw.v === 1) state.runEarned = Math.min(BIG, state.runEarned * D.franchise.unlockEarned / V1_UNLOCK_EARNED);
      state.stars = Math.floor(num(r.stars, 0, 1e12, 0));
      state.incomePerSec = num(r.incomePerSec, 0, BIG, 0);
      const rd = obj(r.districts);
      dist.forEach((d, k) => { // missing in v1 saves: only the first district is open
        state.districts[d.id].open = k === 0 || (obj(pick(rd, d.id)).open === true && state.districts[dist[k - 1].id].open);
      });
      const rs = obj(r.stations);
      list.forEach((s, i) => {
        const q = obj(pick(rs, defs[i].id));
        const level = Math.floor(num(q.level, 0, 5000, 0));
        s.level = !isOpen(i) ? 0 : prevOf[i] < 0 ? Math.max(1, level) : (list[prevOf[i]].level ? level : 0);
        if (!s.level) return;
        s.auto = q.auto === true;
        s.selling = q.selling !== false;
        s.stock = Math.floor(num(q.stock, 0, BIG, 0));
        const batch = Math.floor(num(q.batch, 0, BIG, 0));
        if (q.running === true && batch > 0) {
          s.running = true; s.batch = batch; s.progress = num(q.progress, 0, 0.999, 0);
        }
      });
      const b = obj(r.boost), bt = b.active === true ? num(b.timeLeft, 0, D.boost.duration, 0) : 0;
      state.boost.active = bt > 0;
      state.boost.timeLeft = bt;
      state.boost.cooldownLeft = bt > 0 ? 0 : num(b.cooldownLeft, 0, D.boost.cooldown, 0);
      state.tap.gloves = Math.floor(num(obj(r.tap).gloves, 0, D.tap.gloves.max, 0));
      if (ferryHome && state.districts[ferryHome.id].open) {
        const f = obj(r.ferry);
        state.ferry.docked = f.docked === true;
        const longest = state.ferry.docked ? D.ferry.stay : D.ferry.interval;
        state.ferry.timeLeft = num(f.timeLeft, 0, longest, longest);
      }
      if (starHome && state.districts[starHome.id].open) {
        const g = obj(r.starfall);
        state.starfall.glow = Math.floor(num(g.glow, 0, D.starfall.glowMax, 0));
        state.starfall.timeLeft = state.starfall.glow ? num(g.timeLeft, 0, D.starfall.glowHold, 0) : 0;
      }
      const o = obj(r.order), oi = idx[o.goodId];
      const amount = Math.ceil(num(o.amount, 0, BIG, 0)), reward = num(o.reward, 0, BIG, 0);
      const timeLeft = num(o.timeLeft, 0, D.orders.duration, 0);
      if (oi !== undefined && list[oi].level && amount > 0 && reward > 0 && timeLeft > 0) {
        state.order = { goodId: o.goodId, amount, reward, timeLeft, duration: D.orders.duration };
      }
      orderTimer = num(raw.orderTimer, 0, D.orders.interval, D.orders.firstDelay);
      const st = obj(r.settings);
      Object.keys(state.settings).forEach(k => { if (typeof st[k] === typeof state.settings[k]) setSetting(k, st[k]); });
      refresh();
      const away = applyOffline((now() - num(raw.t, 0, Infinity, now())) / 1000);
      return away.seconds >= OFFLINE_REPORT_MIN ? away : null; // a quick reload is not worth a welcome back
    }
    // Time away: helpers earn at a reduced rate, boost, ferry and glow run on, an open order waits.
    function applyOffline(seconds) {
      const away = num(seconds, 0, D.offline.capHours * 3600, 0);
      const coins = Math.floor(steady(0).income * D.offline.rate * away);
      earn(coins);
      const b = state.boost;
      let t = away;
      if (b.active) {
        const used = Math.min(t, b.timeLeft);
        b.timeLeft -= used; t -= used;
        if (b.timeLeft <= 0) {
          b.active = false; b.timeLeft = 0; b.cooldownLeft = D.boost.cooldown;
          refresh();
          emit('boostEnd', {});
        }
      }
      if (!b.active) b.cooldownLeft = Math.max(0, b.cooldownLeft - t);
      if (away > 0) {
        if (ferryHome && state.districts[ferryHome.id].open) moveFerry(away);
        fadeGlow(away);
        liveStars.clear();
        if (away > D.tap.streak.hold) { state.tap.streak = 1; refresh(); }
      }
      return { seconds: away, coins };
    }
    function reset() { // a fresh game; sound and motion preferences stay
      state.stars = 0; state.totalEarned = 0;
      clearRun();
      try { if (storage) storage.removeItem(SAVE_KEY); } catch (e) { /* storage unavailable */ }
      return true;
    }

    clearRun();
    return {
      state, canOpenDistrict, openDistrict, glovesCost, buyGloves, catchStar, tick, tapStation, buyCost, maxAffordable, buyLevels, hireHelper, toggleSelling, activateBoost,
      fulfillOrder, dismissOrder, nextMilestone, pendingStars, canFranchise, franchise, setSetting,
      save, load, applyOffline, reset, on
    };
  };
})();
