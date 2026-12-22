/* The case studies and About: a hero that holds the visitor's pebbles, and a tally of what they carry to the base. */
{
  const { V, PACE, wearPebble, pebbleSvg, keep, stone } = Visit;
  const $ = s => document.querySelector(s),
    clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
    TAU = Math.PI * 2;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hero = $('.depth'),
    page = hero.dataset.page; /* care, booth or about: the same names the homepage uses */

  setInterval(() => {
    if (!document.hidden) V.time[page] = (V.time[page] || 0) + 0.5;
  }, 500);

  /* ---------- hero ---------- */
  {
    const cv = document.createElement('canvas'),
      c = cv.getContext('2d');
    cv.setAttribute('aria-hidden', 'true');
    hero.prepend(cv);
    let W = 1,
      H = 1,
      P = null,
      on = false,
      last = 0,
      speed = 0.6,
      turns = 0,
      dir = 0,
      px = 0,
      py = 0,
      pt = 0,
      lastTap = 0;
    const curve = () => (innerWidth <= 640 ? 84 : 150);
    /* height of the glass floor at x */
    const floorAt = x => {
      const u = clamp((x - W / 2) / (W / 2), -1, 1);
      return H - curve() * (1 - Math.sqrt(1 - u * u)) - 6;
    };
    const stones = V.pebbles
      .slice(-14)
      .map((p, i) => make(p, 0.5 + (i % 2 ? 1 : -1) * (0.02 + Math.ceil(i / 2) * 0.045)));
    function make(p, u) {
      return { p, u, path: new Path2D(p.d), gleam: new Path2D(p.shine), y: null, vy: 1, a: 0, still: true };
    }
    const N = { care: 26, booth: 46, about: 34 }[page],
      bits = Array.from({ length: N }, (_, i) => ({
        x: Math.random(),
        y: Math.random(),
        s: 0.5 + Math.random(),
        r: Math.random() * TAU,
        o: 0.25 + Math.random() * 0.75,
        dx: 0,
        dy: 0,
      }));
    function draw(dt, t) {
      const k = dt / 16.7;
      c.clearRect(0, 0, W, H);
      if (P || page === 'booth') {
        const gx = P ? P.x : W * 0.72,
          gy = P ? P.y : H * 0.35,
          g = c.createRadialGradient(gx, gy, 0, gx, gy, 340);
        g.addColorStop(0, page === 'booth' ? 'rgba(255,177,120,.17)' : 'rgba(199,218,250,.16)');
        g.addColorStop(1, 'rgba(199,218,250,0)');
        c.fillStyle = g;
        c.fillRect(0, 0, W, H);
      }
      for (const b of bits) {
        const x = b.x * W + b.dx,
          y = b.y * H + b.dy;
        if (!calm) {
          b.y += { care: 0.00022, booth: -0.00007, about: -0.0006 }[page] * b.s * k;
          b.x += Math.sin(t / 1700 + b.r) * 0.00012 * k;
          if (b.y > 1.05) b.y = -0.05;
          if (b.y < -0.05) b.y = 1.05;
          if (P) {
            const q = Math.hypot(x - P.x, y - P.y);
            if (q < 150) {
              b.dx += ((x - P.x) / (q + 1)) * (1 - q / 150) * 2.4 * k;
              b.dy += ((y - P.y) / (q + 1)) * (1 - q / 150) * 2.4 * k;
            }
          }
          b.dx *= 0.97 ** k;
          b.dy *= 0.97 ** k;
        }
        if (page === 'care') {
          c.save();
          c.translate(x, y);
          c.rotate(Math.sin(t / 2300 + b.r) * 0.5 * (calm ? 0 : 1) + b.r * 0.2);
          c.fillStyle = `rgba(219,229,245,${(0.2 * b.o).toFixed(3)})`;
          c.beginPath();
          c.rect(-11 * b.s, -8 * b.s, 22 * b.s, 16 * b.s);
          c.fill();
          c.restore();
        } else {
          c.beginPath();
          c.arc(x, y, (page === 'about' ? 5 : 1.6) * b.s, 0, TAU);
          if (page === 'about') {
            c.strokeStyle = `rgba(230,244,248,${(0.4 * b.o).toFixed(3)})`;
            c.lineWidth = 1.3;
            c.stroke();
          } else {
            c.fillStyle = `rgba(255,214,180,${(0.4 * b.o).toFixed(3)})`;
            c.fill();
          }
        }
      }
      const unit = clamp(W / 1440, 0.55, 1) * 0.8;
      for (const s of stones) {
        const x = s.u * W,
          z = s.p.size * unit,
          rest = floorAt(x) - 18 * z,
          tilt = Math.atan2(floorAt(x + 20) - floorAt(x - 20), 40);
        if (s.y === null || s.still || calm) {
          s.y = rest;
          s.a = tilt;
          s.still = true;
        } else {
          s.vy += (3.4 - s.vy) * 0.05 * k;
          s.y += s.vy * k;
          s.a += 0.012 * k;
          if (s.y >= rest) {
            s.y = rest;
            s.still = true;
          }
        }
        c.save();
        c.translate(x, s.y);
        c.rotate(s.a);
        c.scale(z, z);
        c.translate(-50, -41);
        c.fillStyle = PACE[s.p.pace].fill;
        c.fill(s.path);
        c.strokeStyle = 'rgba(255,255,255,.5)';
        c.lineWidth = 4;
        c.lineCap = 'round';
        c.stroke(s.gleam);
        c.restore();
      }
    }
    const loop = t => {
      if (!on) return;
      const dt = Math.min(40, t - last || 16);
      last = t;
      draw(dt, t);
      requestAnimationFrame(loop);
    };
    const size = () => {
      const d = Math.min(devicePixelRatio || 1, 2);
      W = hero.clientWidth;
      H = hero.clientHeight;
      cv.width = W * d;
      cv.height = H * d;
      c.setTransform(d, 0, 0, d, 0, 0);
      draw(0, last);
    };
    const ro = new ResizeObserver(size);
    ro.observe(hero);
    const io = new IntersectionObserver(([e]) => {
      const was = on;
      on = e.isIntersecting && !calm;
      if (on && !was) requestAnimationFrame(loop);
    });
    io.observe(hero);
    const at = e => {
      const b = hero.getBoundingClientRect();
      return [e.clientX - b.left, e.clientY - b.top];
    };
    hero.addEventListener('pointermove', e => {
      const [x, y] = at(e),
        dt = Math.max(1, e.timeStamp - pt),
        dx = x - px,
        d = Math.hypot(dx, y - py);
      if (dt < 200) {
        speed += (d / dt - speed) * 0.045;
        const n = Math.sign(dx);
        if (Math.abs(dx) > 2 && n !== dir) {
          turns = Math.min(1, turns + 0.18);
          dir = n;
        }
        turns *= 0.995;
      }
      px = x;
      py = y;
      pt = e.timeStamp;
      P = { x, y };
    });
    hero.addEventListener('pointerleave', () => {
      P = null;
    });
    hero.addEventListener('click', e => {
      if (e.target.closest('a,button,input,.glass')) return;
      const [x, y] = at(e),
        gap = e.timeStamp - lastTap;
      lastTap = e.timeStamp;
      const touch = e.pointerType === 'touch',
        pace = touch
          ? gap < 700
            ? 'quick'
            : gap < 2200
              ? 'steady'
              : 'slow'
          : speed > 1.15
            ? 'quick'
            : speed < 0.42
              ? 'slow'
              : 'steady';
      const p = wearPebble(pace, turns),
        s = make(p, clamp(x / W, 0.08, 0.92));
      s.still = false;
      s.y = y;
      stones.push(s);
      if (stones.length > 24) stones.shift();
      keep(p);
      tally();
      if (calm) draw(0, 0);
    });
  }

  /* ---------- carried to the base ---------- */
  const PAGES = ['care', 'booth', 'about'];
  function tally() {
    const read = PAGES.filter(k => V.read[k] >= 0.9),
      n = V.pebbles.length + read.length;
    $('#carryH').textContent = n
      ? `Your vessel is holding ${n} pebble${n === 1 ? '' : 's'}.`
      : 'Your vessel is empty so far.';
    $('#carryP').textContent = n
      ? 'They came from how you moved and what you read. They’ll be waiting at the base.'
      : 'Tap the water at the top of this page, or read to the end, and something will settle here.';
    $('#held').innerHTML =
      read.map((k, i) => stone(i).replace('<svg', `<svg style="--s:1.15;animation-delay:${i * 0.08}s"`)).join('') +
      V.pebbles
        .map((p, i) =>
          pebbleSvg(p).replace(
            '<svg',
            `<svg style="--s:${(PACE[p.pace].w * p.size * 0.7).toFixed(2)};animation-delay:${(0.2 + i * 0.05).toFixed(2)}s"`,
          ),
        )
        .join('');
  }
  const main = $('main');
  const progress = () => {
    const r = main.getBoundingClientRect(),
      p = clamp((innerHeight - r.top) / r.height, 0, 1),
      was = V.read[page] || 0;
    if (p > was) {
      V.read[page] = p;
      if (was < 0.9 && p >= 0.9) tally();
    }
  };
  addEventListener('scroll', progress, { passive: true });
  progress();
  tally();
  addEventListener('visit', tally);
  const seen = new IntersectionObserver(([e]) => $('#held').classList.toggle('in', e.isIntersecting), {
    threshold: 0.2,
  });
  seen.observe($('.carry .floor'));

  /* ---------- the jar in the menu fills as you read ---------- */
  const jar = $('#fill');
  const fillJar = () => {
    const h = document.documentElement.scrollHeight - innerHeight;
    jar.setAttribute('y', 30 - 30 * (h > 0 ? clamp(scrollY / h, 0, 1) : 0));
  };
  addEventListener('scroll', fillJar, { passive: true });
  fillJar();

  /* ---------- blocks that scroll sideways can be reached from the keyboard ---------- */
  const wide = new ResizeObserver(es =>
    es.forEach(({ target: t }) => {
      if (t.scrollWidth > t.clientWidth + 1) {
        t.tabIndex = 0;
        t.setAttribute('role', 'region');
        if (!t.hasAttribute('aria-label')) t.setAttribute('aria-label', 'Scrolls sideways');
      } else t.removeAttribute('tabindex');
    }),
  );
  document.querySelectorAll('.scroll-x').forEach(el => wide.observe(el));
}
