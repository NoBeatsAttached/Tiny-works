// Interface. Owned by Interface & Sound. Builds the panel once, then only writes what changed.
window.TW = window.TW || {};
(function () {
  'use strict';

  // ---------- Numbers and words ----------
  const SUFFIX = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'];
  const trim3 = v => (v < 9.995 ? v.toFixed(2) : v < 99.95 ? v.toFixed(1) : v.toFixed(0));
  TW.format = function (n) {
    n = Number(n);
    if (Number.isNaN(n)) return '0';
    if (n < 0) return '-' + TW.format(-n);
    if (n === Infinity) return '∞';
    if (n < 100 && Math.abs(n - Math.round(n)) > 0.049) return n.toFixed(1);
    if (n < 9999.5) return String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ',');
    let tier = Math.floor(Math.log10(n) / 3), v = n / Math.pow(1000, tier);
    if (v >= 999.5) { tier++; v = n / Math.pow(1000, tier); }
    return tier < SUFFIX.length ? trim3(v) + SUFFIX[tier] : n.toExponential(2).replace('e+', 'e');
  };
  const fmt = TW.format;
  const coinsText = n => fmt(Math.floor(n + 1e-6));
  const costText = n => fmt(Math.ceil(n - 1e-6));
  const lower = s => s.toLowerCase();
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
  const singular = s => lower(s).replace(/boxes$/, 'box').replace(/([^s])s$/, '$1');
  const count = (n, good) => fmt(n) + ' ' + (n === 1 ? singular(good) : lower(good));
  function duration(s) {
    s = Math.max(0, Math.ceil(s));
    if (s < 60) return s + 's';
    if (s < 3570) return Math.round(s / 60) + 'm';
    const mins = Math.round(s / 60), h = Math.floor(mins / 60), m = mins % 60;
    if (h >= 100) return '99h+';
    return h + 'h' + (m ? ' ' + m + 'm' : '');
  }

  // ---------- Icons (24 grid, currentColor) ----------
  const DOT = 'fill="var(--c-btn,#fff)"';
  const ICON = {
    wood: `<path d="M6 7h11.5a3.5 5 0 0 1 0 10H6z" opacity=".6"/><path d="M12 7.4V5a1 1 0 0 1 1-1h1.5a1 1 0 0 1 1 1v2.4z" opacity=".6"/><ellipse cx="6" cy="12" rx="3.6" ry="5"/><ellipse cx="6" cy="12" rx="1.5" ry="2.3" ${DOT}/>`,
    plank: '<rect x="3" y="5" width="18" height="4" rx="1.6"/><rect x="5" y="10.2" width="16" height="4" rx="1.6" opacity=".6"/><rect x="3" y="15.4" width="16" height="4" rx="1.6"/>',
    toy: `<path d="M7.2 10.5 8.6 6.4A2 2 0 0 1 10.5 5h4.2a2 2 0 0 1 1.7.9l3 4.6z" opacity=".6"/><rect x="2.5" y="9.8" width="19" height="6.4" rx="2.6"/><circle cx="7.4" cy="16.4" r="3"/><circle cx="16.6" cy="16.4" r="3"/><circle cx="7.4" cy="16.4" r="1.2" ${DOT}/><circle cx="16.6" cy="16.4" r="1.2" ${DOT}/>`,
    music: `<path d="M3.5 12h17v6a2.3 2.3 0 0 1-2.3 2.3H5.8A2.3 2.3 0 0 1 3.5 18z"/><path d="M9.3 9V4.7l6.5-1.5v4.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"/><circle cx="8" cy="9" r="1.8"/><circle cx="14.5" cy="7.9" r="1.8"/><circle cx="12" cy="16" r="1.7" ${DOT}/>`,
    coin: '<circle cx="12" cy="12" r="10.5" fill="#D99A22"/><circle cx="12" cy="11.2" r="9.7" fill="#F7C948"/><circle cx="12" cy="11.2" r="6.6" fill="none" stroke="#D99A22" stroke-width="1.5"/><path d="M12 8.2v6" stroke="#B57A12" stroke-width="2.2" stroke-linecap="round"/>',
    star: '<path d="M12 2.8c.5 0 .9.3 1.1.7l2.2 4.7 5.1.7c1 .1 1.4 1.4.7 2.1l-3.7 3.6.9 5.1c.2 1-.9 1.8-1.8 1.3L12 18.5 7.5 21c-.9.5-2-.3-1.8-1.3l.9-5.1L2.9 11c-.7-.7-.3-2 .7-2.1l5.1-.7 2.2-4.7c.2-.4.6-.7 1.1-.7z"/>',
    gear: '<g fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 7h7M17 7h3M4 17h3M13 17h7"/><circle cx="14" cy="7" r="2.6"/><circle cx="10" cy="17" r="2.6"/></g>',
    close: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
    bolt: '<path d="M13.6 2.5 5 13.2c-.4.5 0 1.2.6 1.2h4.8l-1 6.6c-.1.8.9 1.2 1.4.6L19.2 11c.4-.5 0-1.2-.6-1.2h-4.7l1-6.7c.1-.8-.8-1.2-1.3-.6z"/>',
    pause: '<rect x="6" y="5" width="4" height="14" rx="1.8"/><rect x="14" y="5" width="4" height="14" rx="1.8"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>',
    person: '<circle cx="12" cy="8" r="4.3"/><path d="M4 20c0-4.2 3.4-6.6 8-6.6s8 2.4 8 6.6c0 .6-.4 1-1 1H5c-.6 0-1-.4-1-1z"/>',
    tap: '<path d="M9.5 11V5.2a1.7 1.7 0 0 1 3.4 0V10l4.7 1c1.2.2 2 1.3 1.8 2.5l-.8 5a3.5 3.5 0 0 1-3.4 3h-3.5c-1 0-2-.5-2.6-1.3l-3.6-4.8c-.9-1.2.6-2.7 1.8-1.9z"/>'
  };
  const icon = (name, cls) => `<svg class="i ${cls || ''}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">${ICON[name]}</svg>`;

  function mix(hex, other, t) { // t = share of other
    const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), a = p(hex), b = p(other);
    return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, '0')).join('');
  }
  function tint(el, color) {
    el.style.setProperty('--c', color);
    el.style.setProperty('--c-soft', mix(color, '#ffffff', 0.78));
    el.style.setProperty('--c-btn', mix(color, '#ffffff', 0.36));
    el.style.setProperty('--c-edge', mix(color, '#3B3346', 0.18));
  }

  // ---------- DOM helpers: every write goes through a per-node cache ----------
  function el(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }
  const cache = new WeakMap();
  function changed(node, key, v) {
    let c = cache.get(node); if (!c) cache.set(node, c = {});
    if (c[key] === v) return false; c[key] = v; return true;
  }
  const text = (n, v) => { if (changed(n, 'text', v)) n.textContent = v; };
  const show = (n, v) => { if (changed(n, 'show', !!v)) n.hidden = !v; };
  const cls = (n, name, v) => { if (changed(n, '.' + name, !!v)) n.classList.toggle(name, !!v); };
  const attr = (n, name, v) => { if (changed(n, '@' + name, v)) n.setAttribute(name, v); };
  const prop = (n, name, v) => { if (changed(n, '$' + name, v)) n.style.setProperty(name, v); };
  const frac = v => String(Math.round(Math.max(0, Math.min(1, v || 0)) * 200) / 200);

  const HINT_KEY = 'tinyworks.hints';
  const local = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* storage blocked */ } }
  };

  TW.createUI = function (root, engine, deps) {
    const world = deps && deps.world, audio = deps && deps.audio;
    const D = TW.DATA, defs = D.stations, st = () => engine.state;
    const click = () => { if (audio && audio.click) audio.click(); };
    const media = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
    const calm = () => media.matches || !!st().settings.reducedMotion;
    const pop = (node, scale) => {
      if (calm() || !node.animate) return;
      node.animate([{ transform: 'scale(1)' }, { transform: `scale(${scale || 1.12})` }, { transform: 'scale(1)' }], { duration: 220, easing: 'ease-out' });
    };
    const refuse = node => {
      if (calm() || !node.animate) return;
      node.animate([0, -4, 4, -2, 0].map(x => ({ transform: `translateX(${x}px)` })), { duration: 200 });
    };

    let amount = 1, dirty = true, slowT = 1, fastT = 1, shownCoins = null;

    // ---------- Shell ----------
    root.innerHTML = '';
    const toasts = el('<div class="toasts" role="status" aria-live="polite"></div>');
    const hint = el(`<div class="hint" hidden><span class="hint-icon">${icon('tap')}</span><p role="status"></p><button type="button" class="hint-skip">Skip tips</button></div>`);
    const panel = el(`
      <section class="panel" aria-label="Your works">
        <header class="top">
          <div class="bank">
            <div class="coins">${icon('coin', 'coin-big')}<span class="coins-n" aria-hidden="true">0</span><span class="sr coins-sr"></span></div>
            <div class="income"><span class="income-n"></span><span class="stars" hidden>${icon('star')}<span></span></span></div>
          </div>
          <button type="button" class="round settings-btn" aria-label="Settings">${icon('gear')}</button>
        </header>
        <div class="order" hidden>
          <span class="chip"></span>
          <div class="order-text"><strong class="order-title"></strong><span class="order-sub"><span class="order-reward"></span><span class="order-time"></span></span></div>
          <button type="button" class="btn order-go"></button>
          <button type="button" class="order-x" aria-label="Turn down this order">${icon('close')}</button>
          <span class="bar order-bar"><i></i></span>
        </div>
        <div class="list">
          <button type="button" class="franchise" hidden>${icon('star')}<span><strong>Open a new franchise</strong><small></small></span></button>
        </div>
        <footer class="dock" hidden>
          <button type="button" class="btn boost"><i class="fill"></i>${icon('bolt')}<span class="what"><strong></strong><small></small></span></button>
          <div class="seg" role="group" aria-label="Levels to buy at once">
            <button type="button" data-n="1" aria-label="Buy 1 at a time">×1</button><button type="button" data-n="10" aria-label="Buy 10 at a time">×10</button><button type="button" data-n="max" aria-label="Buy as many as you can">Max</button>
          </div>
        </footer>
      </section>`);
    root.append(toasts, hint, panel);
    const q = s => panel.querySelector(s);
    const ui = {
      coins: q('.coins-n'), coinsSr: q('.coins-sr'), coinIcon: q('.coin-big'), income: q('.income-n'), stars: q('.stars'), starsN: q('.stars span'),
      list: q('.list'), dock: q('.dock'), boost: q('.boost'), boostT: q('.boost strong'), boostS: q('.boost small'), boostFill: q('.boost .fill'),
      order: q('.order'), oChip: q('.order .chip'), oTitle: q('.order-title'), oReward: q('.order-reward'), oTime: q('.order-time'), oGo: q('.order-go'), oX: q('.order-x'), oBar: q('.order-bar i'),
      fr: q('.franchise'), frS: q('.franchise small'), settings: q('.settings-btn')
    };
    const focusDock = () => (ui.dock.hidden ? ui.settings : ui.boost).focus({ preventScroll: true });

    // ---------- Press and hold ----------
    function holdable(btn, act) {
      let timer = 0, held = false;
      const stop = () => { clearTimeout(timer); timer = 0; };
      const cancel = () => { stop(); held = false; };
      btn.addEventListener('pointerdown', e => {
        if (e.button !== 0 || !e.isPrimary) return;
        stop(); held = false;
        let wait = 130;
        const again = () => { held = true; if (!act()) return stop(); wait = Math.max(55, wait * 0.9); timer = setTimeout(again, wait); };
        timer = setTimeout(again, 380);
      });
      btn.addEventListener('pointerup', stop);
      ['pointercancel', 'pointerleave', 'blur'].forEach(t => btn.addEventListener(t, cancel));
      document.addEventListener('visibilitychange', cancel);
      btn.addEventListener('contextmenu', e => e.preventDefault());
      btn.addEventListener('click', () => { if (held) { held = false; return; } if (!act()) refuse(btn); });
    }

    // ---------- Station cards ----------
    const outScale = level => level * Math.pow(2, D.milestones.filter(m => m <= level).length);
    const priceHTML = `<span class="cost"><span class="price">${icon('coin')}<span></span></span><small></small></span>`;
    const cards = {};
    defs.forEach((d, i) => {
      const prev = defs[i - 1];
      const node = el(`
        <article class="card" hidden aria-label="${d.name}">
          <div class="head">
            <button type="button" class="run" aria-label="Run the ${d.name} once">
              <svg class="ring" viewBox="0 0 56 56" aria-hidden="true"><circle class="track" cx="28" cy="28" r="25"/><circle class="go" cx="28" cy="28" r="25" pathLength="100"/></svg>
              ${icon(d.id)}
            </button>
            <div class="facts">
              <h2>${d.name}<span class="lv"></span></h2>
              <p class="rate">${icon('pause')}<span></span></p>
              <p class="stock"></p>
            </div>
            <button type="button" class="sell" role="switch" aria-label="Sell ${lower(d.good)}"><span>Sell</span><i></i></button>
          </div>
          <div class="goal"><span class="bar"><i></i></span><span class="goal-t"></span></div>
          <button type="button" class="btn buy"><i class="fill"></i><span class="what"><strong></strong><small></small></span>${priceHTML}</button>
          <button type="button" class="btn hire"><i class="fill"></i><span class="face">${icon('person')}</span><span class="what"><strong>Hire ${d.helper.name}</strong><small>Keeps it running for you</small></span>${priceHTML}</button>
        </article>`);
      const teaser = el(`
        <article class="card teaser" hidden aria-label="${d.name}, not open yet">
          <div class="head"><span class="chip">${icon(d.id)}</span><div class="facts"><h2>${d.name}</h2><p>${prev ? `Turns ${count(d.need, prev.good)} into ${count(d.baseOut, d.good)}` : `Makes ${lower(d.good)}`}</p></div></div>
          <button type="button" class="btn buy"><i class="fill"></i><span class="what"><strong>Open the ${d.name}</strong></span>${priceHTML}</button>
        </article>`);
      tint(node, d.color); tint(teaser, d.color);
      ui.list.append(node, teaser);
      const btn = b => ({ b, title: b.querySelector('.what strong'), gain: b.querySelector('.what small'), price: b.querySelector('.price span'), wait: b.querySelector('.cost small'), fill: b.querySelector('.fill') });
      const c = cards[d.id] = {
        d, prev, node, teaser, run: node.querySelector('.run'), go: node.querySelector('.go'), lv: node.querySelector('.lv'),
        rate: node.querySelector('.rate'), rateT: node.querySelector('.rate span'), stock: node.querySelector('.stock'), sell: node.querySelector('.sell'),
        goalBar: node.querySelector('.goal i'), goalT: node.querySelector('.goal-t'),
        buy: btn(node.querySelector('.buy')), hire: btn(node.querySelector('.hire')), open: btn(teaser.querySelector('.buy'))
      };
      c.run.addEventListener('click', () => { if (engine.tapStation(d.id)) pop(c.run); else if (!st().stations[d.id].auto) refuse(c.run); dirty = true; });
      c.sell.addEventListener('click', () => { engine.toggleSelling(d.id); click(); dirty = true; });
      holdable(c.buy.b, () => { const ok = engine.buyLevels(d.id, buyCount(d.id)); if (ok) { pop(c.lv, 1.18); dirty = true; } return ok; });
      c.hire.b.addEventListener('click', () => {
        const focused = document.activeElement === c.hire.b;
        if (!engine.hireHelper(d.id)) return refuse(c.hire.b);
        refresh(); if (focused) c.buy.b.focus({ preventScroll: true });
      });
      c.open.b.addEventListener('click', () => {
        const focused = document.activeElement === c.open.b;
        if (!engine.buyLevels(d.id, 1)) return refuse(c.open.b);
        refresh(); pop(c.node, 1.03); c.node.scrollIntoView({ block: 'nearest' });
        if (focused) c.buy.b.focus({ preventScroll: true });
      });
    });
    const buyCount = id => (amount === 'max' ? Math.max(1, engine.maxAffordable(id)) : amount);

    function paintPrice(x, cost) {
      const s = st(), can = s.coins >= cost, wait = (cost - s.coins) / s.incomePerSec;
      text(x.price, costText(cost));
      cls(x.b, 'can', can); attr(x.b, 'aria-disabled', String(!can));
      text(x.wait, can ? '' : s.incomePerSec > 0 && wait < 356400 ? 'in ' + duration(wait) : '');
      prop(x.fill, '--f', can ? '0' : frac(s.coins / cost));
    }

    function paintCard(c, isNext) {
      const s = st(), x = s.stations[c.d.id], open = x.level > 0;
      show(c.node, open); show(c.teaser, isNext);
      if (isNext) return paintPrice(c.open, engine.buyCost(c.d.id, 1));
      if (!open) return;
      attr(c.run, 'aria-disabled', String(!!x.auto)); attr(c.run, 'aria-label', x.auto ? `${c.d.helper.name} runs the ${c.d.name}` : `Run the ${c.d.name} once`);
      const good = lower(c.d.good), each = x.auto ? x.outPerCycle / x.cycleTime : x.outPerCycle;
      text(c.lv, 'Level ' + fmt(x.level));
      cls(c.rate, 'waiting', x.starved);
      text(c.rateT, x.starved ? 'Waiting for ' + lower(c.prev ? c.prev.good : 'supplies') : x.auto ? `${fmt(each)} ${good}/s` : `${count(each, c.d.good)} per tap`);
      text(c.stock, coinsText(x.stock) + ' in stock');
      attr(c.sell, 'aria-checked', String(!!x.selling));
      const goal = engine.nextMilestone(c.d.id);
      if (goal) {
        const from = D.milestones.filter(m => m < goal).pop() || 0;
        prop(c.goalBar, '--f', frac((x.level - from) / (goal - from)));
        text(c.goalT, `Doubles at ${goal}`);
      } else { prop(c.goalBar, '--f', '1'); text(c.goalT, 'All doublings earned'); }
      const n = buyCount(c.d.id), gain = each * (outScale(x.level + n) / outScale(x.level) - 1);
      text(c.buy.title, n === 1 ? 'Add a level' : `Add ${fmt(n)} levels`);
      text(c.buy.gain, `+${gain < 0.05 ? gain.toFixed(2) : fmt(gain)} ${x.auto ? 'per second' : 'per tap'}`);
      paintPrice(c.buy, engine.buyCost(c.d.id, n));
      show(c.hire.b, !x.auto);
      if (!x.auto) paintPrice(c.hire, c.d.helper.cost);
    }

    // ---------- Boost, buy amount ----------
    ui.boost.addEventListener('click', () => { if (engine.activateBoost()) pop(ui.boost, 1.04); else refuse(ui.boost); dirty = true; });
    const segs = [...panel.querySelectorAll('.seg button')];
    segs.forEach(b => b.addEventListener('click', () => { amount = b.dataset.n === 'max' ? 'max' : +b.dataset.n; click(); dirty = true; }));

    function paintDock() {
      const s = st(), b = s.boost;
      const on = s.totalEarned >= 100 || s.stars > 0 || s.stations[defs[0].id].auto || defs.some((d, i) => i && s.stations[d.id].level > 0);
      show(ui.dock, on); if (!on) amount = 1;
      segs.forEach(x => attr(x, 'aria-pressed', String(x.dataset.n === String(amount))));
      const ready = !b.active && !(b.cooldownLeft > 0);
      cls(ui.boost, 'can', ready); cls(ui.boost, 'active', b.active); attr(ui.boost, 'aria-disabled', String(!ready));
      text(ui.boostT, b.active ? `Boost ×${D.boost.mult}` : 'Boost');
      text(ui.boostS, b.active ? duration(b.timeLeft) + ' left' : ready ? `×${D.boost.mult} for ${D.boost.duration}s` : 'Ready in ' + duration(b.cooldownLeft));
      prop(ui.boostFill, '--f', b.active ? frac(b.timeLeft / D.boost.duration) : ready ? '0' : frac(1 - b.cooldownLeft / D.boost.cooldown));
    }

    // ---------- Orders ----------
    ui.oGo.addEventListener('click', () => {
      const focused = document.activeElement === ui.oGo;
      if (!engine.fulfillOrder()) return refuse(ui.oGo);
      refresh(); if (focused) focusDock();
    });
    ui.oX.addEventListener('click', () => { engine.dismissOrder(); click(); refresh(); focusDock(); });
    function paintOrder() {
      const o = st().order; show(ui.order, o); if (!o) return;
      const d = cards[o.goodId].d, stock = Math.floor(st().stations[o.goodId].stock + 1e-6), ready = stock >= o.amount;
      if (changed(ui.order, 'good', d.id)) { tint(ui.order, d.color); ui.oChip.innerHTML = icon(d.id); }
      text(ui.oTitle, `Order: ${count(o.amount, d.good)}`);
      text(ui.oReward, `Pays ${fmt(o.reward)}`);
      text(ui.oTime, `${duration(o.timeLeft)} left`);
      cls(ui.oGo, 'can', ready); attr(ui.oGo, 'aria-disabled', String(!ready));
      text(ui.oGo, ready ? 'Deliver' : `${fmt(stock)} / ${fmt(o.amount)}`);
      attr(ui.oGo, 'aria-label', ready ? 'Deliver the order' : `${fmt(stock)} of ${fmt(o.amount)} ready`);
      prop(ui.oBar, '--f', frac(o.timeLeft / o.duration));
    }

    // ---------- Dialogs (native dialog: focus stays inside, Escape closes, focus returns) ----------
    function dialog(id, html) {
      const d = el(`<dialog class="dialog" aria-labelledby="${id}-t"><div class="sheet">${html}</div></dialog>`);
      root.append(d);
      d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-close]')) { d.close(); click(); } });
      return d;
    }
    const open = d => { if (!d.open) { d.showModal(); click(); } };

    const fr = dialog('fr', `
      <span class="medal">${icon('star')}</span><h2 id="fr-t">Open a new franchise?</h2>
      <p class="lead"></p>
      <dl><div><dt>You keep</dt><dd>Your stars and settings</dd></div><div><dt>You start over with</dt><dd>Coins, stations, helpers and orders</dd></div></dl>
      <div class="row"><button type="button" class="btn plain" data-close>Not yet</button><button type="button" class="btn main can go-fr">Open franchise</button></div>`);
    ui.fr.addEventListener('click', () => {
      const n = engine.pendingStars(), total = st().stars + n;
      fr.querySelector('.lead').textContent = `You earn ${fmt(n)} ${n === 1 ? 'star' : 'stars'}. With ${fmt(total)} in total, everything sells for ${fmt(total * 10)}% more, for good.`;
      open(fr);
    });
    fr.querySelector('.go-fr').addEventListener('click', () => { fr.close(); engine.franchise(); ui.list.scrollTop = 0; refresh(); });

    const opt = (k, label, note) => `<button type="button" class="opt" role="switch" data-k="${k}"><span><strong>${label}</strong>${note ? `<small>${note}</small>` : ''}</span><i></i></button>`;
    const set = dialog('set', `
      <div class="sheet-top"><h2 id="set-t">Settings</h2><button type="button" class="round" data-close aria-label="Close settings">${icon('close')}</button></div>
      ${opt('sound', 'Sound effects')}${opt('music', 'Music')}${opt('reducedMotion', 'Reduced motion', 'Less bouncing and movement')}
      <div class="reset"><button type="button" class="btn plain ask">Start over from scratch</button>
      <div class="sure" hidden><p>This clears all progress, including your stars. It can’t be undone.</p><div class="row"><button type="button" class="btn plain no">Keep playing</button><button type="button" class="btn danger yes">Clear progress</button></div></div></div>`);
    const opts = [...set.querySelectorAll('.opt')], ask = set.querySelector('.ask'), sure = set.querySelector('.sure');
    const paintOpts = () => opts.forEach(b => attr(b, 'aria-checked', String(!!st().settings[b.dataset.k])));
    const confirming = v => { sure.hidden = !v; ask.hidden = v; };
    ui.settings.addEventListener('click', () => { confirming(false); paintOpts(); open(set); });
    opts.forEach(b => b.addEventListener('click', () => {
      engine.setSetting(b.dataset.k, !st().settings[b.dataset.k]);
      if (audio && audio.sync) audio.sync();
      click(); paintOpts(); paintCalm();
    }));
    ask.addEventListener('click', () => { confirming(true); sure.querySelector('.no').focus(); });
    sure.querySelector('.no').addEventListener('click', () => { confirming(false); ask.focus(); });
    sure.querySelector('.yes').addEventListener('click', () => {
      set.close(); engine.reset(); local.set(HINT_KEY, null); step = 0; shownCoins = null; amount = 1; ui.list.scrollTop = 0;
      if (audio && audio.sync) audio.sync();
      [...live.keys()].forEach(drop); refresh();
    });

    const off = dialog('off', `
      <span class="medal">${icon('check')}</span><h2 id="off-t">Welcome back</h2><p class="lead"></p><p class="haul">${icon('coin')}<span></span></p>
      <button type="button" class="btn main can" data-close>Back to work</button>`);

    // ---------- Toasts: one at a time, repeats update in place ----------
    const live = new Map();
    function drop(key) {
      const t = live.get(key); if (!t) return;
      live.delete(key); clearTimeout(t.timer);
      t.node.remove();
    }
    function toast(key, ic, color, message) {
      let t = live.get(key);
      if (!t) {
        if (live.size >= 1) drop(live.keys().next().value);
        t = { node: el(`<div class="toast"><span class="chip">${icon(ic)}</span><span class="toast-t"></span></div>`) };
        tint(t.node, color); live.set(key, t); toasts.append(t.node);
        if (!calm() && t.node.animate) t.node.animate([{ opacity: 0, transform: 'translateY(-10px) scale(.96)' }, { opacity: 1, transform: 'none' }], { duration: 240, easing: 'cubic-bezier(.3,1.4,.5,1)' });
      }
      t.node.querySelector('.toast-t').textContent = message;
      clearTimeout(t.timer); t.timer = setTimeout(() => drop(key), 3000);
    }

    // Hiring and opening are celebrated in the world itself, so here they are only spoken.
    const said = el('<p class="sr" role="status"></p>'); root.append(said);
    const say = m => { said.textContent = m; };

    // ---------- First steps ----------
    let step = 0, glow = null;
    const first = defs[0], fc = cards[first.id], hintText = hint.querySelector('p');
    function paintHint() {
      const s = st(), w = s.stations[first.id];
      if (step < 3 && (local.get(HINT_KEY) === 'off' || w.auto || s.stars > 0 || defs.some((d, i) => i && s.stations[d.id].level > 0))) step = 3;
      if (step === 0 && s.totalEarned > 0) step = 1;
      if (step === 1 && w.level > 1) step = 2;
      const cost = engine.buyCost(first.id, 1), hire = first.helper;
      const msg = step === 0 ? `Tap the ${first.name} to make ${lower(first.good)}`
        : step === 1 ? (s.coins >= cost ? `Nice. Now add a level to the ${first.name}` : `${cap(first.good)} sell by themselves. Keep tapping until you have ${costText(cost)} coins`)
        : step === 2 ? (s.coins >= hire.cost ? `Hire ${hire.name} to keep the ${first.name} running` : `Save ${costText(hire.cost)} coins to hire ${hire.name}, who does the tapping for you`) : '';
      show(hint, msg); if (msg) text(hintText, msg);
      const target = step === 0 || (step === 1 && s.coins < cost) ? fc.run : step === 1 ? fc.buy.b : step === 2 && s.coins >= hire.cost ? fc.hire.b : null;
      if (target !== glow) { if (glow) glow.classList.remove('glow'); if (target) target.classList.add('glow'); glow = target; }
    }
    hint.querySelector('button').addEventListener('click', () => { step = 3; local.set(HINT_KEY, 'off'); click(); paintHint(); });

    // ---------- Events ----------
    const def = id => cards[id].d, soon = () => { dirty = true; };
    ['buy', 'boostStart', 'boostEnd', 'tap'].forEach(e => engine.on(e, soon));
    engine.on('hire', e => { soon(); say(`${def(e.id).helper.name} joined the ${def(e.id).name}`); });
    engine.on('unlock', e => { soon(); say(`The ${def(e.id).name} is open`); });
    engine.on('milestone', e => { soon(); toast('m' + e.id, e.id, def(e.id).color, `${def(e.id).name} hit level ${e.level}. Output doubled`); });
    engine.on('order', () => { soon(); pop(ui.oChip); });
    engine.on('orderDone', e => { soon(); toast('order', 'check', '#7CCBA2', `Delivered for ${fmt(e.reward)} coins`); pop(ui.coinIcon, 1.25); });
    engine.on('orderExpired', () => { soon(); toast('order', 'pause', '#B9AFC2', 'That order ran out of time'); });
    engine.on('franchise', () => { soon(); shownCoins = null; const n = st().stars; toast('franchise', 'star', '#F7C948', `Franchise open. You have ${fmt(n)} ${n === 1 ? 'star' : 'stars'}`); });

    if (world && world.onStationTap) world.onStationTap(id => {
      if (st().stations[id].level > 0) { if (engine.tapStation(id)) pop(cards[id].run); soon(); return; }
      const c = cards[id]; if (c.teaser.hidden) return;
      c.teaser.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' }); pop(c.teaser, 1.03);
    });

    // ---------- Painting ----------
    function paintCalm() { const v = calm(); if (changed(root, 'calm', v)) document.documentElement.classList.toggle('calm', v); }
    let srT = 0;
    function refresh() {
      dirty = false; slowT = 0;
      const s = st(), next = defs.find(d => !(s.stations[d.id].level > 0));
      defs.forEach(d => paintCard(cards[d.id], d === next));
      text(ui.income, s.incomePerSec > 0.04 ? `+${fmt(s.incomePerSec)} per second` : 'Ready when you are');
      show(ui.stars, s.stars > 0);
      if (s.stars > 0) text(ui.starsN, `${fmt(s.stars)} · +${fmt(s.stars * 10)}%`);
      const can = engine.canFranchise(); show(ui.fr, can);
      if (can) { const n = engine.pendingStars(); text(ui.frS, `Earn ${fmt(n)} ${n === 1 ? 'star' : 'stars'} and start again, stronger`); }
      paintDock(); paintOrder(); paintHint(); paintCalm(); paintFast(0);
    }
    function paintFast(dt) {
      const s = st(), target = s.coins;
      if (shownCoins === null || calm()) shownCoins = target;
      const gap = target - shownCoins;
      shownCoins = Math.abs(gap) < Math.max(0.6, target * 1e-4) ? target : shownCoins + gap * (1 - Math.exp(-dt * 14));
      text(ui.coins, coinsText(shownCoins));
      defs.forEach(d => {
        const x = s.stations[d.id]; if (!(x.level > 0)) return;
        // Very short cycles would only flicker, so show a full ring instead.
        prop(cards[d.id].go, '--p', String(x.running ? (x.cycleTime < 0.35 ? 100 : Math.round(x.progress * 100)) : 0));
      });
    }

    function update(dt) {
      fastT += dt; slowT += dt; srT += dt;
      if (dirty || slowT >= 0.2) refresh();
      if (fastT >= 0.045) { paintFast(fastT); fastT = 0; }
      if (srT > 5) { srT = 0; text(ui.coinsSr, coinsText(st().coins) + ' coins'); }
    }
    function showOffline(r) {
      off.querySelector('.lead').textContent = `You were away for ${duration(r.seconds)}. Your works kept going and earned`;
      off.querySelector('.haul span').textContent = coinsText(r.coins);
      if (!off.open) off.showModal();
    }
    refresh(); text(ui.coinsSr, coinsText(st().coins) + ' coins');
    return { update, showOffline };
  };
})();
