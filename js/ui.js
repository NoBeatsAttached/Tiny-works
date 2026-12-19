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
    const k = tier - SUFFIX.length; // past Dc: AA, AB ... AZ, BA: never runs out
    return trim3(v) + (k < 0 ? SUFFIX[tier] : String.fromCharCode(65 + Math.floor(k / 26), 65 + k % 26));
  };
  const fmt = TW.format;
  const coinsText = n => fmt(Math.floor(n + 1e-6));
  const costText = n => fmt(Math.ceil(n - 1e-6));
  const lower = s => s.toLowerCase();
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
  const singular = s => lower(s).replace(/boxes$/, 'box').replace(/berries$/, 'berry').replace(/([^s])s$/, '$1');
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
    music: `<path d="M12 7.2C9.500 2.200 4.600 3 5.600 6c.4 1.200 3 1.500 6.400 1.200zM12 7.200c2.500-5 7.400-4.200 6.400-1.200-.4 1.200-3 1.500-6.400 1.200z" opacity=".6"/><rect x="3" y="7.600" width="18" height="4.400" rx="1.500"/><path d="M4.500 13h15v5.600a2.200 2.200 0 0 1-2.200 2.200H6.700a2.200 2.200 0 0 1-2.200-2.200z"/><path d="M12 7.600v13.200" stroke="var(--c-btn,#fff)" stroke-width="2.200"/>`,
    berry: `<path d="M12 6.5c1.5-3 4-3.5 5.5-3-.2 2-2 3.7-5.5 3.7S6.7 5.5 6.5 3.5c1.5-.5 4 0 5.5 3z" opacity=".6"/><path d="M12 6.8c4.5-1 8 .8 8 4.7 0 5-5 9.5-8 9.5s-8-4.5-8-9.5c0-3.9 3.5-5.7 8-4.7z"/><circle cx="9" cy="11.5" r="1" ${DOT}/><circle cx="15" cy="11.5" r="1" ${DOT}/><circle cx="12" cy="15.5" r="1" ${DOT}/>`,
    jam: `<rect x="6" y="3" width="12" height="4.2" rx="1.6" opacity=".6"/><path d="M7 8.2h10c1.7 0 3 1.5 3 3.2v6.8a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3v-6.8c0-1.7 1.3-3.2 3-3.2z"/><rect x="7.2" y="11.8" width="9.6" height="5.4" rx="1.6" ${DOT}/>`,
    pastry: `<rect x="3" y="5.500" width="18" height="5.200" rx="2.400"/><rect x="2.500" y="11.200" width="19" height="2.600" rx="1.300" opacity=".55"/><rect x="3" y="14.300" width="18" height="5.200" rx="2.400"/>`,
    cake: `<circle cx="12" cy="4.6" r="2"/><path d="M5 11.5C5 8.8 7 7.5 12 7.5s7 1.3 7 4v1.3c-1.2 1.6-2.5 1.6-3.5 0-1 1.6-2.5 1.6-3.5 0-1 1.6-2.5 1.6-3.5 0-1 1.6-2.3 1.6-3.5 0z"/><path d="M5 15.5c1.3.7 2.5.5 3.5-.3 1 .9 2.5.9 3.5 0 1 .9 2.5.9 3.5 0 1 .8 2.2 1 3.5.3V19a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2z" opacity=".6"/>`,
    cocoa: `<g transform="rotate(40 12 12)"><path d="M12 3.400c4 1.600 6 5 6 8.800 0 4-2.300 7.700-6 9.800-3.700-2.100-6-5.800-6-9.800 0-3.800 2-7.200 6-8.800z"/><path d="M11 1h2v3h-2z"/><path d="M12 6.500v11.800M9.300 8.400c-1.100 2.700-1 5.500.3 8.200M14.700 8.400c1.100 2.700 1 5.500-.3 8.200" fill="none" stroke="var(--c-btn,#fff)" stroke-width="1.500" stroke-linecap="round"/></g><path d="M16.500 5.500c-1.700-2.200-4.300-3.200-7-2.700 1 2.400 3.600 3.700 7 2.700z" opacity=".6"/>`,
    choc: `<rect x="4" y="1.500" width="16" height="21" rx="2.400"/><path d="M12 2.500v13M5 6.700h14M5 11.600h14" stroke="var(--c-btn,#fff)" stroke-width="1.700"/><path d="M3 16.500l3-1.600 3 1.600 3-1.600 3 1.600 3-1.600 3 1.600v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" stroke="var(--c-btn,#fff)" stroke-width="1.300"/>`,
    bonbon: `<path d="M4 13.500C4 8 7.500 4 12 4s8 4 8 9.500z"/><path d="M7.200 10.800c1.400-3 2.800-3 3.200-1.200s1.800 1.800 2.600-.4 2.200-2 3.600 1" fill="none" stroke="var(--c-btn,#fff)" stroke-width="1.700" stroke-linecap="round"/><path d="M2.500 14.500h19l-2.300 5.200a2 2 0 0 1-1.800 1.300H6.600a2 2 0 0 1-1.800-1.300z" opacity=".6"/>`,
    box: `<path d="M4.500 2.500h15a1.500 1.500 0 0 1 1.500 1.500v6H3V4a1.500 1.500 0 0 1 1.500-1.500z" opacity=".5"/><g stroke="var(--c-btn,#fff)" stroke-width="1.300"><circle cx="7" cy="11" r="3.400"/><circle cx="17" cy="11" r="3.400"/><circle cx="12" cy="10.400" r="3.600"/></g><path d="M2 12.800h20V19a2.500 2.500 0 0 1-2.500 2.500h-15A2.500 2.500 0 0 1 2 19z"/><path d="M12 18.800l-2.300-2.100c-1.300-1.400.9-3 2.300-1.400 1.400-1.600 3.600 0 2.300 1.400z" ${DOT}/>`,
    ore: `<path d="M2 17.500l2.200-7.800L10.500 4l7 1.800 4.500 7-1.700 6.700a2 2 0 0 1-1.900 1.500H4.300a2 2 0 0 1-2-2.300z"/><path d="M9.500 7.500l4-1 2 3.200-3.400 2.300-3.600-1.500zM14.500 13.500l4-.8.8 3.400-3.300 1.900-2.600-1.700zM5.800 13.500l3.200.7.6 3.200-3.900.5-.7-2z" ${DOT}/>`,
    bar: `<path d="M8.700 3.500h6.600l2.500 7.500H6.200z" opacity=".6"/><path d="M4.200 12.800h6l1.200 7.200H1.600zM13.800 12.800h6l2.600 7.200h-9.800z"/><path d="M5.600 15h3M15.500 15h3" stroke="var(--c-btn,#fff)" stroke-width="1.500" stroke-linecap="round"/>`,
    gear: `<rect x="9.900" y="1.300" width="4.200" height="21.400" rx="1.300" transform="rotate(0 12 12)"/><rect x="9.900" y="1.300" width="4.200" height="21.400" rx="1.300" transform="rotate(45 12 12)"/><rect x="9.900" y="1.300" width="4.200" height="21.400" rx="1.300" transform="rotate(90 12 12)"/><rect x="9.900" y="1.300" width="4.200" height="21.400" rx="1.300" transform="rotate(135 12 12)"/><circle cx="12" cy="12" r="7.600"/><circle cx="12" cy="12" r="3.300" ${DOT}/>`,
    robot: `<path d="M11.100 3h1.800v4h-1.800z"/><circle cx="12" cy="2.900" r="1.900"/><rect x="1" y="10" width="3" height="6.500" rx="1.500" opacity=".6"/><rect x="20" y="10" width="3" height="6.500" rx="1.500" opacity=".6"/><rect x="4" y="6" width="16" height="13.500" rx="4"/><circle cx="8.800" cy="11.200" r="2" ${DOT}/><circle cx="15.200" cy="11.200" r="2" ${DOT}/><path d="M8.500 15.800h7" stroke="var(--c-btn,#fff)" stroke-width="1.700" stroke-linecap="round"/><rect x="7" y="20.300" width="10" height="2.500" rx="1.200" opacity=".6"/>`,
    pumpkin: `<path d="M12 6.500c1.500-1.300 3.700-1.300 5-.2 3 .3 5 3.400 5 7.200 0 4.500-2.600 8-6 8-1.400 0-2.700-.6-4-.6s-2.600.6-4 .6c-3.400 0-6-3.500-6-8 0-3.800 2-6.900 5-7.200 1.300-1.100 3.500-1.100 5 .2z"/><path d="M10.800 6.500c0-2 .6-3.600 2.600-4.500l1 1.700c-1 .5-1.300 1.400-1.300 2.800z"/><path d="M8.800 8.800c-1.700 3-1.700 6.700 0 9.800M15.200 8.800c1.700 3 1.700 6.700 0 9.800M12 8.500v10.500" fill="none" stroke="var(--c-btn,#fff)" stroke-width="1.400" stroke-linecap="round"/>`,
    jack: `<path d="M12 6.500c1.500-1.300 3.700-1.300 5-.2 3 .3 5 3.400 5 7.200 0 4.500-2.600 8-6 8-1.400 0-2.700-.6-4-.6s-2.600.6-4 .6c-3.400 0-6-3.500-6-8 0-3.800 2-6.900 5-7.200 1.300-1.100 3.500-1.100 5 .2z"/><path d="M10.800 6.500c0-2 .6-3.600 2.600-4.500l1 1.700c-1 .5-1.300 1.400-1.300 2.800z"/><path d="M6 12.800l2.500-3.300 2.500 3.300zM13 12.800l2.500-3.300 2.500 3.300zM5.300 14.800h13.400c-.6 2.700-3.300 4.200-6.700 4.200s-6.100-1.500-6.700-4.200z" ${DOT}/><path d="M9 14.500h2v1.700H9zM13.500 17h2v2.200h-2z"/>`,
    mask: `<path d="M1.500 9.500c1 1 2 1.300 3 1.300v3M22.500 9.500c-1 1-2 1.300-3 1.300v3" fill="none" stroke="currentColor" stroke-width="1.600" opacity=".6"/><path d="M4 6l2.500-4 3 3h5l3-3L20 6c.7 2 .8 4 .5 6.300C20 17.500 16.500 21.500 12 21.500S4 17.500 3.500 12.300C3.200 10 3.300 8 4 6z"/><circle cx="8.300" cy="10.300" r="2.100" ${DOT}/><circle cx="15.700" cy="10.300" r="2.100" ${DOT}/><path d="M7 14.500l2 1.500 2-1.200h2l2 1.200 2-1.500c-.5 3-2.500 4.600-5 4.600s-4.500-1.600-5-4.600z" ${DOT}/>`,
    costume: `<path d="M7 5L6 1l4 2h4l4-2-1 4c.5 1 .5 3-.4 4.200H7.400C6.500 8 6.500 6 7 5z"/><path d="M8 10h8c1 .2 1.800.6 2.600 1.300l3.400 4.500-2.700 2-2.300-2.600V22h-4v-3h-2v3H7v-6.800l-2.300 2.600-2.700-2 3.400-4.500C6.200 10.600 7 10.200 8 10z" opacity=".75"/><circle cx="10" cy="5.800" r="1.200" ${DOT}/><circle cx="14" cy="5.800" r="1.200" ${DOT}/><path d="M9.500 13h5M9.500 15.600h5" stroke="var(--c-btn,#fff)" stroke-width="1.500" stroke-linecap="round"/>`,
    rock: `<path d="M9.500 1l3.500 3.800V14H6V4.800zM17 5l2.800 3v7h-5.600V8z" opacity=".7"/><path d="M1.500 20c0-5 4-8.500 10.500-8.500S22.500 15 22.500 20a2 2 0 0 1-2 2h-17a2 2 0 0 1-2-2z" stroke="var(--c-btn,#fff)" stroke-width="1.200"/><circle cx="8" cy="17.500" r="1.900" ${DOT}/><circle cx="15.500" cy="16" r="1.300" ${DOT}/>`,
    fuel: `<rect x="8" y="1.500" width="8" height="3.500" rx="1.200" opacity=".6"/><rect x="5" y="5" width="14" height="17.500" rx="3.500"/><rect x="7.800" y="8" width="8.400" height="11.500" rx="1.800" ${DOT}/><path d="M12 9.300c1.800 2.200 2.800 3.700 2.800 5.300a2.800 2.800 0 0 1-5.600 0c0-1.600 1-3.100 2.800-5.300z"/>`,
    rocket: `<g transform="translate(0 0) scale(1)"><path d="M7.500 12c-2 1-3.200 3-3.200 6l3.600-1.500zM16.500 12c2 1 3.200 3 3.200 6l-3.600-1.500z" opacity=".6"/><path d="M12 1.500c3.500 2.400 5 6 5 9.800 0 2.400-.5 4.600-1.300 6.700H8.300C7.500 15.900 7 13.700 7 11.300c0-3.800 1.500-7.400 5-9.800z"/><circle cx="12" cy="10" r="2.500" ${DOT}/><path d="M10 19.200h4l-2 3.800z" opacity=".6"/></g>`,
    fleet: `<g transform="translate(-1.2 6.2) scale(0.62)"><path d="M7.500 12c-2 1-3.200 3-3.200 6l3.600-1.500zM16.500 12c2 1 3.200 3 3.200 6l-3.600-1.500z" opacity=".6"/><path d="M12 1.500c3.500 2.400 5 6 5 9.800 0 2.400-.5 4.600-1.300 6.700H8.300C7.500 15.900 7 13.700 7 11.300c0-3.800 1.500-7.400 5-9.800z"/><circle cx="12" cy="10" r="2.500" ${DOT}/><path d="M10 19.200h4l-2 3.800z" opacity=".6"/></g><g transform="translate(10.4 6.2) scale(0.62)"><path d="M7.500 12c-2 1-3.200 3-3.200 6l3.600-1.500zM16.500 12c2 1 3.200 3 3.200 6l-3.600-1.500z" opacity=".6"/><path d="M12 1.500c3.500 2.400 5 6 5 9.800 0 2.400-.5 4.600-1.300 6.700H8.300C7.500 15.900 7 13.700 7 11.300c0-3.800 1.500-7.400 5-9.800z"/><circle cx="12" cy="10" r="2.500" ${DOT}/><path d="M10 19.200h4l-2 3.800z" opacity=".6"/></g><g transform="translate(2.4 -0.6) scale(0.8)" stroke="var(--c-btn,#fff)" stroke-width="1.300"><path d="M7.500 12c-2 1-3.200 3-3.200 6l3.600-1.500zM16.500 12c2 1 3.200 3 3.200 6l-3.600-1.500z" opacity=".6"/><path d="M12 1.500c3.500 2.400 5 6 5 9.800 0 2.400-.5 4.600-1.300 6.700H8.300C7.500 15.900 7 13.700 7 11.300c0-3.800 1.500-7.400 5-9.800z"/><circle cx="12" cy="10" r="2.500" ${DOT}/><path d="M10 19.200h4l-2 3.800z" opacity=".6"/></g><rect x="1" y="20.600" width="22" height="2.400" rx="1.200"/>`,
    crate: `<rect x="3" y="4" width="18" height="17" rx="3"/><path d="M3.500 9.500h17M12 10v10.500" stroke="var(--c-btn,#fff)" stroke-width="1.800"/>`, // any station without a picture yet
    butterfly: '<g stroke="#8F5A0A" stroke-width="1.300" stroke-linejoin="round"><path d="M11.500 11C9.500 5 4.500 2.800 2.600 4.600 1 6.300 2.500 12.800 11.500 12.600zM12.500 11c2-6 7-8.200 8.900-6.400 1.600 1.700.1 8.200-8.900 8z" fill="#F7C948"/><path d="M11.500 12.600c-5.500 0-7.500 3-6.200 5.800 1.200 2.500 5.200 2 6.200-3.400zM12.500 12.600c5.500 0 7.500 3 6.200 5.800-1.200 2.500-5.200 2-6.200-3.400z" fill="#F2A93B"/></g><path d="M12 9v9M12 9c-.2-2-1-3.400-2.400-4.200M12 9c.2-2 1-3.400 2.400-4.200" fill="none" stroke="#6B3F08" stroke-width="1.700" stroke-linecap="round"/>',
    lock: '<path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="2.2"/><rect x="5" y="10.5" width="14" height="10" rx="3"/>',
    ferry: '<path d="M3 14h18l-2.2 4.6c-.4.9-1.2 1.4-2.2 1.4H7.4c-1 0-1.8-.5-2.2-1.4z"/><path d="M6 12.5V9a1.5 1.5 0 0 1 1.5-1.5h9A1.5 1.5 0 0 1 18 9v3.5z" opacity=".6"/><rect x="13" y="3" width="3" height="4" rx=".8"/>',
    glove: '<path d="M6 11.5V7.2a1.5 1.5 0 0 1 3 0V5a1.5 1.5 0 0 1 3 0v-.2a1.5 1.5 0 0 1 3 0V7a1.5 1.5 0 0 1 3 0v6.5c0 2-1 3-1.5 4h-8C7 16 5.5 15 4 12.8c-.9-1.4.9-2.6 2-1.3z"/><rect x="7.8" y="18.5" width="9.2" height="3" rx="1.4" opacity=".6"/>',
    coin: '<circle cx="12" cy="12" r="10.5" fill="#D99A22"/><circle cx="12" cy="11.2" r="9.7" fill="#F7C948"/><circle cx="12" cy="11.2" r="6.6" fill="none" stroke="#D99A22" stroke-width="1.5"/><path d="M12 8.2v6" stroke="#B57A12" stroke-width="2.2" stroke-linecap="round"/>',
    star: '<path d="M12 2.8c.5 0 .9.3 1.1.7l2.2 4.7 5.1.7c1 .1 1.4 1.4.7 2.1l-3.7 3.6.9 5.1c.2 1-.9 1.8-1.8 1.3L12 18.5 7.5 21c-.9.5-2-.3-1.8-1.3l.9-5.1L2.9 11c-.7-.7-.3-2 .7-2.1l5.1-.7 2.2-4.7c.2-.4.6-.7 1.1-.7z"/>',
    sliders: '<g fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 7h7M17 7h3M4 17h3M13 17h7"/><circle cx="14" cy="7" r="2.6"/><circle cx="10" cy="17" r="2.6"/></g>',
    close: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
    bolt: '<path d="M13.6 2.5 5 13.2c-.4.5 0 1.2.6 1.2h4.8l-1 6.6c-.1.8.9 1.2 1.4.6L19.2 11c.4-.5 0-1.2-.6-1.2h-4.7l1-6.7c.1-.8-.8-1.2-1.3-.6z"/>',
    pause: '<rect x="6" y="5" width="4" height="14" rx="1.8"/><rect x="14" y="5" width="4" height="14" rx="1.8"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>',
    person: '<circle cx="12" cy="8" r="4.3"/><path d="M4 20c0-4.2 3.4-6.6 8-6.6s8 2.4 8 6.6c0 .6-.4 1-1 1H5c-.6 0-1-.4-1-1z"/>',
    tap: '<path d="M9.5 11V5.2a1.7 1.7 0 0 1 3.4 0V10l4.7 1c1.2.2 2 1.3 1.8 2.5l-.8 5a3.5 3.5 0 0 1-3.4 3h-3.5c-1 0-2-.5-2.6-1.3l-3.6-4.8c-.9-1.2.6-2.7 1.8-1.9z"/>'
  };
  const icon = (name, cls) => `<svg class="i ${cls || ''}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">${ICON[name] || ICON.crate}</svg>`;

  function mix(hex, other, t) { // t = share of other
    const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), a = p(hex), b = p(other);
    return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, '0')).join('');
  }
  const lum = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4))).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
  const INK_LUM = lum('#3B3346'), readable = hex => (lum(hex) + 0.05) / (INK_LUM + 0.05) >= 4.6;
  function tint(el, color) {
    let pale = 0.36; while (pale < 0.8 && !readable(mix(color, '#ffffff', pale))) pale += 0.04; // dark colours need a lighter button
    el.style.setProperty('--c', color);
    el.style.setProperty('--c-soft', mix(color, '#ffffff', 0.78));
    el.style.setProperty('--c-btn', mix(color, '#ffffff', pale));
    el.style.setProperty('--c-edge', mix(color, '#3B3346', 0.18));
  }

  // ---------- How each district dresses the interface ----------
  // To add one: give it a line here (words for its opening card, a pale panel colour), its four station icons in ICON,
  // and a tune in TW.MUSIC. All optional: without a line the panel takes a pale shade of the district's own colour.
  const LOOK = {
    toytown: {},
    harbor: { blurb: `A seaside bakery that runs alongside Toy Town. When the ferry docks, everything here sells for ×${TW.DATA.ferry.mult}.` },
    jungle: { blurb: 'A sunny chocolate works among the cocoa trees. Catch golden butterflies and every station here makes more.', panel: '#D9EDCB' },
    canyon: { blurb: 'A red-rock canyon where ore becomes metal, metal becomes gears and gears become friendly robots.', panel: '#CDEBEC' },
    carnival: { blurb: 'A fairground of friendly monsters. Grow pumpkins, carve them, and turn their grins into masks and costumes.', panel: '#FFE0B8' },
    space: { blurb: 'A bright base on the moon. Turn glowing crystals into fuel, build rockets and send up whole fleets.', panel: '#D5E3FF' }
  };
  function panelColors(d) { // null keeps the cream of the stylesheet
    const look = LOOK[d.id]; if (look && !look.panel) return null;
    const reads = (hex, ink) => (lum(hex) + 0.05) / (lum(ink) + 0.05) >= 4.6;
    let bg = look ? look.panel : mix(d.color, '#ffffff', 0.8); while (!reads(bg, '#4F4659')) bg = mix(bg, '#ffffff', 0.15);
    let seg = mix(bg, '#3B3346', 0.1); while (!reads(seg, '#5E546A')) seg = mix(seg, '#ffffff', 0.15);
    return { bg, seg, dock: mix(bg, '#ffffff', 0.5), teaser: mix(bg, '#ffffff', 0.6), thumb: mix(bg, '#3B3346', 0.32), soft: '#4F4659' };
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

    const dists = D.districts, distOf = id => dists.find(d => d.id === id), inDist = id => defs.filter(d => d.district === id);
    let amount = 1, dirty = true, slowT = 1, fastT = 1, shownCoins = null, shown = dists[0].id;

    // ---------- Shell ----------
    root.innerHTML = '';
    const toasts = el('<div class="toasts" role="status" aria-live="polite"></div>');
    const hint = el(`<div class="hint" hidden><span class="hint-icon">${icon('tap')}</span><p role="status"></p><button type="button" class="hint-skip">Skip tips</button></div>`);
    const face = id => inDist(id).slice(-1)[0].id; // a district is known by the last thing it makes
    const tabs = el(`<nav class="tabs" aria-label="Districts" hidden>${dists.map(d => `<button type="button" data-d="${d.id}" title="${d.name}"><span class="tab-i">${icon(face(d.id))}<span class="tab-lock">${icon('lock')}</span></span><span class="tab-n">${d.name}</span><span class="badge" hidden></span></button>`).join('')}<span class="more" role="img" hidden>${icon('lock')}<span></span></span></nav>`);
    const foot = el('<div class="foot"></div>');
    const panel = el(`
      <section class="panel" aria-label="Your works">
        <header class="top">
          <div class="bank">
            <div class="coins">${icon('coin', 'coin-big')}<span class="coins-n" aria-hidden="true">0</span><span class="sr coins-sr"></span></div>
            <div class="income"><span class="income-n"></span><span class="stars" hidden>${icon('star')}<span></span></span></div>
          </div>
          <button type="button" class="franchise" aria-label="Open a new franchise" hidden><strong>Franchise</strong><small></small></button>
          <button type="button" class="round settings-btn" aria-label="Settings">${icon('sliders')}</button>
        </header>
        <div class="order" role="group" aria-label="Order" hidden>
          <button type="button" class="chip order-chip"></button>
          <div class="order-text"><strong class="order-title"></strong><span class="order-sub"><span class="order-reward"></span><span class="order-time"></span></span></div>
          <button type="button" class="btn order-go"></button>
          <button type="button" class="order-x" aria-label="Turn down this order">${icon('close')}</button>
          <span class="bar order-bar"><i></i></span>
        </div>
        <div class="list">
          <section class="taps" aria-label="Tapping">
            <button type="button" class="btn can tap"><svg class="ring" viewBox="0 0 56 56" aria-hidden="true"><circle class="track" cx="28" cy="28" r="25"/><circle class="go" cx="28" cy="28" r="25" pathLength="100"/></svg><span class="tap-i"></span><span class="what"><strong></strong><small></small></span><span class="streak"><span class="bar"><i></i></span><span class="streak-n"></span></span></button>
            <button type="button" class="btn gloves"><i class="fill"></i><span class="what"><strong></strong><small></small></span><span class="cost"><span class="price">${icon('coin')}<span></span></span><small hidden></small></span></button>
          </section>
          <section class="twist" hidden>
            <span class="chip"></span><div class="twist-text"><strong></strong><small></small></div>
            <button type="button" class="btn twist-go" hidden></button><span class="bar"><i></i></span>
          </section>
          <section class="card opener" hidden>
            <div class="head"><span class="chip"></span><div class="facts"><h2></h2><p class="stock">A new district</p></div></div>
            <p class="opener-text"></p><ul class="needs"></ul>
            <button type="button" class="btn open-d"><i class="fill"></i><span class="what"><strong></strong></span><span class="cost"><span class="price">${icon('coin')}<span></span></span><small></small></span></button>
          </section>
        </div>
        <footer class="dock" hidden>
          <button type="button" class="btn boost"><i class="fill"></i>${icon('bolt')}<span class="what"><strong></strong><small></small></span></button>
          <div class="seg" role="group" aria-label="Levels to buy at once">
            <button type="button" data-n="1" aria-label="Buy 1 at a time">×1</button><button type="button" data-n="10" aria-label="Buy 10 at a time">×10</button><button type="button" data-n="max" aria-label="Buy as many as you can">Max</button>
          </div>
        </footer>
      </section>`);
    foot.append(toasts, hint); root.append(tabs, foot, panel);
    const q = s => panel.querySelector(s);
    const ui = {
      coins: q('.coins-n'), coinsSr: q('.coins-sr'), coinIcon: q('.coin-big'), income: q('.income-n'), stars: q('.stars'), starsN: q('.stars span'),
      list: q('.list'), dock: q('.dock'), boost: q('.boost'), boostT: q('.boost strong'), boostS: q('.boost small'), boostFill: q('.boost .fill'),
      order: q('.order'), oChip: q('.order-chip'), oTitle: q('.order-title'), oReward: q('.order-reward'), oTime: q('.order-time'), oGo: q('.order-go'), oX: q('.order-x'), oBar: q('.order-bar i'),
      fr: q('.franchise'), frS: q('.franchise small'),
      twist: q('.twist'), twI: q('.twist .chip'), twT: q('.twist strong'), twS: q('.twist small'), twGo: q('.twist-go'), twBar: q('.twist .bar i'),
      taps: q('.taps'), tap: q('.tap'), tapI: q('.tap-i'), tapT: q('.tap strong'), tapS: q('.tap small'), tapGo: q('.tap .go'), streak: q('.streak i'), streakN: q('.streak-n'),
      gloves: q('.gloves'), opener: q('.opener'), settings: q('.settings-btn')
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

    // ---------- Tapping: acts on press, not release, so fast fingers are never ignored ----------
    let tapId = defs[0].id, tapAt = -9, clock = 0;
    function doTap(id, node) {
      const x = st().stations[id]; if (!(x.level > 0)) return;
      if (engine.tapStation(id)) {
        tapAt = clock; if (x.level > 0) tapId = id;
        if (!calm() && node.animate) node.animate([{ transform: 'scale(.95)' }, { transform: 'scale(1)' }], { duration: 110, easing: 'ease-out' });
      } else if (st().stations[id].starved) refuse(node);
      dirty = true;
    }
    function tappable(node, idOf) {
      node.addEventListener('pointerdown', e => { if (e.button === 0) doTap(idOf(), node); });
      node.addEventListener('click', e => { if (e.detail === 0) doTap(idOf(), node); }); // keyboard and assistive tech
      node.addEventListener('contextmenu', e => e.preventDefault());
    }
    // The big button serves the station that needs hands most; it never switches in the middle of a streak.
    function tapTarget() {
      const list = inDist(shown).filter(d => st().stations[d.id].level > 0), now = list.find(d => d.id === tapId);
      const hands = list.filter(d => !st().stations[d.id].auto), able = hands.find(d => !st().stations[d.id].starved);
      if (now && clock - tapAt < 1.5 && !st().stations[tapId].starved) return tapId;
      return (able || now || hands[0] || list[0] || { id: tapId }).id;
    }
    tappable(ui.tap, () => tapId);
    const glove = { b: ui.gloves, title: q('.gloves strong'), gain: q('.gloves .what small'), price: q('.gloves .price span'), wait: q('.gloves .cost small'), fill: q('.gloves .fill') };
    ui.gloves.addEventListener('click', () => { if (engine.buyGloves()) pop(ui.gloves, 1.05); else refuse(ui.gloves); dirty = true; });
    function paintTaps() {
      const t = st().tap, on = st().districts[shown].open; show(ui.taps, on); if (!on) return;
      tapId = tapTarget(); const d = defs.find(x => x.id === tapId);
      if (changed(ui.tap, 'for', tapId)) { tint(ui.tap, d.color); ui.tapI.innerHTML = icon(tapId); text(ui.tapT, `Tap ${d.name}`); }
      paintStreak();
      const cost = engine.glovesCost(), max = !(cost < Infinity);
      text(glove.title, t.gloves ? `Gloves ${t.gloves}` : 'Gloves'); text(glove.gain, max ? 'Fully upgraded' : `+${Math.round(D.tap.gloves.perLevel * 100)}% tap power`);
      show(glove.price.parentNode.parentNode, !max);
      if (max) { cls(ui.gloves, 'can', false); attr(ui.gloves, 'aria-disabled', 'true'); prop(glove.fill, '--f', '0'); } else paintPrice(glove, cost);
    }
    function paintStreak() {
      const t = st().tap, max = D.tap.streak.max;
      text(ui.tapS, `Power ×${t.power.toFixed(1)}`); text(ui.streakN, t.streak > 1.04 ? `streak ×${t.streak.toFixed(1)}` : 'tap fast');
      prop(ui.streak, '--f', frac((t.streak - 1) / (max - 1))); cls(ui.tap, 'hot', t.streak > max - 0.05);
    }

    // ---------- Station cards ----------
    const outScale = level => level * Math.pow(2, D.milestones.filter(m => m <= level).length);
    const priceHTML = `<span class="cost"><span class="price">${icon('coin')}<span></span></span><small></small></span>`;
    const cards = {};
    defs.forEach((d, i) => {
      const prev = d.need ? defs[i - 1] : null;
      const node = el(`
        <article class="card" hidden aria-label="${d.name}">
          <div class="head">
            <button type="button" class="run" aria-label="Tap the ${d.name}">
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
          <div class="head"><span class="chip">${icon(d.id)}</span><div class="facts"><h2>${d.name}</h2><p>${prev ? `Turns ${count(d.need, prev.good)} into ${count(1, d.good)}` : `Makes ${lower(d.good)}`}</p></div></div>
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
      tappable(c.run, () => d.id);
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
      const good = lower(c.d.good), each = x.auto ? x.outPerCycle / x.cycleTime : x.outPerCycle;
      text(c.lv, 'Level ' + fmt(x.level));
      cls(c.rate, 'waiting', x.starved);
      text(c.rateT, x.starved ? 'Waiting for ' + lower(c.prev ? c.prev.good : 'supplies') : x.auto ? `${fmt(each)} ${good}/s` : `${count(each, c.d.good)} per batch`);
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
      text(c.buy.gain, `+${gain < 0.05 ? gain.toFixed(2) : fmt(gain)} ${x.auto ? 'per second' : 'per batch'}`);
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
      const on = s.totalEarned >= 100 || s.stars > 0 || s.stations[defs[0].id].auto || s.stations[defs[1].id].level > 0;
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
    ui.oChip.addEventListener('click', () => { const o = st().order; if (o) { click(); showDistrict(cards[o.goodId].d.district); } });
    function paintOrder() {
      const o = st().order; show(ui.order, o); if (!o) return;
      const d = cards[o.goodId].d, stock = Math.floor(st().stations[o.goodId].stock + 1e-6), ready = stock >= o.amount;
      if (changed(ui.order, 'good', d.id)) { tint(ui.order, d.color); ui.oChip.innerHTML = icon(d.id); ui.oChip.setAttribute('aria-label', `Show the ${d.name}`); }
      text(ui.oTitle, count(o.amount, d.good));
      text(ui.oReward, `Pays ${fmt(o.reward)}`);
      text(ui.oTime, `${duration(o.timeLeft)} left`);
      cls(ui.oGo, 'can', ready); attr(ui.oGo, 'aria-disabled', String(!ready));
      text(ui.oGo, ready ? 'Deliver' : `${fmt(stock)} / ${fmt(o.amount)}`);
      attr(ui.oGo, 'aria-label', ready ? 'Deliver the order' : `${fmt(stock)} of ${fmt(o.amount)} ready`);
      prop(ui.oBar, '--f', frac(o.timeLeft / o.duration));
    }

    // ---------- Districts ----------
    const tabBtns = [...tabs.querySelectorAll('button')], starsUp = new Map(), more = tabs.querySelector('.more');
    tabBtns.forEach(b => tint(b, distOf(b.dataset.d).color));
    tabBtns.forEach(b => b.addEventListener('click', () => { click(); showDistrict(b.dataset.d); }));
    function dress(id) {
      const html = document.documentElement, c = panelColors(distOf(id)); html.dataset.district = id;
      ['bg', 'seg', 'dock', 'teaser', 'thumb', 'soft'].forEach(k => { if (c) html.style.setProperty('--p-' + k, c[k]); else html.style.removeProperty('--p-' + k); });
    }
    function showDistrict(id) { // the one place that moves world, music and cards together
      if (!distOf(id)) return;
      shown = id; tapAt = -9;
      if (world && world.setDistrict) world.setDistrict(id);
      if (audio && audio.setDistrict) audio.setDistrict(id);
      dress(id);
      ui.list.scrollTop = 0; refresh();
    }
    function paintTabs() {
      const s = st(), on = s.stars > 0 || s.stations[defs[1].id].level > 0 || dists.some((d, i) => i && s.districts[d.id].open);
      show(tabs, on); cls(root, 'has-tabs', on);
      // Open districts and the next one to open get a button; the rest are only a promise of more.
      const next = dists.findIndex(d => !s.districts[d.id].open); let far = 0;
      tabBtns.forEach((b, i) => {
        const d = distOf(b.dataset.d), open = s.districts[d.id].open, ready = !open && engine.canOpenDistrict(d.id).ok, here = d.id === shown;
        attr(b, 'aria-pressed', String(here)); cls(b, 'locked', !open && !ready);
        const seen = open || here || i === next; show(b, seen); if (!seen) far++;
        const docked = d.twist === 'ferry' && open && s.ferry.docked, fly = d.twist === 'starfall' && open && !here && starsUp.size > 0;
        const badge = b.querySelector('.badge'), kind = docked ? 'ferry' : fly ? 'fly' : ready ? 'ready' : '';
        show(badge, kind); if (kind && changed(badge, 'kind', kind)) badge.innerHTML = kind === 'ferry' ? `×${D.ferry.mult}` : kind === 'fly' ? icon('butterfly') : 'New';
        attr(b, 'aria-label', d.name + (open ? '' : ', locked') + (docked ? ', ferry docked' : fly ? ', a golden butterfly is here' : ready ? ', ready to open' : ''));
      });
      show(more, far); if (far) { text(more.lastElementChild, '+' + far); attr(more, 'aria-label', `${far} more ${far === 1 ? 'district' : 'districts'} to discover`); attr(more, 'title', `${far} more to discover`); }
    }
    const op = { box: ui.opener, chip: q('.opener .chip'), name: q('.opener h2'), blurb: q('.opener-text'), needs: q('.needs'), b: q('.open-d'), title: q('.open-d strong'), price: q('.open-d .price span'), wait: q('.open-d .cost small'), fill: q('.open-d .fill') };
    op.b.addEventListener('click', () => {
      if (!engine.openDistrict(shown)) return refuse(op.b);
      ui.list.scrollTop = 0; refresh(); ui.tap.focus({ preventScroll: true });
    });
    function paintOpener() {
      const s = st(), d = distOf(shown), open = s.districts[shown].open; show(op.box, !open); if (open) return;
      const need = engine.canOpenDistrict(shown), k = dists.indexOf(d);
      if (changed(op.box, 'for', shown)) {
        tint(op.box, d.color); op.chip.innerHTML = icon(face(shown)); text(op.name, d.name); text(op.blurb, `${(LOOK[shown] || {}).blurb || ''} Opening it makes goods from your earlier districts sell for ×${D.neighborBonus}.`.trim()); text(op.title, 'Open');
        op.needs.innerHTML = ''; op.rows = {};
        const row = (key, label) => { const li = el(`<li><span class="tick">${icon('check')}</span><span>${label}</span><span class="sr"></span></li>`); op.needs.append(li); op.rows[key] = li; };
        row('coins', `${fmt(d.cost).replace(/\.0+(?=[A-Z])/, '')} coins`);
        if (d.stars) row('stars', `${fmt(d.stars)} ${d.stars === 1 ? 'star' : 'stars'}, earned by opening a new franchise`);
        if (k > 1) row('prev', `${dists[k - 1].name} open`);
      }
      const met = { coins: !(need.needCoins > 0), stars: !(need.needStars > 0), prev: !need.needPrev };
      Object.keys(op.rows).forEach(key => { cls(op.rows[key], 'met', met[key]); text(op.rows[key].lastElementChild, met[key] ? ', done' : ', still needed'); });
      paintPrice(op, d.cost); cls(op.b, 'can', need.ok); attr(op.b, 'aria-disabled', String(!need.ok));
      if (met.coins && !need.ok) text(op.wait, met.stars ? '' : need.needStars === 1 ? 'needs a star' : `needs ${fmt(need.needStars)} stars`);
    }

    // Ferry and golden butterflies: one strip above the cards of their own district.
    const flip = want => inDist(shown).forEach(d => { const x = st().stations[d.id]; if (x.level > 0 && !!x.selling !== want) engine.toggleSelling(d.id); });
    ui.twGo.addEventListener('click', () => { flip(ui.twGo.dataset.want === 'sell'); click(); refresh(); });
    function paintTwist() {
      const s = st(), d = distOf(shown), on = d.twist && s.districts[shown].open; show(ui.twist, on); if (!on) return;
      if (changed(ui.twist, 'for', shown)) { tint(ui.twist, d.color); ui.twI.innerHTML = icon(d.twist === 'ferry' ? 'ferry' : 'butterfly'); }
      if (d.twist === 'ferry') {
        const f = s.ferry, open = inDist(shown).filter(x => s.stations[x.id].level > 0), held = open.filter(x => !s.stations[x.id].selling).length;
        cls(ui.twist, 'live', f.docked);
        text(ui.twT, f.docked ? `Ferry is in: ×${D.ferry.mult} prices` : `Ferry in ${duration(f.timeLeft)}`);
        text(ui.twS, f.docked ? `Leaves in ${duration(f.timeLeft)}` : held ? `Saving goods for ×${D.ferry.mult} prices` : `Hold your goods and sell them at ×${D.ferry.mult}`);
        const want = f.docked ? 'sell' : held ? 'sell' : 'hold';
        show(ui.twGo, f.docked ? held : true); cls(ui.twGo, 'can', f.docked || !held); attr(ui.twGo, 'data-want', want); text(ui.twGo, want === 'sell' ? 'Sell all' : 'Hold all');
        prop(ui.twBar, '--f', frac(f.docked ? f.timeLeft / D.ferry.stay : 1 - f.timeLeft / D.ferry.interval));
      } else {
        const g = s.starfall, lit = g.glow > 0; cls(ui.twist, 'live', lit); show(ui.twGo, false);
        text(ui.twT, lit ? `Sugar rush: +${Math.round(g.glow * D.starfall.glowPer * 100)}% output` : 'Catch a golden butterfly');
        text(ui.twS, lit ? g.glow < D.starfall.glowMax ? `${g.glow} of ${D.starfall.glowMax} caught. Catch more to keep it up` : 'That’s the most. Catch more to keep it up' : `Each one adds ${Math.round(D.starfall.glowPer * 100)}% output here for a while`);
        prop(ui.twBar, '--f', frac(g.glow / D.starfall.glowMax));
      }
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
      <dl><div><dt>You keep</dt><dd>Your stars and settings</dd></div><div><dt>You start over with</dt><dd>Coins, gloves, stations, helpers and new districts</dd></div></dl>
      <div class="row"><button type="button" class="btn plain" data-close>Not yet</button><button type="button" class="btn main can go-fr">Open franchise</button></div>`);
    ui.fr.addEventListener('click', () => {
      const n = engine.pendingStars(), total = st().stars + n;
      fr.querySelector('.lead').textContent = `You earn ${fmt(n)} ${n === 1 ? 'star' : 'stars'}. With ${fmt(total)} in total, everything sells for ${fmt(total * 10)}% more, for good.`;
      open(fr);
    });
    fr.querySelector('.go-fr').addEventListener('click', () => { fr.close(); if (engine.franchise()) { starsUp.clear(); showDistrict(dists[0].id); } });

    const opt = (k, label, note) => `<button type="button" class="opt" role="switch" data-k="${k}"><span><strong>${label}</strong>${note ? `<small>${note}</small>` : ''}</span><i></i></button>`;
    const slider = (k, label) => `<input type="range" class="vol" min="0" max="100" step="5" data-k="${k}" aria-label="${label}">`;
    const set = dialog('set', `
      <div class="sheet-top"><h2 id="set-t">Settings</h2><button type="button" class="round" data-close aria-label="Close settings">${icon('close')}</button></div>
      ${opt('music', 'Music')}${slider('musicVolume', 'Music volume')}${opt('sound', 'Sound effects')}${slider('soundVolume', 'Sound effects volume')}${opt('reducedMotion', 'Reduced motion', 'Less bouncing and movement')}
      <div class="saves"><div class="row"><button type="button" class="btn plain backup">Back up progress</button><button type="button" class="btn plain restore">Restore from file</button></div>
      <input type="file" class="save-file" accept=".json,application/json" aria-label="Backup file" hidden>
      <div class="code" hidden><textarea id="save-code" rows="3" spellcheck="false" autocomplete="off" aria-label="Backup code"></textarea><button type="button" class="btn plain use">Use this code</button></div>
      <div class="swap" hidden><p></p><div class="row"><button type="button" class="btn plain no">Keep current</button><button type="button" class="btn danger yes">Replace</button></div></div>
      <p class="save-note" role="status"></p></div>
      <div class="reset"><button type="button" class="btn plain ask">Start over from scratch</button>
      <div class="sure" hidden><p>This clears all progress, including your stars. It can’t be undone.</p><div class="row"><button type="button" class="btn plain no">Keep playing</button><button type="button" class="btn danger yes">Clear progress</button></div></div></div>`);
    const opts = [...set.querySelectorAll('.opt')], ask = set.querySelector('.ask'), sure = set.querySelector('.sure');
    const vols = [...set.querySelectorAll('.vol')], flagOf = v => v.dataset.k.replace('Volume', '');
    const paintOpts = () => {
      opts.forEach(b => attr(b, 'aria-checked', String(!!st().settings[b.dataset.k])));
      vols.forEach(v => { const n = Math.round((st().settings[v.dataset.k] || 0) * 100); if (+v.value !== n) v.value = n; prop(v, '--v', n + '%'); cls(v, 'off', !st().settings[flagOf(v)]); });
    };
    vols.forEach(v => {
      v.addEventListener('input', () => {
        engine.setSetting(v.dataset.k, v.value / 100); if (!st().settings[flagOf(v)]) engine.setSetting(flagOf(v), true);
        if (audio && audio.sync) audio.sync(); paintOpts();
      });
      v.addEventListener('change', () => { if (flagOf(v) === 'sound') click(); });
    });
    const confirming = v => { sure.hidden = !v; ask.hidden = v; };
    ui.settings.addEventListener('click', () => { confirming(false); offerSwap(null); saveNote(''); paintOpts(); open(set); });
    opts.forEach(b => b.addEventListener('click', () => {
      engine.setSetting(b.dataset.k, !st().settings[b.dataset.k]);
      if (audio && audio.sync) audio.sync();
      click(); paintOpts(); paintCalm();
    }));
    ask.addEventListener('click', () => { confirming(true); sure.querySelector('.no').focus(); });
    sure.querySelector('.no').addEventListener('click', () => { confirming(false); ask.focus(); });
    sure.querySelector('.yes').addEventListener('click', () => {
      set.close(); engine.reset(); local.set(HINT_KEY, null); step = 0; shownCoins = null; amount = 1; starsUp.clear(); showDistrict(dists[0].id);
      if (audio && audio.sync) audio.sync();
      [...live.keys()].forEach(drop); refresh();
    });

    // ---------- Backup: the save as a small file, and back again ----------
    const SAVE_KEY = 'tinyworks.save', fileIn = set.querySelector('.save-file'), swap = set.querySelector('.swap'), restoreB = set.querySelector('.restore');
    const saveNote = (m, bad) => { const n = set.querySelector('.save-note'); n.textContent = m; n.classList.toggle('bad', !!bad); };
    const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
    function readSave(raw) { // the parsed save, or null if this is not one of ours
      try { const s = JSON.parse(raw); return isObj(s) && isObj(s.state) && isObj(s.state.stations) && Number.isFinite(s.state.coins) ? s : null; } catch (e) { return null; }
    }
    let picked = null;
    function offerSwap(save) {
      picked = save; swap.hidden = !save; if (!save) return;
      const n = Number.isFinite(save.state.stars) ? save.state.stars : 0, when = Number.isFinite(save.t) ? new Date(save.t) : null;
      const from = when && !isNaN(when) ? ` from ${when.toLocaleDateString()}` : '';
      swap.querySelector('p').textContent = `This backup${from} has ${coinsText(save.state.coins)} coins${n > 0 ? ` and ${fmt(n)} ${n === 1 ? 'star' : 'stars'}` : ''}. It replaces your current progress, which can’t be undone.`;
      swap.querySelector('.no').focus();
    }
    // Hosted pages can't download files, so there the backup is a code to copy and paste.
    const hosted = !!window.TW_HOSTED, codeBox = set.querySelector('.code'), code = codeBox.querySelector('textarea'), use = codeBox.querySelector('.use');
    if (hosted) { set.querySelector('.backup').textContent = 'Copy backup code'; restoreB.textContent = 'Restore from code'; }
    use.addEventListener('click', () => {
      click(); let save = null; try { save = readSave(atob(code.value.trim())); } catch (e) { /* not a code */ }
      offerSwap(save); saveNote(save ? '' : 'That isn’t a Tiny Works backup code. Your progress hasn’t changed.', !save);
    });
    set.querySelector('.backup').addEventListener('click', () => {
      click(); offerSwap(null); codeBox.hidden = true;
      const raw = engine.save() ? local.get(SAVE_KEY) : null;
      if (!readSave(raw)) return saveNote('Your browser is blocking saved data, so there is nothing to back up.', true);
      if (hosted) {
        codeBox.hidden = false; use.hidden = true; code.readOnly = true; code.value = btoa(raw); code.focus(); code.select();
        const manual = () => saveNote('Copy the code above and keep it somewhere safe.');
        try { navigator.clipboard.writeText(code.value).then(() => saveNote('Code copied. Paste it somewhere safe, like a note to yourself.'), manual); } catch (e) { manual(); }
        return;
      }
      const d = new Date(), two = n => String(n).padStart(2, '0'), url = URL.createObjectURL(new Blob([raw], { type: 'application/json' }));
      const a = el(`<a download="tiny-works-${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}.json" hidden></a>`);
      a.href = url; set.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 10000);
      saveNote('Backup file created. Keep it somewhere safe.');
    });
    restoreB.addEventListener('click', () => { click(); offerSwap(null); saveNote(''); if (hosted) { codeBox.hidden = false; use.hidden = false; code.readOnly = false; code.value = ''; code.placeholder = 'Paste your backup code'; code.focus(); return; } fileIn.value = ''; fileIn.click(); });
    fileIn.addEventListener('change', async () => {
      const f = fileIn.files[0]; if (!f) return;
      let save = null; try { if (f.size < 1e6) save = readSave(await f.text()); } catch (e) { /* unreadable file */ }
      offerSwap(save); saveNote(save ? '' : 'That file isn’t a Tiny Works backup. Your progress hasn’t changed.', !save);
    });
    swap.querySelector('.no').addEventListener('click', () => { offerSwap(null); click(); restoreB.focus(); });
    swap.querySelector('.yes').addEventListener('click', () => {
      if (!picked) return;
      // Write and load in one go: nothing can autosave the old game in between.
      const raw = JSON.stringify(picked); local.set(SAVE_KEY, raw);
      if (local.get(SAVE_KEY) !== raw) { offerSwap(null); return saveNote('Your browser wouldn’t store the backup. Your progress hasn’t changed.', true); }
      const away = engine.load(); engine.save();
      codeBox.hidden = true; offerSwap(null); set.close(); step = 0; shownCoins = null; starsUp.clear(); [...live.keys()].forEach(drop); showDistrict(dists[0].id);
      if (audio && audio.sync) audio.sync();
      toast('restore', 'check', '#7CCBA2', 'Backup restored'); if (away && away.coins > 0) showOffline(away);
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
      const s = st(), w = s.stations[first.id], hire = first.helper, glovesAt = engine.glovesCost();
      if (step < 3 && (local.get(HINT_KEY) || w.auto || s.stars > 0 || s.stations[defs[1].id].level > 0)) step = 3;
      if (step === 0 && s.totalEarned >= 6) step = 1;
      if (step === 1 && s.tap.gloves > 0) step = 2;
      const msg = step === 0 ? (s.tap.streak > 1.3 ? 'Keep going! Quick taps build a streak' : `Tap the ${first.name} quickly to build a streak`)
        : step === 1 ? (s.coins >= glovesAt ? 'Buy gloves to make every tap stronger' : `Fast taps hit harder. Gloves cost ${costText(glovesAt)} coins`)
        : step === 2 ? (s.coins >= hire.cost ? `Hire ${hire.name} to keep the ${first.name} running` : `Add levels, then hire ${hire.name} for ${costText(hire.cost)} coins`) : '';
      show(hint, msg); if (msg) text(hintText, msg);
      const target = shown !== first.district ? null : step === 0 || (step === 1 && s.coins < glovesAt) ? ui.tap : step === 1 ? ui.gloves : step === 2 && s.coins >= hire.cost ? fc.hire.b : null;
      if (target !== glow) { if (glow) glow.classList.remove('glow'); if (target) target.classList.add('glow'); glow = target; }
    }
    hint.querySelector('button').addEventListener('click', () => { step = 3; local.set(HINT_KEY, 'off'); click(); paintHint(); });

    // ---------- Events ----------
    const def = id => cards[id].d, soon = () => { dirty = true; };
    ['buy', 'boostStart', 'boostEnd', 'gloves', 'ferryDock', 'ferryLeave', 'starCaught', 'glowEnd'].forEach(e => engine.on(e, soon));
    engine.on('hire', e => { soon(); say(`${def(e.id).helper.name} joined the ${def(e.id).name}`); });
    engine.on('unlock', e => { soon(); say(`The ${def(e.id).name} is open`); });
    engine.on('district', e => { soon(); toast('district', inDist(e.id)[0].id, distOf(e.id).color, `${distOf(e.id).name} is open`); });
    engine.on('star', e => { starsUp.set(e.id, clock + (e.life || D.starfall.life)); soon(); });
    engine.on('starCaught', e => { starsUp.delete(e.id); });
    engine.on('milestone', e => { soon(); toast('m' + e.id, e.id, def(e.id).color, `${def(e.id).name} hit level ${e.level}. Output doubled`); });
    engine.on('order', () => { soon(); pop(ui.oChip); });
    engine.on('orderDone', e => { soon(); toast('order', 'check', '#7CCBA2', `Delivered for ${fmt(e.reward)} coins`); pop(ui.coinIcon, 1.25); });
    engine.on('orderExpired', () => { soon(); toast('order', 'pause', '#B9AFC2', 'That order ran out of time'); });
    engine.on('franchise', () => { soon(); shownCoins = null; const n = st().stars; toast('franchise', 'star', '#F7C948', `Franchise open. You have ${fmt(n)} ${n === 1 ? 'star' : 'stars'}`); });

    if (world && world.onStationTap) world.onStationTap(id => {
      if (st().stations[id].level > 0) return doTap(id, shown === cards[id].d.district ? cards[id].run : ui.tap);
      const c = cards[id]; if (c.teaser.hidden) return;
      c.teaser.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' }); pop(c.teaser, 1.03);
    });
    if (world && world.onStarTap) world.onStarTap(id => { engine.catchStar(id); soon(); });

    // ---------- Painting ----------
    function paintCalm() { const v = calm(); if (changed(root, 'calm', v)) document.documentElement.classList.toggle('calm', v); }
    let srT = 0;
    function refresh() {
      dirty = false; slowT = 0;
      const s = st(), here = inDist(shown), next = s.districts[shown].open ? here.find(d => !(s.stations[d.id].level > 0)) : null;
      starsUp.forEach((end, id) => { if (end < clock) starsUp.delete(id); });
      defs.forEach(d => { const c = cards[d.id]; if (d.district === shown) paintCard(c, d === next); else { show(c.node, false); show(c.teaser, false); } });
      paintTabs(); paintTwist(); paintTaps(); paintOpener();
      text(ui.income, s.incomePerSec > 0.04 ? `+${fmt(s.incomePerSec)} per second` : 'Ready when you are');
      show(ui.stars, s.stars > 0);
      if (s.stars > 0) text(ui.starsN, `${fmt(s.stars)} · +${fmt(s.stars * 10)}%`);
      const can = engine.canFranchise(); show(ui.fr, can);
      if (can) { const n = engine.pendingStars(); text(ui.frS, `+${fmt(n)} ${n === 1 ? 'star' : 'stars'}`); }
      paintDock(); paintOrder(); paintHint(); paintCalm(); paintFast(0);
    }
    function paintFast(dt) {
      const s = st(), target = s.coins;
      if (shownCoins === null || calm()) shownCoins = target;
      const gap = target - shownCoins;
      shownCoins = Math.abs(gap) < Math.max(0.6, target * 1e-4) ? target : shownCoins + gap * (1 - Math.exp(-dt * 14));
      const c = coinsText(shownCoins); text(ui.coins, c); cls(ui.coins, 'long', c.length > 5);
      inDist(shown).forEach(d => {
        const x = s.stations[d.id]; if (!(x.level > 0)) return;
        const p = String(x.running ? Math.round(x.progress * 100) : 0);
        prop(cards[d.id].go, '--p', p); if (d.id === tapId) prop(ui.tapGo, '--p', p);
      });
      if (s.districts[shown].open) paintStreak();
    }

    function update(dt) {
      clock += dt; fastT += dt; slowT += dt; srT += dt;
      if (dirty || slowT >= 0.2) refresh();
      if (fastT >= 0.045) { paintFast(fastT); fastT = 0; }
      if (srT > 5) { srT = 0; text(ui.coinsSr, coinsText(st().coins) + ' coins'); }
    }
    function showOffline(r) {
      off.querySelector('.lead').textContent = `You were away for ${duration(r.seconds)}. Your works kept going and earned`;
      off.querySelector('.haul span').textContent = coinsText(r.coins);
      if (!off.open) off.showModal();
    }
    dress(shown); refresh(); text(ui.coinsSr, coinsText(st().coins) + ' coins');
    return { update, showOffline, showDistrict };
  };
})();
