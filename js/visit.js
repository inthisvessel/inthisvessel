/* One visit, shared by every page. It lives in this browser tab and is gone when the tab closes; nothing is sent. */
window.Visit = (() => {
  const KEY = 'in-this-vessel';
  const V = {
    time: {},
    read: {},
    stages: new Set(),
    rules: [],
    pebbles: [],
    dropped: 0,
    pace: '',
    lifted: 0,
    owner: false,
    t1: 0,
    t2: 0,
    m1: 0,
    m2: 0,
    toys: [],
    turned: 0,
    days: 0,
    closed: 0,
  };
  const load = () => {
    try {
      const s = JSON.parse(sessionStorage.getItem(KEY));
      if (s) Object.assign(V, s, { stages: new Set(s.stages) });
    } catch {
      /* storage is blocked: the visit just stays on this page */
    }
  };
  const save = () => {
    try {
      sessionStorage.setItem(KEY, JSON.stringify({ ...V, stages: [...V.stages] }));
    } catch {
      /* storage is blocked: the visit just stays on this page */
    }
  };
  load();
  addEventListener('pagehide', save);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) save();
  });
  /* the back button can bring back a sleeping page, so catch it up */
  addEventListener('pageshow', e => {
    if (e.persisted) {
      load();
      dispatchEvent(new Event('visit'));
    }
  });

  /* pebbles: one per tap, worn by how the visitor was moving */
  const PACE = {
    slow: { ink: [0.4, 0.65, 0.7], fill: '#6e9ba6', w: 1.14, h: 0.84 },
    steady: { ink: [0.55, 0.66, 0.86], fill: '#8ba9d0', w: 1, h: 1 },
    quick: { ink: [0.82, 0.6, 0.55], fill: '#c89f94', w: 0.74, h: 0.98 },
  };
  /* turns: how often the hand changed direction, 0 to 1. More turns, a craggier stone. */
  function wearPebble(pace, turns) {
    const P = PACE[pace],
      j = 3 + turns * 7,
      x = v => ((v - 50) * P.w + 50 + (Math.random() - 0.5) * j).toFixed(1),
      y = v => (62 - (62 - v) * P.h + (Math.random() - 0.5) * j * 0.6).toFixed(1),
      a = x(6),
      b = y(40),
      f = (62 - 3).toFixed(0);
    return {
      pace,
      size: 0.86 + Math.random() * 0.26,
      d: `M${a} ${b}C${x(4)} ${y(18)} ${x(28)} ${y(4)} ${x(54)} ${y(5)}S${x(96)} ${y(23)} ${x(94)} ${y(41)}S${x(70)} ${f} ${x(46)} ${f}S${x(8)} ${y(58)} ${a} ${b}Z`,
      shine: `M${x(26)} ${y(24)}C${x(35)} ${y(15)} ${x(50)} ${y(13)} ${x(63)} ${y(15)}`,
    };
  }
  const pebbleSvg = p =>
    `<svg viewBox="${50 - 50 * PACE[p.pace].w} 0 ${100 * PACE[p.pace].w} 62"><path d="${p.d}" fill="${PACE[p.pace].fill}"/><path d="${p.shine}" stroke="#fff" stroke-opacity=".5" stroke-width="4" fill="none" stroke-linecap="round"/></svg>`;
  function keep(p) {
    V.pebbles.push(p);
    if (V.pebbles.length > 24) V.pebbles.shift();
    V.pace = p.pace;
    V.dropped++;
  }
  /* larger stones, for what the visitor did */
  const tint = ['#8ba9d0', '#c89f94', '#6e9ba6', '#3d5a80', '#d3b5ac'];
  const stone = i =>
    `<svg viewBox="0 0 100 62"><path d="${['M6 40C4 18 28 4 54 5s42 18 40 36-24 18-48 18S8 58 6 40z', 'M5 36C8 12 34 6 58 8s38 14 36 32-20 18-46 18S2 56 5 36z', 'M8 44C2 22 24 8 46 5s46 10 48 32-22 22-44 22S12 60 8 44z'][i % 3]}" fill="${tint[i % 5]}"/><path d="M24 24c10-9 26-11 40-9" stroke="#fff" stroke-opacity=".5" stroke-width="4" fill="none" stroke-linecap="round"/></svg>`;
  return { V, PACE, wearPebble, pebbleSvg, keep, stone };
})();
