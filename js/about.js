/* About: ripple art, shuffle deck, path and shelf. */
(() => {
  const $ = s => document.querySelector(s),
    $$ = s => [...document.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ripple art: drops on still water */
  const cv = $('#rip'),
    g = cv.getContext('2d'),
    wordEl = $('#word');
  const WORDS = ['Observe', 'Understand', 'Design', 'Measure'];
  let W,
    H,
    drops = [],
    frame = 0,
    live = false,
    wi = 0;
  const token = k => getComputedStyle(document.documentElement).getPropertyValue(k).trim();
  const COLORS = { water: token('--surface-solid'), rings: [token('--accent'), token('--teal'), token('--faint')] };
  function size() {
    const d = Math.min(devicePixelRatio || 1, 2);
    W = cv.clientWidth;
    H = cv.clientHeight;
    cv.width = W * d;
    cv.height = H * d;
    g.setTransform(d, 0, 0, d, 0, 0);
  }
  function drop(x, y, big) {
    drops.push({
      x,
      y,
      r: 0,
      v: big ? 1.6 : 1.1,
      max: Math.max(W, H) * (big ? 0.9 : 0.6),
      c: COLORS.rings[(Math.random() * COLORS.rings.length) | 0],
      rings: big ? 4 : 3,
    });
  }
  function step() {
    frame++;
    g.globalAlpha = 1;
    g.fillStyle = COLORS.water;
    g.fillRect(0, 0, W, H);
    if (frame % 110 === 0) drop(W * (0.25 + Math.random() * 0.5), H * (0.25 + Math.random() * 0.45), false);
    for (const d of drops) {
      d.r += d.v;
      for (let k = 0; k < d.rings; k++) {
        const r = d.r - k * 16;
        if (r <= 0) continue;
        const a = (1 - r / d.max) * 0.75;
        if (a <= 0) continue;
        g.globalAlpha = a;
        g.strokeStyle = d.c;
        g.lineWidth = 1.4;
        g.beginPath();
        g.ellipse(d.x, d.y, r, r * 0.42, 0, 0, Math.PI * 2);
        g.stroke();
      }
    }
    drops = drops.filter(d => d.r - d.rings * 16 < d.max);
  }
  function loop() {
    if (!live) return;
    step();
    requestAnimationFrame(loop);
  }
  cv.addEventListener('pointerdown', e => {
    const r = cv.getBoundingClientRect();
    drop(e.clientX - r.left, e.clientY - r.top, true);
    wi = (wi + 1) % WORDS.length;
    wordEl.style.opacity = 0;
    setTimeout(() => {
      wordEl.textContent = WORDS[wi];
      wordEl.style.opacity = 1;
    }, 250);
    if (reduce) {
      step();
    }
  });
  size();
  drop(W * 0.5, H * 0.45, true);
  drop(W * 0.3, H * 0.6, false);
  for (let i = 0; i < 70; i++) step();
  if (!reduce)
    new IntersectionObserver(es => {
      const v = es[0].isIntersecting;
      if (v && !live) {
        live = true;
        loop();
      } else if (!v) live = false;
    }).observe(cv);
  else step();
  addEventListener('resize', () => {
    size();
    step();
  });

  /* shuffle deck */
  const CARDS = [
    ['Based in', 'Atlanta, Georgia', 'Open to remote or relocation.'],
    ['Roots', 'First-generation student', ''],
    ['Languages', 'English · Spanish', ''],
    ['Superpower', 'Adaptability', "I've had to read a new system almost every year of my life."],
    ["Can't resist", 'A good salmon pasta', ''],
    ['Off the clock', 'Oddly specific playlists', 'Building them for every mood.'],
  ];
  const deck = $('#deck'),
    dots = $('#dots');
  let top = 0;
  deck.innerHTML = CARDS.map(
    (c, i) =>
      `<div class="dcard c${i % 4}" aria-hidden="true"><div class="k"><span>${c[0]}</span><span>0${i + 1} / 0${CARDS.length}</span></div><h3>${c[1]}</h3><p>${c[2]}</p></div>`,
  ).join('');
  dots.innerHTML = CARDS.map(() => '<i></i>').join('');
  const els = [...deck.children];
  function lay() {
    els.forEach((el, i) => {
      const pos = (i - top + CARDS.length) % CARDS.length;
      el.style.zIndex = CARDS.length - pos;
      el.style.opacity = pos > 3 ? 0 : 1;
      el.setAttribute('aria-hidden', pos !== 0);
      el.style.transform = `translate(${pos * 10}px,${pos * 12}px) rotate(${pos === 0 ? 0 : (pos % 2 ? 3 : -3) * pos * 0.6}deg) scale(${1 - pos * 0.04})`;
    });
    [...dots.children].forEach((d, i) => d.classList.toggle('on', i === top));
  }
  function next() {
    const el = els[top];
    el.style.transform = 'translate(-120%,-10px) rotate(-14deg)';
    el.style.opacity = 0;
    setTimeout(
      () => {
        top = (top + 1) % CARDS.length;
        lay();
      },
      reduce ? 0 : 280,
    );
  }
  deck.addEventListener('click', next);
  deck.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      next();
    }
  });
  $('#draw').addEventListener('click', next);
  lay();

  /* path line fills as you scroll */
  const path = $('#path'),
    fill = $('#pathFill'),
    steps = $$('.step');
  function pathScroll() {
    const r = path.getBoundingClientRect(),
      p = clamp((innerHeight * 0.6 - r.top) / r.height, 0, 1);
    fill.style.height = (reduce ? 100 : p * 100) + '%';
    steps.forEach(s => s.classList.toggle('lit', reduce || s.getBoundingClientRect().top < innerHeight * 0.6));
  }
  addEventListener('scroll', pathScroll, { passive: true });
  pathScroll();

  /* shelf tilt */
  if (!reduce && matchMedia('(hover: hover)').matches)
    $$('.item').forEach(el => {
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect(),
          x = (e.clientX - r.left) / r.width - 0.5,
          y = (e.clientY - r.top) / r.height - 0.5;
        el.style.transform = `perspective(700px) rotateY(${x * 10}deg) rotateX(${-y * 10}deg) translateY(-3px)`;
      });
      el.addEventListener('pointerleave', () => (el.style.transform = ''));
    });
})();
