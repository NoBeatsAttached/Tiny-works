// Tiny Works simulation. Owned by Systems. No DOM access.
window.TW = window.TW || {};
(function () {
  const SAVE_KEY = 'tinyworks.save';
  const SAVE_VERSION = 1;
  const SELL_EVERY = 0.5;      // seconds between sales of surplus stock
  const INCOME_TAU = 8;        // smoothing time of incomePerSec
  const MANUAL_SHARE = 0.5;    // assumed uptime of a hand-run station when sizing orders
  const MAX_TICK = 86400;      // longest time one tick() call will simulate
  const OFFLINE_REPORT_MIN = 60;

  const num = (v, lo, hi, dflt) => (typeof v === 'number' && isFinite(v) ? Math.min(hi, Math.max(lo, v)) : dflt);
  const obj = v => (v && typeof v === 'object' ? v : {});

  TW.createEngine = function (opts) {
    opts = opts || {};
    const D = TW.DATA, defs = D.stations;
    const storage = opts.storage || null;
    const now = opts.now || Date.now;
    const random = opts.random || Math.random;
    const idx = Object.create(null);
    defs.forEach((d, i) => { idx[d.id] = i; });
    const maxStep = Math.min(0.1, Math.min.apply(null, defs.map(d => d.cycle)) / 2);

    // The state object and its nested objects keep their identity for the engine's whole life.
    const state = {
      coins: 0, runEarned: 0, totalEarned: 0, stars: 0, incomePerSec: 0,
      stations: {}, boost: { active: false, timeLeft: 0, cooldownLeft: 0 }, order: null,
      settings: { sound: true, music: true, reducedMotion: false }
    };
    defs.forEach(d => { state.stations[d.id] = {}; });
    const list = defs.map(d => state.stations[d.id]);
    let queued, carry, sellTimer, orderTimer;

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
    const output = i => baseOutput(i, list[i].level) * (state.boost.active ? D.boost.mult : 1);
    const price = i => defs[i].price * (1 + 0.1 * state.stars);
    const levelCost = (i, level) => Math.ceil(defs[i].baseCost * Math.pow(defs[i].growth, level));
    function refresh() { list.forEach((s, i) => { s.outPerCycle = output(i); s.cycleTime = defs[i].cycle; }); }

    // Long-run production and income from levels alone (no boost).
    // manualShare = uptime of stations without a helper.
    function steady(manualShare) {
      const made = [], left = [];
      let income = 0;
      list.forEach((s, i) => {
        let r = s.level ? baseOutput(i, s.level) / defs[i].cycle * (s.auto ? 1 : manualShare) : 0;
        if (defs[i].need) {
          r = Math.min(r, left[i - 1] / defs[i].need);
          left[i - 1] -= r * defs[i].need;
        }
        made[i] = left[i] = r;
      });
      list.forEach((s, i) => { if (s.selling) income += left[i] * price(i); });
      return { made, income };
    }

    // ---- state setup ----
    function clearRun() {
      state.coins = 0; state.runEarned = 0; state.incomePerSec = 0; state.order = null;
      Object.assign(state.boost, { active: false, timeLeft: 0, cooldownLeft: 0 });
      list.forEach((s, i) => Object.assign(s, {
        level: i === 0 ? 1 : 0, auto: false, selling: true, stock: 0, progress: 0,
        running: false, starved: false, outPerCycle: 0, cycleTime: defs[i].cycle,
        batch: 0 // units the running cycle will deliver
      }));
      queued = defs.map(() => false);
      carry = defs.map(() => 0);
      sellTimer = 0;
      orderTimer = D.orders.firstDelay;
      refresh();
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
      if (!defs[i].need) return Infinity;
      return Math.floor(Math.max(0, list[i - 1].stock - orderHold(i - 1)) / defs[i].need);
    }
    function start(i) {
      const s = list[i], units = Math.min(output(i), inputUnits(i));
      if (units <= 0) { s.starved = true; return false; }
      s.starved = false; s.running = true; s.batch = units;
      s.progress = Math.min(0.999, carry[i] / defs[i].cycle);
      queued[i] = false;
      if (defs[i].need) {
        list[i - 1].stock -= units * defs[i].need;
        emit('consume', { id: defs[i - 1].id, amount: units * defs[i].need });
      }
      return true;
    }
    function sellSurplus() {
      list.forEach((s, i) => {
        if (!s.level || !s.selling) return;
        let keep = 0;
        const next = list[i + 1];
        // The next station's coming batch; two with a helper, so uneven deliveries never leave it short.
        if (next && next.level) keep += defs[i + 1].need * output(i + 1) * (next.auto ? 2 : 1);
        if (state.order && idx[state.order.goodId] === i) keep += state.order.amount;
        const amount = Math.floor(s.stock - keep);
        if (amount <= 0) return;
        const coins = amount * price(i);
        s.stock -= amount;
        earn(coins);
        state.incomePerSec += coins / INCOME_TAU;
        emit('sell', { id: defs[i].id, amount, coins });
      });
    }

    function step(dt) {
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
        const amount = s.batch;
        s.running = false; s.progress = 0; s.batch = 0; s.stock += amount;
        emit('produce', { id: defs[i].id, amount });
      });
      // Downstream first, so it claims its inputs before anything is sold.
      for (let i = list.length - 1; i >= 0; i--) {
        const s = list[i];
        if (!s.level || s.running) continue;
        if (s.auto || queued[i]) { if (!start(i)) queued[i] = false; }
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
      const options = defs.map((d, i) => i).filter(i => list[i].level && est.made[i] > 0);
      const i = options[Math.min(options.length - 1, Math.floor(random() * options.length))];
      const amount = niceFloor(est.made[i] * dur * (0.25 + 0.15 * random()));
      // What one unit could become if it went down the rest of the unlocked chain.
      let worth = price(i), div = 1;
      for (let j = i + 1; j < list.length && list[j].level; j++) {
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
    function tapStation(id) {
      const i = idx[id], s = list[i];
      if (!s || !s.level || s.auto) return false;
      if (s.running) { // remember one tap, so the rhythm does not have to be exact
        if (queued[i]) return false;
        queued[i] = true;
      } else {
        carry[i] = 0;
        if (!start(i)) return false;
      }
      emit('tap', { id });
      return true;
    }
    const canBuy = i => i !== undefined && (i === 0 || list[i - 1].level > 0);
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
      s.auto = true; queued[i] = false;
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
      state.settings[k] = !!v;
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
      state.totalEarned = Math.max(state.runEarned, num(r.totalEarned, 0, BIG, 0));
      state.stars = Math.floor(num(r.stars, 0, 1e12, 0));
      state.incomePerSec = num(r.incomePerSec, 0, BIG, 0);
      const rs = obj(r.stations);
      list.forEach((s, i) => {
        const q = obj(rs[defs[i].id]);
        const level = Math.floor(num(q.level, 0, 5000, 0));
        s.level = i === 0 ? Math.max(1, level) : (list[i - 1].level ? level : 0);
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
      const o = obj(r.order), oi = idx[o.goodId];
      const amount = Math.ceil(num(o.amount, 0, BIG, 0)), reward = num(o.reward, 0, BIG, 0);
      const timeLeft = num(o.timeLeft, 0, D.orders.duration, 0);
      if (oi !== undefined && list[oi].level && amount > 0 && reward > 0 && timeLeft > 0) {
        state.order = { goodId: o.goodId, amount, reward, timeLeft, duration: D.orders.duration };
      }
      orderTimer = num(raw.orderTimer, 0, D.orders.interval, D.orders.firstDelay);
      const st = obj(r.settings);
      Object.keys(state.settings).forEach(k => { if (typeof st[k] === 'boolean') state.settings[k] = st[k]; });
      refresh();
      const away = applyOffline((now() - num(raw.t, 0, Infinity, now())) / 1000);
      return away.seconds >= OFFLINE_REPORT_MIN ? away : null; // a quick reload is not worth a welcome back
    }
    // Time away: helpers earn at a reduced rate, boost and its cooldown run on, an open order waits.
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
      state, tick, tapStation, buyCost, maxAffordable, buyLevels, hireHelper, toggleSelling, activateBoost,
      fulfillOrder, dismissOrder, nextMilestone, pendingStars, canFranchise, franchise, setSetting,
      save, load, applyOffline, reset, on
    };
  };
})();
