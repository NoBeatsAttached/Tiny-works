// Owned by the lead. Wires the three teams' parts together.
(function () {
  let storage; // some browsers block saved data: play on without it rather than fail to start
  try { storage = window.localStorage; storage.getItem('x'); } catch (e) { storage = { getItem: () => null, setItem() { throw e; }, removeItem() {} }; }
  const engine = TW.createEngine({ storage });
  const offline = engine.load();
  const audio = TW.createAudio(engine);
  const world = TW.createWorld(document.getElementById('world'), engine);
  const ui = TW.createUI(document.getElementById('ui'), engine, { world, audio });
  TW.game = { engine, world, ui, audio };
  if (offline && offline.coins > 0) ui.showOffline(offline);
  let last = performance.now(), saveT = 0;
  function frame(now) {
    const dt = Math.min(0.25, (now - last) / 1000); last = now;
    engine.tick(dt); world.render(dt); ui.update(dt);
    if ((saveT += dt) > 10) { saveT = 0; engine.save(); }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  let hiddenAt = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { hiddenAt = Date.now(); engine.save(); }
    else if (hiddenAt) {
      const r = engine.applyOffline((Date.now() - hiddenAt) / 1000); hiddenAt = 0; last = performance.now();
      if (r.seconds > 60 && r.coins > 0) ui.showOffline(r);
    }
  });
  window.addEventListener('pagehide', () => engine.save());
})();
