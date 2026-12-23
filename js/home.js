/* The homepage. One block per section, in page order; the words each section can say sit at the top of its block. */
{
  const $ = s => document.querySelector(s),
    $$ = s => [...document.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
    TAU = Math.PI * 2;
  /* what the visitor does, read back at the base; see visit.js */
  const { V, PACE, wearPebble, pebbleSvg, keep, stone } = Visit;

  /* run fn(dt, now) each frame while el is on screen */
  function whileSeen(el, fn) {
    let on = false,
      last = 0;
    const loop = t => {
      if (!on) return;
      const dt = Math.min(40, t - last || 16);
      last = t;
      fn(dt, t);
      requestAnimationFrame(loop);
    };
    new IntersectionObserver(([e]) => {
      const was = on;
      on = e.isIntersecting;
      if (on && !was) requestAnimationFrame(loop);
    }).observe(el);
  }
  function fit(cv, after) {
    const c = cv.getContext('2d'),
      s = { c, w: 0, h: 0 };
    const size = () => {
      const d = Math.min(devicePixelRatio || 1, 2);
      s.w = cv.clientWidth;
      s.h = cv.clientHeight;
      cv.width = s.w * d;
      cv.height = s.h * d;
      c.setTransform(d, 0, 0, d, 0, 0);
      if (after) after(s);
    };
    const ro = new ResizeObserver(size);
    ro.observe(cv);
    size();
    return s;
  }

  /* a fragment shader over a whole canvas; U stays empty when the browser has no WebGL */
  function shader(cv, frag, names) {
    const gl = cv.getContext('webgl', { premultipliedAlpha: true, antialias: false });
    if (!gl) return {};
    const add = (type, src) => {
        const o = gl.createShader(type);
        gl.shaderSource(o, src);
        gl.compileShader(o);
        gl.attachShader(pr, o);
      },
      pr = gl.createProgram();
    add(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}');
    add(gl.FRAGMENT_SHADER, frag);
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return {};
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(pr, 'a');
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    return { gl, U: Object.fromEntries(names.map(n => [n, gl.getUniformLocation(pr, n)])) };
  }
  /* smooth noise for the water and the fog */
  const NOISE = `float hs(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.35);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return ns(p)*.55+ns(p*2.03+7.1)*.29+ns(p*4.1+3.7)*.16;}
`;

  /* ---------- rim: a still pool seen from just above, with ink and pebbles ---------- */
  {
    const hero = $('#hero'),
      gc = $('#water'),
      RIP = 10,
      INK = 28;
    let W = 1,
      H = 1,
      L = 1,
      B = 1,
      rip = [],
      ink = [],
      pebbles = [],
      spray = [],
      pace = 'steady',
      tint = [...PACE.steady.ink],
      speed = 0.6,
      turns = 0,
      dir = 0,
      moved = 0,
      px = 0,
      py = 0,
      pt = 0,
      ex = 0,
      ey = 0,
      lastTap = 0,
      now = 0,
      fine = 1,
      slow = 0,
      prev = 0;
    const S = fit($('#pebbles'), s => {
      const ow = W;
      W = s.w;
      H = s.h;
      L = H * 0.605;
      B = H * 0.062;
      pebbles.forEach(p => (p.x *= W / ow));
    });
    const FS = `precision highp float;uniform vec2 R;uniform float L,B,T,D;uniform vec4 rip[${RIP}],ink[${INK}];uniform vec3 C;
${NOISE}void main(){
 vec2 p=vec2(gl_FragCoord.x/D,R.y-gl_FragCoord.y/D);float nx=(p.x/R.x-.5)*2.03,e=sqrt(max(0.,1.-nx*nx));
 float sw=sin(p.x*.0042+T*.45)*3.5+sin(p.x*.0091-T*.31)*2.;
 float front=L+B*e+sw,back=L-B*e+sw*.4;
 if(p.y<back-1.){gl_FragColor=vec4(0);return;}
 vec2 q=vec2(p.x,(p.y-L)*4.5),g=vec2(0);
 for(int i=0;i<${RIP};i++){if(rip[i].w<=0.)continue;vec2 d=q-vec2(rip[i].x,rip[i].y*4.5);float r=length(d)+.01,r0=rip[i].z*135.,k=(r-r0)/(38.+rip[i].z*26.);g+=d/r*cos((r-r0)*.075)*rip[i].w*exp(-rip[i].z*.75)*exp(-k*k);}
 vec2 u=q*vec2(.0052,.0052)+vec2(T*.05,-T*.03);vec2 m=vec2(fb(u),fb(u+19.));float am=ns(u*1.1+m*1.5)*.7+ns(u*2.3+m*2.)*.3;
 float lit=dot(g,vec2(.35,-.94));
 vec3 top=mix(vec3(.90,.935,.975),vec3(.60,.71,.86),smoothstep(-1.1,1.05,(p.y-L)/B));
 top+=(am-.5)*.13+lit*.17;
 float dp=p.y-front,h=R.y;
 vec3 body=mix(vec3(.52,.645,.81),vec3(.325,.455,.625),smoothstep(0.,h*.13,dp));body=mix(body,vec3(.239,.353,.502),smoothstep(h*.08,h*.3,dp));
 vec2 bw=p*vec2(.0030,.0021)+vec2(T*.02,-T*.045);float c1=fb(bw+vec2(fb(bw*1.7+T*.03),fb(bw*1.7+9.))*1.5);
 body+=vec3(.8,.9,1.)*(c1-.45)*.22*exp(-max(dp,0.)/(h*.17));
 body+=vec3(.95,.97,1.)*.09*exp(-max(dp,0.)/16.);
 vec2 wp=vec2(fb(p*.0065+vec2(0.,T*.10)),fb(p*.0065+vec2(31.,T*.08)))-.5;float s=0.;
 for(int i=0;i<${INK};i++){if(ink[i].w<=0.)continue;float a=ink[i].z,rr=(20.+a*30.)*clamp(R.x/1100.,.5,1.);vec2 d=(p+wp*(30.+a*95.)-ink[i].xy-vec2(0.,a*13.))/rr;s+=ink[i].w*exp(-dot(d,d))*smoothstep(7.,2.,a)*smoothstep(0.,.25,a);}
 s=1.-exp(-s*1.1);
 vec3 col=mix(top,body,smoothstep(-3.,4.,dp));
 col=mix(col,mix(C,col,.15),s*.46*smoothstep(-B*1.2,B*.4,dp));
 col=mix(col,vec3(.239,.353,.502),smoothstep(h*.86,h*.995,p.y));
 float wall=max(1.-smoothstep(.997,1.003,abs(nx)),smoothstep(h*.80,h*.99,p.y));
 gl_FragColor=vec4(col,1.)*smoothstep(back-1.,back+9.,p.y)*wall;
}`;
    const { gl, U } = shader(gc, FS, ['R', 'L', 'B', 'T', 'D', 'C', 'rip', 'ink']);
    if (U) hero.classList.remove('plain'); /* no WebGL: the pool is drawn in CSS instead */
    const pack = (a, n) => {
      const f = new Float32Array(n * 4);
      a.forEach((o, i) => {
        f[i * 4] = o.x;
        f[i * 4 + 1] = o.y;
        f[i * 4 + 2] = (now - o.t) / 1000;
        f[i * 4 + 3] = o.s;
      });
      return f;
    };
    function paint(t) {
      if (!U) return;
      const d = Math.min(devicePixelRatio || 1, 1.25) * fine,
        w = Math.round(W * d),
        h = Math.round(H * d);
      if (gc.width !== w || gc.height !== h) {
        gc.width = w;
        gc.height = h;
        gl.viewport(0, 0, w, h);
      }
      gl.uniform2f(U.R, W, H);
      gl.uniform1f(U.L, L);
      gl.uniform1f(U.B, B);
      gl.uniform1f(U.T, calm ? 4 : (t / 1000) % 4000);
      gl.uniform1f(U.D, d);
      gl.uniform3fv(U.C, tint);
      gl.uniform4fv(U.rip, pack(rip, RIP));
      gl.uniform4fv(U.ink, pack(ink, INK));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    const ripple = (x, y, s) => {
      if (calm) return;
      rip.push({ x, y, s, t: now });
      if (rip.length > RIP) rip.shift();
    };
    const judge = () => {
      pace = speed > 1.15 ? 'quick' : speed < 0.42 ? 'slow' : 'steady';
    };
    hero.addEventListener('pointermove', e => {
      const b = hero.getBoundingClientRect(),
        x = e.clientX - b.left,
        y = e.clientY - b.top,
        dt = e.timeStamp - pt;
      if (dt > 0 && dt < 140) {
        const dx = x - px,
          dy = y - py,
          d = Math.hypot(dx, dy);
        if (d > 1.5) {
          speed += (d / dt - speed) * 0.045;
          moved += d;
          const a = Math.atan2(dy, dx);
          let k = Math.abs(a - dir);
          if (k > Math.PI) k = TAU - k;
          turns += ((k > 0.7 ? 1 : 0) - turns) * 0.05;
          dir = a;
          judge();
          if (!calm && y > L - B && Math.hypot(x - ex, y - ey) > 24) {
            ink.push({ x, y, s: clamp(0.35 + d / 60, 0.35, 0.9), t: now });
            if (ink.length > INK) ink.shift();
            if (Math.abs(y - L) < B * 1.3) ripple(x, y - L, 0.6);
            ex = x;
            ey = y;
          }
          for (const p of pebbles)
            if (p.wet) {
              const q = Math.hypot(p.x - x, p.y - y);
              if (q < 110) {
                p.x += clamp(dx, -24, 24) * 0.35 * (1 - q / 110);
                p.vy += clamp(dy, -20, 20) * 0.09 * (1 - q / 110);
                p.a += dx * 0.006;
              }
            }
        }
      }
      px = x;
      py = y;
      pt = e.timeStamp;
    });
    function drop(x, y, mine) {
      const g = wearPebble(pace, turns),
        lie = L + (Math.random() - 0.5) * B,
        p = {
          ...g,
          path: new Path2D(g.d),
          gleam: new Path2D(g.shine),
          x,
          y: Math.min(y, lie - 60),
          lie,
          vy: 1,
          a: (Math.random() - 0.5) * 0.8,
          vr: (Math.random() - 0.5) * 0.05,
          f: Math.random() * TAU,
          wet: 0,
        };
      if (calm) {
        p.y = L + B + 30 + Math.random() * 30;
        p.wet = 1;
        p.a *= 0.4;
      }
      pebbles.push(p);
      if (pebbles.length > 16) pebbles.shift();
      if (mine) keep(g);
    }
    hero.addEventListener('click', e => {
      if (e.target.closest('a')) return;
      const b = hero.getBoundingClientRect(),
        gap = e.timeStamp - lastTap;
      if (moved < 30) {
        speed = gap < 700 ? 1.4 : gap < 2600 ? 0.7 : 0.3;
        judge();
      } /* touch: judge by rhythm instead of movement */
      lastTap = e.timeStamp;
      moved = 0;
      const y = e.clientY - b.top;
      drop(e.clientX - b.left, y > L - 90 ? H * 0.17 : y, true);
    });
    whileSeen(hero, (_, t) => {
      const gap = t - prev;
      prev = t;
      now = t;
      const k = clamp(gap / 16.7, 0.3, 6);
      if (gap < 400) {
        slow += ((gap > 28 ? 1 : 0) - slow) * 0.08;
        if (slow > 0.7 && fine > 0.35) {
          fine *= 0.7;
          slow = 0;
        }
      }
      const { c, w, h } = S;
      PACE[pace].ink.forEach((v, i) => (tint[i] += (v - tint[i]) * 0.03 * k));
      rip = rip.filter(r => t - r.t < 5000);
      ink = ink.filter(i => t - i.t < 7000);
      paint(t);
      c.clearRect(0, 0, w, h);
      const unit = clamp(w / 1440, 0.55, 1) * 0.78;
      pebbles = pebbles.filter(p => p.y < h * 0.99);
      for (const p of pebbles) {
        if (!calm) {
          if (!p.wet) {
            p.vy += 0.32 * k;
            p.y += p.vy * k;
            p.a += p.vr * k;
            if (p.y >= p.lie) {
              p.y = p.lie;
              p.wet = 0.001;
              ripple(p.x, p.lie - L, 1.25);
              for (let i = 0; i < 9; i++)
                spray.push({
                  x: p.x + (Math.random() - 0.5) * 26,
                  y: p.lie - 4,
                  vx: (Math.random() - 0.5) * 3.4,
                  vy: -2 - Math.random() * 3.6,
                  r: 1.4 + Math.random() * 2.6,
                });
              for (let i = 0; i < 7; i++)
                spray.push({
                  x: p.x + (Math.random() - 0.5) * 30,
                  y: p.lie + 30 + Math.random() * 50,
                  vx: 0,
                  vy: -0.5 - Math.random() * 0.7,
                  r: 1.2 + Math.random() * 2.6,
                  up: 1,
                });
              p.vy = Math.min(p.vy, 9);
            }
          } else {
            p.wet += 0.016 * k;
            p.vy += (1.15 - p.vy) * 0.09 * k;
            p.y += p.vy * k;
            p.f += 0.03 * k;
            p.x += Math.sin(p.f) * 0.45 * k;
            p.a += Math.cos(p.f) * 0.004 * k;
          }
        }
        /* deeper means dimmer: it is on its way to the base */
        const deep = clamp((p.y - L) / (h - L), 0, 1),
          z = p.size * unit;
        c.save();
        c.globalAlpha = p.wet ? clamp(1.05 - deep * 1.15, 0, 1) : 1;
        c.translate(p.x, p.y);
        c.rotate(p.a);
        c.scale(z, z);
        c.translate(-50, -34);
        c.fillStyle = PACE[p.pace].fill;
        c.fill(p.path);
        if (p.wet) {
          c.fillStyle = `rgba(61,90,128,${(0.12 + deep * 0.4).toFixed(2)})`;
          c.fill(p.path);
        }
        c.strokeStyle = 'rgba(255,255,255,.5)';
        c.lineWidth = 4;
        c.lineCap = 'round';
        c.stroke(p.gleam);
        c.restore();
      }
      spray = spray.filter(b => {
        b.x += b.vx * k;
        b.y += b.vy * k;
        if (!b.up) b.vy += 0.24 * k;
        c.beginPath();
        c.arc(b.x, b.y, b.r, 0, TAU);
        if (b.up) {
          c.strokeStyle = 'rgba(255,255,255,.55)';
          c.lineWidth = 1.1;
          c.stroke();
          return b.y > L + B * 0.6;
        }
        c.fillStyle = 'rgba(168,193,226,.9)';
        c.fill();
        return b.y < L + B * 0.7;
      });
    });
    /* one pebble falls on arrival, to show what the water does */
    setTimeout(() => drop(W * 0.7, H * 0.15, false), calm ? 0 : 900);
  }

  /* ---------- drawer: 214 slips that only move while someone holds them ---------- */
  {
    const TOTAL = 214,
      OPEN = 22,
      HANDS = 7,
      sec = $('#care'),
      cv = $('#slips'),
      field = $('#field'),
      own = $('#own'),
      lineL = $('#lineL');
    let R = { x: 0, y: 0, w: 1, h: 1 },
      pitch = 20,
      line = 0,
      seen = 0,
      auto = false,
      t0 = 0,
      P = null,
      slips = [];
    const S = fit(cv, () => {
      const a = cv.getBoundingClientRect(),
        b = field.getBoundingClientRect(),
        old = R;
      R = { x: b.left - a.left, y: b.top - a.top, w: b.width, h: b.height };
      pitch = R.w / 24;
      line = R.y + pitch * 8 + 22;
      lineL.style.top = line - R.y + 8 + 'px';
      if (!slips.length)
        slips = Array.from({ length: TOTAL }, (_, i) => ({
          i,
          x: R.x + Math.random() * R.w,
          y: line + 60 + Math.random() * (R.h - (line - R.y) - 60),
          vx: 0,
          vy: 0,
          r: Math.random() * TAU,
          rest: Math.random() ** 2.2,
          ph: Math.random() * TAU,
          slot: -1,
        }));
      else
        slips.forEach(s => {
          s.x = R.x + ((s.x - old.x) / old.w) * R.w;
          s.y = R.y + ((s.y - old.y) / old.h) * R.h;
        });
    });
    const cell = n => ({ x: R.x + ((n % 24) + 0.5) * pitch, y: R.y + (((n / 24) | 0) + 0.5) * pitch });
    const move = e => {
      const b = cv.getBoundingClientRect();
      P = { x: e.clientX - b.left, y: e.clientY - b.top };
    };
    sec.addEventListener('pointermove', move);
    sec.addEventListener('pointerdown', move);
    sec.addEventListener('pointerleave', () => (P = null));
    cv.addEventListener('keydown', e => {
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (!d) return;
      e.preventDefault();
      P = P || { x: R.x + R.w / 2, y: R.y + R.h * 0.85 };
      P = { x: clamp(P.x + d[0] * 24, R.x, R.x + R.w), y: clamp(P.y + d[1] * 24, R.y, R.y + R.h) };
    });
    cv.addEventListener('blur', () => (P = null));
    const arrive = s => {
      s.slot = seen++;
      $('#seen').textContent = seen;
    };
    const H = $('#careH'),
      Pt = $('#careP'),
      h0 = H.textContent,
      p0 = Pt.textContent;
    own.addEventListener('click', () => {
      if (auto) {
        auto = false;
        seen = 0;
        slips.forEach(s => {
          s.slot = -1;
          s.q = null;
        });
        $('#seen').textContent = 0;
        $('#heldL').textContent = 'In your hands';
        H.textContent = h0;
        Pt.textContent = p0;
        own.textContent = 'Give every referral an owner';
        lineL.textContent = 'Lift them past here';
        return;
      }
      auto = true;
      V.owner = true;
      t0 = performance.now();
      P = null;
      const left = slips.filter(s => s.slot < 0),
        stay = Math.min(OPEN, left.length);
      left
        .sort((a, b) => a.y - b.y)
        .forEach((s, k) => {
          s.q = k < left.length - stay ? { at: calm ? 0 : 300 + k * 24 } : { open: k - (left.length - stay) };
        });
      H.textContent = 'Now they move without you.';
      Pt.textContent =
        'One accountable owner, a next action on every row, and “patient seen” as the finish line. Referral time went from 12+ months to about 2 weeks.';
      $('#heldL').textContent = 'Still open, all moving';
      own.textContent = 'Take the owner away';
      lineL.textContent = 'Next in line';
    });
    whileSeen(sec, (_, t) => {
      const { c, w, h } = S;
      c.clearRect(0, 0, w, h);
      let mine = new Set();
      if (P && !auto)
        mine = new Set(
          slips
            .filter(s => s.slot < 0)
            .map(s => [Math.hypot(s.x - P.x, s.y - P.y), s])
            .filter(a => a[0] < pitch * 5.5)
            .sort((a, b) => a[0] - b[0])
            .slice(0, HANDS)
            .map(a => a[1]),
        );
      if (P && !auto) {
        const g = c.createRadialGradient(P.x, P.y, 0, P.x, P.y, pitch * 7);
        g.addColorStop(0, 'rgba(199,218,250,.3)');
        g.addColorStop(1, 'rgba(199,218,250,0)');
        c.fillStyle = g;
        c.fillRect(0, 0, w, h);
      }
      c.setLineDash([6, 7]);
      c.strokeStyle = 'rgba(219,229,245,.55)';
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(R.x, line);
      c.lineTo(R.x + R.w, line);
      c.stroke();
      c.setLineDash([]);
      let k = 0;
      const sw = pitch * 0.78,
        sh = pitch * 0.58;
      for (const s of slips) {
        let hot = 0,
          turn = 0;
        if (s.slot >= 0 || (s.q && s.q.open != null)) {
          const g =
              s.slot >= 0
                ? cell(s.slot)
                : {
                    x: R.x + (s.q.open + 1.5) * pitch,
                    y: line + 58 + (calm ? 0 : Math.sin(t / 500 + s.q.open * 0.5) * 7),
                  },
            e = calm ? 1 : 0.09;
          s.x += (g.x - s.x) * e;
          s.y += (g.y - s.y) * e;
          s.vx = s.vy = 0;
          hot = s.slot >= 0 ? 1 : 2;
        } else if (s.q) {
          hot = 1;
          if (t - t0 > s.q.at) arrive(s);
        } else if (mine.has(s)) {
          const a = (k++ / HANDS) * TAU + t / 900;
          s.vx += (P.x + Math.cos(a) * pitch * 1.5 - s.x) * 0.02;
          s.vy += (P.y + Math.sin(a) * pitch * 1.1 - s.y) * 0.02;
          s.vx *= 0.82;
          s.vy *= 0.82;
          s.x += s.vx;
          s.y += s.vy;
          hot = 1;
          if (s.y < line - 4) {
            V.lifted++;
            arrive(s);
          }
        } else {
          const floor = R.y + R.h - sh - s.rest * R.h * 0.3;
          s.vy += s.y < floor ? 0.018 : -(s.y - floor) * 0.01;
          s.vx += calm ? 0 : Math.sin(t / 800 + s.ph) * 0.006;
          s.vx *= 0.97;
          s.vy *= 0.965;
          s.x = clamp(s.x + s.vx, R.x + sw / 2, R.x + R.w - sw / 2);
          s.y += s.vy;
          turn = s.r + (calm || s.y > floor - 4 ? 0 : Math.sin(t / 900 + s.ph) * 0.25);
        }
        s.a = (s.a ?? s.r) + ((hot ? 0 : turn) - (s.a ?? s.r)) * 0.1;
        c.save();
        c.translate(s.x, s.y);
        c.rotate(s.a);
        c.fillStyle = hot === 2 ? '#ffd2af' : hot ? '#ffffff' : '#8fa5c8';
        c.fillRect(-sw / 2, -sh / 2, sw, sh);
        c.fillStyle = hot ? 'rgba(61,90,128,.65)' : 'rgba(22,35,58,.5)';
        c.fillRect(-sw * 0.34, -sh * 0.22, sw * 0.68, 1.4);
        c.fillRect(-sw * 0.34, sh * 0.12, sw * 0.42, 1.4);
        c.restore();
      }
      const n = auto ? TOTAL - seen : mine.size,
        d = $('#held');
      if (+d.textContent !== n) d.textContent = n;
    });
  }

  /* ---------- booth: two cues on the original remote, two on the redesign ---------- */
  {
    const icon = {
      present: '<path d="M3 4h18v12H3zM12 16v5M8 21h8"/>',
      timers: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/>',
      macros:
        '<path d="M8 8h8v8H8zM8 8V5.5A2.5 2.5 0 1 0 5.5 8zM16 8V5.500A2.5 2.5 0 1 1 18.5 8zM8 16v2.500A2.5 2.5 0 1 1 5.5 16zM16 16v2.500A2.5 2.5 0 1 0 18.5 16z"/>',
      messages: '<path d="M3 5h18v11H12l-5 4v-4H3z"/>',
    };
    const name = {
      present: 'Present',
      timers: 'Timers',
      macros: 'Macros',
      messages: 'Messages',
      prev: 'Previous',
      next: 'Next slide',
    };
    const slides = ['Good morning', 'Please find a seat', 'Let’s begin', 'Thank you for coming'];
    const rounds = [
      [
        ['macros', '“Run the walk-in macro.”'],
        ['next', '“Next slide.”'],
      ],
      [
        ['messages', '“Tell the stage they have five minutes.”'],
        ['next', '“Next slide.”'],
      ],
    ];
    const ph = $('#phone'),
      big = $('#big'),
      cue = $('#cue'),
      go = $('#go'),
      note = $('#phNote'),
      clock = $('#clock'),
      rail = $('#rail');
    rail.innerHTML = Object.keys(icon)
      .map(
        k =>
          `<button type="button" data-k="${k}" aria-label="${name[k]}"><svg viewBox="0 0 24 24" aria-hidden="true">${icon[k]}</svg><span>${name[k]}</span></button>`,
      )
      .join('');
    let round = 0,
      step = 0,
      start = 0,
      miss = 0,
      live = false,
      slide = 0,
      timer;
    const show = () => {
      $('#cur span').textContent = big.firstElementChild.textContent = slides[slide];
      $('#nxt span').textContent = slides[slide + 1] || 'End of service';
    };
    function begin() {
      if (round > 1) {
        round = 0;
        V.t1 = V.t2 = V.m1 = V.m2 = 0;
        $('#times').hidden = true;
        slide = 0;
        big.classList.remove('warm');
        $('#foot').textContent = '';
        show();
      }
      ph.className = 'phone ' + (round ? 'after' : 'before');
      $('#skin').textContent = round ? 'Redesigned remote' : 'Original remote';
      step = 0;
      miss = 0;
      live = true;
      go.hidden = true;
      if (innerWidth <= 900) $('.stage').scrollIntoView();
      note.textContent = '';
      cue.textContent = rounds[round][0][1];
      start = performance.now();
      clearInterval(timer);
      timer = setInterval(() => (clock.textContent = ((performance.now() - start) / 1000).toFixed(1) + ' s'), 100);
    }
    go.addEventListener('click', begin);
    ph.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      const k = b.dataset.k;
      if (k === 'next') slide = Math.min(slide + 1, 3);
      if (k === 'prev') slide = Math.max(slide - 1, 0);
      if (k === 'macros') big.classList.toggle('warm', live ? true : undefined);
      if (k === 'messages') $('#foot').textContent = '5 minutes left';
      show();
      if (!live) {
        note.textContent = `That was ${name[k]}.`;
        return;
      }
      const want = rounds[round][step][0];
      if (k !== want) {
        miss++;
        note.textContent = `That was ${name[k]}. Try another.`;
        ph.classList.remove('miss');
        void ph.offsetWidth;
        ph.classList.add('miss');
        return;
      }
      note.textContent = '';
      if (++step < rounds[round].length) {
        cue.textContent = rounds[round][step][1];
        return;
      }
      live = false;
      clearInterval(timer);
      const s = (performance.now() - start) / 1000;
      clock.textContent = s.toFixed(1) + ' s';
      if (round) {
        V.t2 = s;
        V.m2 = miss;
      } else {
        V.t1 = s;
        V.m1 = miss;
      }
      cue.textContent = round
        ? V.t2 < V.t1
          ? 'Same look, less hunting.'
          : 'Quick either way. Now picture forty cues in a night.'
        : 'That was the original. Now the redesign.';
      $('#boothP').textContent = round
        ? 'The redesign keeps the orange. It adds names to the icons and takes button contrast from 2.7:1 to 7.8:1. You’d also had practice by then, so call this a demo and not a study.'
        : 'White on orange measures 2.7:1, and none of the icons in that row had a name.';
      const m = Math.max(V.t1, V.t2);
      $('#times').hidden = false;
      $('#times').innerHTML = [
        ['Original', V.t1],
        ['Redesign', V.t2],
      ]
        .filter(r => r[1])
        .map(
          r =>
            `<div class="t"><span>${r[0]}</span><i style="width:${(r[1] / m) * 100}%"></i><b>${r[1].toFixed(1)} s</b></div>`,
        )
        .join('');
      go.hidden = false;
      go.textContent = round ? 'Run it again' : 'Take the next cue';
      round++;
      report();
    });
    $('#booth').addEventListener('pointermove', e => {
      const s = e.currentTarget,
        b = s.getBoundingClientRect();
      s.style.setProperty('--mx', e.clientX - b.left + 'px');
      s.style.setProperty('--my', e.clientY - b.top + 'px');
    });
    let heads = '';
    for (let i = 0; i < 34; i++) {
      const x = i * 48 + (i % 3) * 9,
        y = 78 + ((i * 37) % 28),
        r = 19 + (i % 4) * 2;
      heads += `<circle cx="${x}" cy="${y}" r="${r}"/><path d="M${x - 40} 160c0-44 18-58 40-58s40 14 40 58z"/>`;
    }
    $('#crowd').setAttribute('viewBox', '20 0 1540 150');
    $('#crowd').innerHTML = heads;
  }

  /* ---------- still water: things to push around and hand over ---------- */
  {
    const toys = [
      [
        'Bunny, a novel',
        'Now reading Bunny by Mona Awad.',
        'handed me a novel',
        '<g transform="rotate(-8 60 60)"><path d="M28 14h62v92H28z" fill="#d98a9b"/><path d="M28 14h9v92h-9z" fill="#b9687b"/><path d="M90 18h4v90H34v-2h56z" fill="#f8f3ea"/><path d="M52 62c-7-20-4-34 1-34s6 16 6 28c2-13 5-28 11-27s3 18-3 32c8 4 10 24-6 25s-20-17-9-24z" fill="#fff"/><circle cx="58" cy="72" r="2" fill="#1b232e"/><circle cx="67" cy="72" r="2" fill="#1b232e"/><text x="63" y="100" text-anchor="middle" font-size="13" font-weight="600" fill="#fff">Bunny</text></g>',
      ],
      [
        'Apple kombucha',
        'Drinking apple kombucha.',
        'handed me a kombucha',
        '<path d="M50 8h20v9H50z" fill="#1b232e"/><path d="M51 17h18v14c0 8 13 12 13 26v48a7 7 0 0 1-7 7H45a7 7 0 0 1-7-7V57c0-14 13-18 13-26z" fill="#c98a3c"/><path d="M38 60h44v32H38z" fill="#f8f3ea"/><path d="M60 69c-9-6-15 2-12 10s8 9 12 7c4 2 9 1 12-7s-3-16-12-10z" fill="#b8433a"/><path d="M60 69c0-4 2-6 5-7" stroke="#3f5a35" stroke-width="2.5" fill="none"/><path d="M45 56c1-8 9-12 11-20" stroke="#fff" stroke-opacity=".5" stroke-width="3" fill="none" stroke-linecap="round"/>',
      ],
      [
        'Salmon pasta',
        'Can’t resist a good salmon pasta.',
        'handed me salmon pasta',
        '<ellipse cx="60" cy="68" rx="54" ry="36" fill="#f6f8fb"/><ellipse cx="60" cy="65" rx="39" ry="24" fill="#dfe6f0"/><g fill="none" stroke="#efc56b" stroke-width="5" stroke-linecap="round"><path d="M30 66c8-20 50-22 60-2s-46 22-50 6 34-18 38-4-24 12-22 3"/><path d="M36 76c14 12 40 10 50-2M38 56c12-10 32-10 44-2"/></g><path d="M44 56l22-8 8 9-20 11z" fill="#ef8f72"/><path d="M50 58l8 6M57 54l8 6" stroke="#fbd0c0" stroke-width="2"/><circle cx="78" cy="72" r="3" fill="#5c8a52"/><circle cx="44" cy="74" r="3" fill="#5c8a52"/><circle cx="66" cy="78" r="2.5" fill="#5c8a52"/>',
      ],
      [
        'A mixtape',
        'I make oddly specific playlists, one for every mood.',
        'handed me a mixtape',
        '<g transform="rotate(7 60 60)"><rect x="8" y="26" width="104" height="68" rx="8" fill="#2c435f"/><path d="M18 35h84v38H18z" fill="#eadfdd"/><path d="M26 44h68" stroke="#3d5a80" stroke-width="2"/><rect x="32" y="50" width="56" height="18" rx="9" fill="#1b232e"/><circle cx="43" cy="59" r="6" fill="#f6f8fb"/><circle cx="77" cy="59" r="6" fill="#f6f8fb"/><path d="M30 94l5-14h50l5 14z" fill="#1f3047"/></g>',
      ],
      [
        'A television',
        'Watching Dawson’s Creek.',
        'handed me a television',
        '<path d="M44 8l16 20L78 6" stroke="#1b232e" stroke-width="3" fill="none" stroke-linecap="round"/><rect x="10" y="26" width="100" height="76" rx="12" fill="#8b5e45"/><rect x="18" y="34" width="66" height="60" rx="8" fill="#f3b48a"/><circle cx="52" cy="58" r="10" fill="#fff0d6"/><path d="M18 66h66v20a8 8 0 0 1-8 8H26a8 8 0 0 1-8-8z" fill="#4f7a86"/><path d="M44 94l5-26h8l5 26z" fill="#6d4732"/><circle cx="97" cy="46" r="6" fill="#eadfdd"/><circle cx="97" cy="64" r="6" fill="#eadfdd"/><path d="M91 80h12M91 86h12" stroke="#5f3e2c" stroke-width="2"/><path d="M26 102l-4 10M94 102l4 10" stroke="#1b232e" stroke-width="4"/>',
      ],
      [
        'A trinket',
        'Collecting trinkets.',
        'handed me a trinket',
        '<path d="M60 104C30 92 12 62 20 42c8-12 18-4 20-4 0-14 14-20 20-10 6-10 20-4 20 10 2 0 12-8 20 4 8 20-10 50-40 62z" fill="#f0d3c8"/><path d="M60 100V34M60 100L40 42M60 100L80 42M60 100L24 48M60 100L96 48" stroke="#d39d8e" stroke-width="2.5" fill="none"/><path d="M48 100h24l-4 10H52z" fill="#e3b8aa"/>',
      ],
      [
        'A bank’s phone',
        'I worked the fraud lines at a bank, another place where systems meet real people.',
        'handed me the fraud line',
        '<path d="M26 58h68l12 44a6 6 0 0 1-6 8H20a6 6 0 0 1-6-8z" fill="#a5533a"/><path d="M10 50c0-34 100-34 100 0v8H82V46H38v12H10z" fill="#c0694d"/><circle cx="60" cy="82" r="19" fill="#f6efe9"/><circle cx="60" cy="82" r="7" fill="#a5533a"/><g fill="#1b232e"><circle cx="60" cy="69" r="2.5"/><circle cx="69" cy="73" r="2.5"/><circle cx="73" cy="82" r="2.5"/><circle cx="51" cy="73" r="2.5"/><circle cx="47" cy="82" r="2.5"/><circle cx="51" cy="91" r="2.5"/><circle cx="60" cy="95" r="2.5"/></g>',
      ],
    ];
    const pool = $('#pool'),
      jen = $('#jen'),
      say = $('#say');
    let W = 0,
      H = 0,
      hold = null,
      P = { x: -999, y: -999, vx: 0, vy: 0 };
    const it = toys.map((d, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'toy';
      b.setAttribute('aria-label', 'Hand over: ' + d[0]);
      b.innerHTML = `<svg viewBox="0 0 120 120" aria-hidden="true">${d[3]}</svg>`;
      pool.append(b);
      return { b, d, i, x: 0, y: 0, vx: 0, vy: 0, a: 0, ph: i * 1.7 };
    });
    const homes = [
        [0.11, 0.24],
        [0.27, 0.6],
        [0.1, 0.84],
        [0.89, 0.22],
        [0.74, 0.58],
        [0.9, 0.82],
        [0.31, 0.13],
      ],
      small = [
        [0.17, 0.12],
        [0.82, 0.13],
        [0.14, 0.86],
        [0.5, 0.94],
        [0.85, 0.86],
        [0.1, 0.34],
        [0.9, 0.36],
      ];
    const ro = new ResizeObserver(() => {
      W = pool.clientWidth;
      H = pool.clientHeight;
      it.forEach((o, i) => {
        const h = (W < 760 ? small : homes)[i];
        o.hx = h[0] * W;
        o.hy = h[1] * H;
        if (!o.set) {
          o.x = o.hx;
          o.y = o.hy;
          o.set = 1;
        }
      });
    });
    ro.observe(pool);
    let back;
    function give(o) {
      say.textContent = o.d[1];
      jen.classList.add('happy');
      if (!V.toys.includes(o.d[2])) V.toys.push(o.d[2]);
      clearTimeout(back);
      back = setTimeout(() => jen.classList.remove('happy'), 4500);
      report();
      const a = Math.atan2(o.hy - H * 0.52, o.hx - W / 2);
      o.vx = Math.cos(a) * 11;
      o.vy = Math.sin(a) * 11;
    }
    const pos = e => {
      const b = pool.getBoundingClientRect();
      return [e.clientX - b.left, e.clientY - b.top];
    };
    addEventListener(
      'pointermove',
      e => {
        const [x, y] = pos(e);
        P.vx = x - P.x;
        P.vy = y - P.y;
        P.x = x;
        P.y = y;
        if (hold) hold.far += Math.abs(P.vx) + Math.abs(P.vy);
      },
      { passive: true },
    );
    const over = o => Math.hypot(o.x - W / 2, o.y - H * 0.5) < jen.clientWidth * 0.62;
    it.forEach(o => {
      o.b.addEventListener('pointerdown', e => {
        const [x, y] = pos(e);
        hold = { o, dx: o.x - x, dy: o.y - y, far: 0 };
        P.x = x;
        P.y = y;
        o.b.setPointerCapture(e.pointerId);
      });
      const drop = () => {
        if (!hold || hold.o !== o) return;
        const f = hold.far;
        hold = null;
        o.skip = f > 8;
        if (f > 8) {
          if (over(o)) give(o);
          else {
            o.vx = clamp(P.vx, -24, 24);
            o.vy = clamp(P.vy, -24, 24);
          }
        }
      };
      o.b.addEventListener('pointerup', drop);
      o.b.addEventListener('pointercancel', drop);
      o.b.addEventListener('click', () => {
        if (o.skip) {
          o.skip = false;
          return;
        }
        give(o);
      });
    });
    whileSeen(pool, (_, t) => {
      const s = it[0].b.offsetWidth,
        R = s * 0.46,
        J = jen.clientWidth * 0.56;
      for (const o of it) {
        if (hold && hold.o === o) {
          o.x += (P.x + hold.dx - o.x) * 0.5;
          o.y += (P.y + hold.dy - o.y) * 0.5;
          o.a += (clamp(P.vx * 0.02, -0.4, 0.4) - o.a) * 0.1;
        } else {
          o.vx += (o.hx - o.x) * 0.0007;
          o.vy += (o.hy - o.y) * 0.0007 + (calm ? 0 : Math.sin(t / 950 + o.ph) * 0.022);
          const d = Math.hypot(o.x - P.x, o.y - P.y);
          if (!hold && d < 110 && d > R * 0.9) {
            o.vx += clamp(P.vx, -12, 12) * 0.03;
            o.vy += clamp(P.vy, -12, 12) * 0.03;
          }
          const jx = o.x - W / 2,
            jy = o.y - H * 0.5,
            jd = Math.hypot(jx, jy) || 1;
          if (jd < J + R) {
            o.vx += (jx / jd) * 0.35;
            o.vy += (jy / jd) * 0.35;
          }
          for (const q of it)
            if (q !== o) {
              const x = o.x - q.x,
                y = o.y - q.y,
                l = Math.hypot(x, y) || 1;
              if (l < 2 * R) {
                o.vx += (x / l) * (2 * R - l) * 0.03;
                o.vy += (y / l) * (2 * R - l) * 0.03;
              }
            }
          o.vx *= 0.975;
          o.vy *= 0.975;
          o.x = clamp(o.x + o.vx, s * 0.54, W - s * 0.54);
          o.y = clamp(o.y + o.vy, R, H - R);
          o.a += ((calm ? 0 : Math.sin(t / 1300 + o.ph) * 0.1) + o.vx * 0.05 - o.a) * 0.06;
        }
        o.b.style.transform = `translate(${(o.x - s / 2).toFixed(1)}px,${(o.y - s / 2).toFixed(1)}px) rotate(${o.a.toFixed(3)}rad)`;
      }
      P.vx *= 0.8;
      P.vy *= 0.8;
    });
  }

  /* ---------- noticing: wipe a fogged window to read what was behind the first guess ---------- */
  {
    const FS = `precision highp float;uniform vec2 R;uniform float T,D;uniform sampler2D street,blur,mist;
${NOISE}float fog(vec2 p){return texture2D(mist,p/R).r;}
/* drops on the glass: xy is how the surface leans, z how much drop is here */
vec3 drops(vec2 p,float s,float some){
 vec2 q=p/s,id=floor(q);float size=.10+.24*hs(id+s+9.3);if(hs(id+s)>some)return vec3(0);
 vec2 d=fract(q)-.5-(vec2(hs(id+2.1),hs(id+5.7))-.5)*.5;d+=(vec2(ns(q*2.),ns(q*2.+8.))-.5)*.07;
 float on=smoothstep(size,size*.72,length(d));return vec3(d/size*on,on);}
void main(){
 vec2 p=vec2(gl_FragCoord.x/D,R.y-gl_FragCoord.y/D),x=vec2(2.,0.),y=vec2(0.,2.);
 float f=fog(p);vec2 slope=vec2(fog(p+x)-fog(p-x),fog(p+y)-fog(p-y));
 vec3 d=drops(p+vec2(4.,19.),78.,.15);if(d.z<.02)d=drops(p,34.,.26);if(d.z<.02)d=drops(p+vec2(13.,7.),17.,.24);
 float on=d.z*smoothstep(.80,.97,f)*smoothstep(190.,260.,p.y)*smoothstep(110.,180.,R.y-p.y);
 vec3 haze=mix(texture2D(blur,p/R).rgb,vec3(.56,.66,.785),.42)*(.94+.12*fb(p*.35)+.05*hs(p))+(fb(p*.004+vec2(T*.015,0.))-.5)*.10;
 vec3 drop=texture2D(street,(p-d.xy*46.)/R).rgb;
 float lean=dot(d.xy,vec2(-.45,-.8));vec2 glint=d.xy-vec2(-.34,-.44);
 drop+=pow(max(0.,lean),2.)*.55-max(0.,-lean)*.10+.75*exp(-dot(glint,glint)*26.);
 /* finger marks show the evening outside; only a real wipe is clear enough to read through */
 vec3 col=mix(mix(texture2D(street,p/R).rgb,haze,smoothstep(.04,.90,f)),drop,on);float a=smoothstep(.04,.30,f);
 /* water gathers along the edge of a wipe */
 float rim=dot(slope,vec2(.35,.94));col+=rim*(rim>0.?.34:.16);a=max(a,min(1.,abs(rim)*.5));
 /* the window melts into the sections above and below */
 float edge=smoothstep(0.,90.,p.y)*smoothstep(0.,110.,R.y-p.y);
 col=mix(vec3(.239,.353,.502),col,edge);a=mix(1.,a,edge);
 gl_FragColor=vec4(clamp(col,0.,1.)*a,a);
}`;
    /* evening lights behind the glass: across, down, size, color, strength */
    const LIGHTS = [
      [0.08, 0.3, 74, '240,135,107', 0.55],
      [0.17, 0.62, 46, '199,211,236', 0.5],
      [0.3, 0.22, 38, '234,223,221', 0.5],
      [0.42, 0.74, 88, '110,155,166', 0.5],
      [0.55, 0.2, 56, '139,169,208', 0.6],
      [0.67, 0.66, 60, '240,170,130', 0.5],
      [0.78, 0.28, 92, '199,211,236', 0.42],
      [0.9, 0.58, 70, '240,135,107', 0.5],
      [0.95, 0.18, 40, '234,223,221', 0.5],
      [0.6, 0.46, 34, '255,214,180', 0.4],
      [0.24, 0.84, 52, '139,169,208', 0.5],
      [0.84, 0.84, 44, '234,223,221', 0.4],
    ];
    const sec = $('#how'),
      glass = $('#mist'),
      btn = $('#wipe');
    const { gl, U } = shader(glass, FS, ['R', 'T', 'D', 'street', 'blur', 'mist']);
    /* one texture slot for each picture the shader reads */
    if (U)
      ['street', 'blur', 'mist'].forEach((name, i) => {
        gl.activeTexture(gl.TEXTURE0 + i);
        gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
        for (const wrap of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
          gl.texParameteri(gl.TEXTURE_2D, wrap, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.uniform1i(U[name], i);
      });
    /* the fog itself: white is fogged, black is wiped */
    const fog = document.createElement('canvas').getContext('2d'),
      blur = document.createElement('canvas').getContext('2d');
    let W = 1,
      H = 1,
      last = null,
      drips = [],
      sweep = null,
      clear = false,
      dirty = true;

    function paintStreet(c, soft) {
      const g = c.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#253c5b');
      g.addColorStop(0.55, '#192944');
      g.addColorStop(1, '#233956');
      c.fillStyle = g;
      c.fillRect(0, 0, W, H);
      for (const [across, down, size, color, strength] of LIGHTS) {
        const x = across * W,
          y = down * H,
          r = size * clamp(W / 1100, 0.6, 1.2) * (soft ? 1.7 : 1),
          l = c.createRadialGradient(x, y, 0, x, y, r);
        l.addColorStop(0, `rgba(${color},${strength * (soft ? 0.5 : 0.32)})`);
        l.addColorStop(soft ? 0.4 : 0.86, `rgba(${color},${strength * (soft ? 0.3 : 0.4)})`);
        l.addColorStop(1, `rgba(${color},0)`);
        c.fillStyle = l;
        c.fillRect(x - r, y - r, r * 2, r * 2);
      }
    }
    function picture(unit, src) {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    }
    function wipeAll(strength = 1) {
      fog.fillStyle = `rgba(0,0,0,${strength})`;
      fog.fillRect(0, 0, W, H);
      dirty = true;
    }
    /* fog the window over and write the first guess on it with a finger */
    function breathe() {
      const size = clamp(W * 0.135, 76, 168),
        lines = [''];
      fog.fillStyle = '#fff';
      fog.fillRect(0, 0, W, H);
      fog.save();
      fog.translate(W / 2, H / 2 + 20);
      fog.rotate(-0.045);
      fog.font = `${size}px "Reenie Beanie", cursive`;
      fog.textAlign = 'center';
      fog.textBaseline = 'middle';
      fog.fillStyle = fog.strokeStyle = '#5c5c5c';
      fog.lineWidth = size * 0.03;
      fog.lineJoin = 'round';
      for (const word of $('#guess').textContent.split(' ')) {
        const longer = `${lines.at(-1)} ${word}`.trim();
        if (fog.measureText(longer).width < W * 0.86) lines[lines.length - 1] = longer;
        else lines.push(word);
      }
      lines.forEach((line, i) => {
        const y = (i - (lines.length - 1) / 2) * size * 0.78;
        fog.fillText(line, 0, y);
        fog.strokeText(line, 0, y);
      });
      fog.restore();
      drips = [];
      for (let i = 0; i < 5; i++) drip(W * (0.2 + 0.6 * Math.random()), H * 0.54, 13, H * (0.1 + Math.random() * 0.25));
      dirty = true;
    }
    function drip(x, y, speed, length) {
      if (!calm && drips.length < 26) drips.push({ x, y, speed, end: y + length, width: 3 + Math.random() * 4 });
    }
    function wipe(from, to) {
      const r = clamp(W * 0.045, 30, 54),
        far = Math.hypot(to[0] - from[0], to[1] - from[1]),
        steps = Math.max(1, Math.ceil(far / (r * 0.22)));
      for (let i = 0; i <= steps; i++) {
        const x = from[0] + ((to[0] - from[0]) * i) / steps,
          y = from[1] + ((to[1] - from[1]) * i) / steps,
          g = fog.createRadialGradient(x, y, r * 0.55, x, y, r);
        g.addColorStop(0, 'rgba(0,0,0,.95)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        fog.fillStyle = g;
        fog.fillRect(x - r, y - r, r * 2, r * 2);
      }
      if (Math.random() < far / 420) drip(to[0], to[1] + r * 0.8, 20 + Math.random() * 60, 60 + Math.random() * 190);
      V.wiped = dirty = true;
    }
    /* the button's own wipe: back and forth down the window, then whatever is left lets go */
    function sweepOn(dt) {
      sweep.t += dt / 2.4;
      if (sweep.t < 1) {
        const rows = Math.ceil(H / 66),
          row = Math.floor(sweep.t * rows),
          part = sweep.t * rows - row,
          to = [(row % 2 ? 1 - part : part) * W, (row + part * 0.6) * 66];
        if (sweep.at) wipe(sweep.at, to);
        sweep.at = to;
      } else if (sweep.t < 1.6) wipeAll(Math.min(1, dt * 5));
      else {
        wipeAll();
        sweep = null;
      }
    }

    fit($('#street'), s => {
      W = s.w;
      H = s.h;
      paintStreet(s.c);
      if (!U) return;
      const d = Math.min(devicePixelRatio || 1, 1.5);
      glass.width = W * d;
      glass.height = H * d;
      gl.viewport(0, 0, glass.width, glass.height);
      gl.uniform2f(U.R, W, H);
      gl.uniform1f(U.D, glass.width / W);
      for (const c of [fog, blur]) {
        c.canvas.width = W / 1.5;
        c.canvas.height = H / 1.5;
        c.scale(1 / 1.5, 1 / 1.5);
      }
      paintStreet(blur, true);
      picture(0, s.c.canvas);
      picture(1, blur.canvas);
      if (clear) wipeAll();
      else breathe();
    });
    if (U) {
      sec.classList.remove('plain');
      /* write the guess again once its handwriting has loaded */
      document.fonts.load('40px "Reenie Beanie"').then(() => clear || V.wiped || breathe());
      sec.addEventListener('pointermove', e => {
        const b = sec.getBoundingClientRect(),
          to = [e.clientX - b.left, e.clientY - b.top];
        if (last) wipe(last, to);
        last = to;
      });
      for (const end of ['pointerleave', 'pointercancel']) sec.addEventListener(end, () => (last = null));
      btn.addEventListener('click', () => {
        clear = !clear;
        btn.textContent = clear ? 'Breathe on it again' : 'Wipe it clear';
        sweep = clear && !calm ? { t: 0 } : null;
        if (!clear) breathe();
        else if (calm) wipeAll();
        V.wiped = true;
      });
      whileSeen(sec, (dt, t) => {
        if (sweep) sweepOn(dt / 1000);
        /* a drip only thins the fog, like a finger mark */
        fog.globalCompositeOperation = 'darken';
        fog.strokeStyle = '#5c5c5c';
        fog.lineCap = 'round';
        for (const p of drips) {
          fog.lineWidth = p.width;
          fog.beginPath();
          fog.moveTo(p.x, p.y);
          p.x += (Math.random() - 0.5) * 0.5;
          p.y += (p.speed * dt * (0.4 + Math.random())) / 1000;
          fog.lineTo(p.x, p.y);
          fog.stroke();
          dirty = true;
        }
        fog.globalCompositeOperation = 'source-over';
        drips = drips.filter(p => p.y < p.end);
        if (dirty) picture(2, fog.canvas);
        dirty = false;
        gl.uniform1f(U.T, calm ? 4 : (t / 1000) % 4000);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      });
    }
  }

  /* ---------- tracker: quiet days are drawn as rising water ---------- */
  {
    const FLOW = ['Open', 'Awaiting docs', 'Sent', 'Scheduled', 'Closed'];
    const NEXT = [
      'Schedule in-office aid session',
      'Walk patient through documents',
      'Follow up with specialist office',
      'Reminder call before appointment',
      'Patient seen',
    ];
    const seed = () =>
      [
        ['A. Martinez', 'Cardiology', 3, 1],
        ['T. Brown', 'GI and hepatology', 4, 0],
        ['D. Williams', 'Orthopedics', 1, 2],
        ['R. Thompson', 'Optometry', 2, 1],
        ['M. Davis', 'Dermatology', 0, 0],
        ['J. Wilson', 'Neurology', 3, 0],
        ['L. Garcia', 'Mental health', 4, 0],
      ].map((r, id) => ({ id, name: r[0], spec: r[1], st: r[2], q: r[3] }));
    const box = $('#rows'),
      msg = $('#deskMsg');
    let rows = seed(),
      day = 1;
    const el = {};
    rows.forEach(r => {
      const li = document.createElement('li');
      li.innerHTML =
        '<div><b></b><small></small></div><div class="na"></div><div class="stt"><span></span><br> <small class="d"></small></div><div class="act"></div>';
      el[r.id] = li;
    });
    function draw() {
      const was = {};
      rows.forEach(r => (was[r.id] = el[r.id].isConnected ? el[r.id].offsetTop : null));
      for (const r of rows) {
        const li = el[r.id],
          done = r.st === 4,
          under = !done && r.q >= 3;
        li.className = done ? 'done' : under ? 'sunk' : '';
        li.style.setProperty('--q', done ? 0 : Math.min(r.q, 3.12));
        li.querySelector('b').textContent = r.name;
        li.querySelector('small').textContent = r.spec;
        li.querySelector('.na').textContent = NEXT[r.st];
        li.querySelector('.stt span').textContent = FLOW[r.st];
        li.querySelector('.d').textContent = done ? '' : !r.q ? 'Moved today' : `Quiet ${r.q} day${r.q > 1 ? 's' : ''}`;
        const act = li.querySelector('.act');
        if (done) act.innerHTML = '<div class="fin">Done</div>';
        else if (!act.querySelector('button'))
          act.innerHTML = `<button type="button" style="width:100%" data-id="${r.id}" aria-label="Move ${r.name} forward">Move forward</button>`;
        const at = box.children[rows.indexOf(r)];
        if (at !== li) box.insertBefore(li, at || null);
      }
      if (!calm)
        rows.forEach(r => {
          const d = was[r.id] === null ? 0 : was[r.id] - el[r.id].offsetTop;
          if (d)
            el[r.id].animate([{ transform: `translateY(${d}px)` }, { transform: 'none' }], {
              duration: 550,
              easing: 'cubic-bezier(.3,.8,.3,1)',
            });
        });
      $('#day').textContent = `Day ${day}, ${rows.filter(r => r.st === 4).length} of 7 closed`;
    }
    const lit = d => $$('#why li').forEach(x => x.classList.toggle('lit', x.dataset.d === d));
    box.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      const r = rows.find(x => String(x.id) === b.dataset.id);
      r.st++;
      r.q = 0;
      if (r.st === 4) V.closed++;
      msg.textContent =
        r.st === 4
          ? `${r.name} was seen. That referral is closed.`
          : `${r.name} is ${FLOW[r.st].toLowerCase()}. Next action: ${NEXT[r.st].toLowerCase()}.`;
      lit(r.st === 4 ? 'close' : 'next');
      draw();
      if (r.st === 4) ($('#rows button') || $('#reset')).focus({ preventScroll: true });
    });
    $('#pass').addEventListener('click', () => {
      day++;
      V.days++;
      rows.forEach(r => {
        if (r.st < 4) r.q += 1 + (r.name.length % 2);
      });
      const open = rows.filter(r => r.st < 4).length,
        s = rows.filter(r => r.st < 4 && r.q >= 3).length;
      msg.textContent = !open
        ? 'Every referral is closed. Nothing left to go quiet.'
        : s
          ? `${s} referral${s > 1 ? 's are' : ' is'} under after three or more quiet days. Run triage.`
          : 'A day passed. The water rose on every open row.';
      lit('row');
      draw();
    });
    $('#triage').addEventListener('click', () => {
      rows.sort((a, b) => (a.st === 4) - (b.st === 4) || b.q - a.q);
      msg.textContent = 'Sorted by days without movement. Start at the top.';
      lit('quiet');
      draw();
    });
    $('#reset').addEventListener('click', () => {
      rows = seed();
      day = 1;
      msg.textContent = 'Let a few days pass, then run triage.';
      lit('');
      draw();
    });
    draw();
  }

  /* ---------- principles ---------- */
  {
    const P = [
      [
        'Find the cause, not the symptom.',
        '“Patients don’t follow through” was the symptom. “No one owns the referral” was the cause. Design for the second one.',
        '#care',
        'See it in Closing the Care Gap',
      ],
      [
        'Carry the load people can’t.',
        'Asking patients to gather documents alone assumed effort they couldn’t spare. So I sat with them and filled out applications in person.',
        '#care',
        'See it in Closing the Care Gap',
      ],
      [
        'Keep the brand. Remove the barrier.',
        'Accessibility work doesn’t mean erasing identity. The remote kept its orange; only the contrast changed.',
        '#booth',
        'See it in Rethink the Remote',
      ],
      [
        'Design it to outlast you.',
        'A fix that depends on one person isn’t a system. SOPs, a tracker and partner relationships kept referrals closing.',
        '#try',
        'See it in the tracker',
      ],
    ];
    const box = $('#rules');
    box.innerHTML = P.map(
      (p, i) =>
        `<div class="rule"><h3><button type="button" aria-expanded="${!i}" aria-controls="ru${i}">${p[0]}<i aria-hidden="true"></i></button></h3><div class="more${i ? '' : ' open'}" id="ru${i}"><div><p>${p[1]}</p><a href="${p[2]}">${p[3]}</a></div></div></div>`,
    ).join('');
    box.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      const on = b.getAttribute('aria-expanded') !== 'true';
      b.setAttribute('aria-expanded', on);
      $('#' + b.getAttribute('aria-controls')).classList.toggle('open', on);
      if (on) {
        const n = b.textContent;
        V.rules = V.rules.filter(x => x !== n).concat(n);
      }
    });
    $('#principles').addEventListener('pointermove', e => {
      const s = e.currentTarget,
        b = s.getBoundingClientRect();
      s.style.setProperty('--mx', e.clientX - b.left + 'px');
      s.style.setProperty('--my', e.clientY - b.top + 'px');
    });
  }

  /* ---------- resume: sediment that shifts under the pointer ---------- */
  {
    const box = $('#strata'),
      L = $$('.layer').map((el, i) => {
        el.insertAdjacentHTML('afterbegin', '<svg preserveAspectRatio="none" aria-hidden="true"><path/></svg>');
        return { el, p: el.querySelector('path'), i, b: 0, x: 0.5, to: 0 };
      });
    let W = 0;
    const line = o => {
      let d = 'M0 57';
      for (let x = 0; x <= W + 12; x += 12)
        d += `L${x} ${(30 + Math.sin(x / 190 + o.i * 2.1) * 11 + Math.sin(x / 83 + o.i) * 4 - o.b * 22 * Math.exp(-(((x - o.x) / 130) ** 2))).toFixed(1)}`;
      o.p.setAttribute('d', d + `L${W + 12} 57Z`);
    };
    const ro = new ResizeObserver(() => {
      W = box.clientWidth;
      L.forEach(line);
    });
    ro.observe(box);
    box.addEventListener('pointermove', e => {
      const b = box.getBoundingClientRect();
      for (const o of L) {
        const y = e.clientY - o.el.getBoundingClientRect().top;
        o.goal = e.clientX - b.left;
        o.to = Math.max(0, 1 - Math.abs(y) / 190);
      }
    });
    box.addEventListener('pointerleave', () => L.forEach(o => (o.to = 0)));
    if (!calm)
      whileSeen(box, () => {
        for (const o of L) {
          if (o.to < 0.01 && o.b < 0.01) continue;
          o.b += (o.to - o.b) * 0.1;
          o.x += ((o.goal ?? o.x) - o.x) * 0.14;
          line(o);
        }
      });
  }

  /* ---------- base: observe, then invite ---------- */
  /* where the visit went: which section fills the middle of the screen, and any turning back */
  const PLACE = {
    hero: 'at the surface',
    work: 'with the case studies',
    how: 'at the fogged window',
    care: 'with the 214 referrals',
    try: 'at the tracker',
    booth: 'in the booth',
    principles: 'on the principles',
    about: 'getting to know me',
    resume: 'in the resume layers',
  };
  setInterval(() => {
    if (document.hidden) return;
    const el = document.elementFromPoint(innerWidth / 2, innerHeight * 0.55),
      sec = el && el.closest('section');
    if (sec && PLACE[sec.id]) V.time[sec.id] = (V.time[sec.id] || 0) + 0.5;
  }, 500);
  const span = n => {
    n = Math.max(1, Math.round(n));
    const m = (n / 60) | 0,
      k = n % 60,
      p = (v, w) => `${v} ${w}${v === 1 ? '' : 's'}`;
    return m ? p(m, 'minute') + (k ? ` and ${p(k, 'second')}` : '') : p(k, 'second');
  };
  /* what the first thing they handed over says about them */
  const GIFT = {
    'handed me a novel': 'The first thing you handed me was a novel. You start with the story.',
    'handed me a kombucha':
      'The first thing you handed me was a drink. You looked after me before you asked me anything.',
    'handed me salmon pasta':
      'The first thing you handed me was dinner. Good working relationships have started with less.',
    'handed me a mixtape': 'The first thing you handed me was a mixtape. You set the mood before you get to the facts.',
    'handed me a television':
      'The first thing you handed me was a television. You got comfortable. Stay as long as you like.',
    'handed me a trinket':
      'The first thing you handed me was a trinket, the one thing here with no job to do. You notice small, lovely things.',
    'handed me the fraud line':
      'The first thing you handed me was the fraud line. You passed over dinner and went for the hard job.',
  };
  /* what lingering there suggests */
  const LINGER = {
    hero: 'You like to read the water before you get in.',
    work: 'You went looking for the evidence.',
    how: 'You wanted to know how I think before you saw what I’ve made.',
    care: 'It’s hard to scroll past people who are waiting.',
    try: 'You’d rather work a system than be told about it.',
    booth: 'You wanted to feel the problem for yourself.',
    principles: 'You look for what someone believes.',
    about: 'You came for the work and stayed for the person.',
    resume: 'You dig until you reach the bottom layer.',
  };
  /* the five things worth remembering about a visit; each earns one large pebble */
  function seenList() {
    const o = [],
      s = n => (n === 1 ? '' : 's'),
      tap = n => (n ? `${n} wrong tap${s(n)}` : 'no wrong taps'),
      lifted = Math.min(V.lifted, 213),
      left = 214 - lifted;
    if (V.toys.length) o.push(GIFT[V.toys[0]]);
    if (V.lifted && V.owner)
      o.push(
        `You carried ${lifted} referral${s(lifted)} by hand. ${left} ${left === 1 ? 'was' : 'were'} still waiting, so you changed the system instead.`,
      );
    else if (V.owner)
      o.push('You didn’t carry a single referral by hand. You went straight for the system and gave all 214 an owner.');
    else if (V.lifted)
      o.push(
        `You carried ${lifted} referral${s(lifted)} up by hand. ${left} ${left === 1 ? 'is' : 'are'} still down there, waiting for an owner.`,
      );
    if (V.t1 && V.t2) {
      const saved = (V.t1 - V.t2) * 40;
      o.push(
        saved >= 20
          ? `In the dark, the old remote took you ${V.t1.toFixed(1)} seconds and the new one ${V.t2.toFixed(1)}. Over forty cues, you’d get ${span(saved)} of your night back.`
          : 'You ran both remotes in the dark, and the old one barely slowed you down. You adapt fast. Someone on their first night might not.',
      );
    } else if (V.t1)
      o.push(
        `You found your cue in the dark in ${V.t1.toFixed(1)} seconds, with ${tap(V.m1)}, on a remote with no names on its icons.`,
      );
    if (V.pebbles.length) {
      const one = V.dropped === 1,
        mixed = new Set(V.pebbles.map(p => p.pace)).size > 1;
      o.push(
        mixed
          ? 'You kept changing pace in the water, so your pebbles came out in different shapes and colors. Nobody else has this set.'
          : `${{ slow: 'You took your time in the water', steady: 'You kept an even pace in the water', quick: 'You moved quickly in the water' }[V.pace]}, so your ${one ? 'pebble' : 'pebbles'} came out ${{ slow: 'wide and teal', steady: 'round and blue', quick: 'small and rose' }[V.pace]}. Nobody else has ${one ? 'this one' : 'this set'}.`,
      );
    }
    const long = Object.entries(V.time)
        .filter(t => t[1] >= 2)
        .sort((a, b) => b[1] - a[1]),
      top = long.find(t => t[0] !== 'hero') || long[0];
    if (top) o.push(`You stayed longest ${PLACE[top[0]]}, about ${span(top[1])}. ${LINGER[top[0]]}`);
    return o;
  }
  /* smaller pebbles: a quiet trace of each stop, kept in the pile and out of the list */
  function traces() {
    const t = Object.keys(PLACE)
      .filter(k => V.time[k] >= 0.5)
      .map(k => `You stopped ${PLACE[k]}.`);
    for (const [k, n] of [
      ['care', 'the care gap study'],
      ['booth', 'the remote study'],
      ['about', 'my whole story'],
    ])
      if (V.read[k] >= 0.9) t.push(`You read ${n} to the end.`);
    if (V.wiped) t.push('You wiped the glass to see what was behind the first guess.');
    if (V.closed) t.push(V.closed === 1 ? 'You got one patient seen.' : `You got ${V.closed} patients seen.`);
    if (V.rules.length) t.push(`You opened “${V.rules[V.rules.length - 1]}”`);
    return t.concat(V.toys.slice(1).map(x => `You also ${x}.`));
  }
  let told = '';
  function report() {
    const o = seenList(),
      small = traces(),
      key = o.join() + small.join() + V.pebbles.length;
    if (key === told) return;
    told = key;
    const hands =
      V.pebbles.length ||
      V.wiped ||
      V.lifted ||
      V.owner ||
      V.days ||
      V.closed ||
      V.t1 ||
      V.rules.length ||
      V.toys.length;
    $('#lead').textContent = hands
      ? 'This is what I’d remember about your visit.'
      : 'You came down without touching much. That’s behavior too: you probably know what you’re looking for.';
    $('#obs').innerHTML = o.map((x, i) => `<li>${stone(i)}<span>${x}</span></li>`).join('');
    const note = {
      slow: 'You were taking your time when you dropped this one.',
      steady: 'You were moving at an even pace when you dropped this one.',
      quick: 'You were moving quickly when you dropped this one.',
    };
    const btn = (label, size, svg, at) =>
      `<button type="button" aria-pressed="false" aria-label="${label}" style="--s:${size.toFixed(2)}">${svg.replace('<svg', `<svg aria-hidden="true" style="animation-delay:${at.toFixed(2)}s"`)}</button>`;
    /* insights first, then stops, then the visitor's own, exactly as they were dropped at the rim */
    $('#stones').innerHTML =
      o.map((_, i) => btn(`Insight ${i + 1}`, [1.22, 1.06, 1.28, 1.1, 1.18][i % 5], stone(i), i * 0.07)).join('') +
      small
        .map((_, i) => btn(`Stop ${i + 1}`, [0.72, 0.6, 0.78, 0.66][i % 4], stone(i + 2), 0.35 + i * 0.05))
        .join('') +
      V.pebbles
        .map((p, i) => btn(`Pebble you dropped, ${i + 1}`, PACE[p.pace].w * p.size * 0.6, pebbleSvg(p), 0.7 + i * 0.06))
        .join('');
    const lines = o.concat(
        small,
        V.pebbles.map(p => note[p.pace]),
      ),
      bs = $$('#stones button');
    const pick = b => {
      bs.forEach(x => x.setAttribute('aria-pressed', x === b));
      $('#told').textContent = lines[bs.indexOf(b)];
    };
    bs.forEach(b => {
      b.addEventListener('click', () => pick(b));
      b.addEventListener('pointerenter', e => {
        if (e.pointerType === 'mouse') pick(b);
      });
    });
    $('#told').textContent = 'Pick up a pebble to see what it remembers.';
  }
  new IntersectionObserver(
    ([e]) => {
      if (e.isIntersecting) report();
    },
    { threshold: 0.05 },
  ).observe($('#base'));
  new IntersectionObserver(([e]) => $('#stones').classList.toggle('in', e.isIntersecting), { threshold: 0.3 }).observe(
    $('.floor'),
  );
  report();
  addEventListener('visit', report);

  const why = ['Product design role', 'UX research role', 'Internship or new grad', 'Coffee chat', 'Just saying hi'];
  let reason = why[0];
  $('#pick').innerHTML = why.map((x, i) => `<button type="button" aria-pressed="${!i}">${x}</button>`).join('');
  $('#pick').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    reason = b.textContent;
    $$('#pick button').forEach(x => x.setAttribute('aria-pressed', x === b));
  });
  $('#note').addEventListener('submit', e => {
    e.preventDefault();
    const n = $('#cname').value.trim(),
      m = $('#cmsg').value.trim(),
      st = $('#cstat');
    const text = `Hi Jenny, I’m reaching out about: ${reason.toLowerCase()}.${m ? '\n\n' + m : ''}${n ? '\n\n' + n : ''}`;
    const fail = () => {
      st.textContent = 'Your browser blocked copying. Here’s your note to select: ' + text;
    };
    if (!navigator.clipboard) return fail();
    navigator.clipboard.writeText(text).then(() => {
      st.textContent = 'Note copied. Paste it into a LinkedIn message.';
    }, fail);
  });

  /* jar in the nav fills as you go down */
  const links = $$('.nav nav a'),
    spots = $$('main>section'),
    group = {
      work: '#work',
      how: '#work',
      care: '#work',
      try: '#work',
      booth: '#work',
      resume: '#resume',
      base: '#contact',
    };
  const depth = () => {
    const p = clamp(scrollY / (document.documentElement.scrollHeight - innerHeight), 0, 1);
    $('#fill').setAttribute('y', 28 - 26 * p);
    let at = '';
    spots.forEach(x => {
      if (x.getBoundingClientRect().top < innerHeight * 0.45) at = x.id;
    });
    links.forEach(a => a.classList.toggle('on', a.getAttribute('href') === group[at]));
  };
  addEventListener('scroll', depth, { passive: true });
  depth();
}
