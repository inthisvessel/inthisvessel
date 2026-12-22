/* Closing the Care Gap: the interactive blocks. Each one keeps its data in a list at its top. */
(() => {
  const $ = (s, r = document) => r.querySelector(s),
    $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = p => 1 - Math.pow(1 - p, 3);
  // seeded so the mock data looks the same on every visit
  let seed = 11;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  // run fn once when el scrolls into view
  const onView = (el, fn, threshold = 0.3) => {
    const io = new IntersectionObserver(
      es => {
        if (es[0].isIntersecting) {
          io.disconnect();
          fn();
        }
      },
      { threshold },
    );
    io.observe(el);
  };
  // toggle group: one aria-pressed button at a time
  const pressGroup = (btns, onPick) =>
    btns.forEach(b =>
      b.addEventListener('click', () => {
        btns.forEach(x => x.setAttribute('aria-pressed', x === b));
        onPick(b);
      }),
    );

  // accessible tabs with arrow-key support; onSelect(index) renders the panel
  function tabs(list, onSelect) {
    const ts = $$('[role="tab"]', list);
    const pick = t => {
      ts.forEach(x => {
        const on = x === t;
        x.setAttribute('aria-selected', on);
        x.tabIndex = on ? 0 : -1;
      });
      onSelect(ts.indexOf(t));
    };
    list.addEventListener('click', e => {
      const t = e.target.closest('[role="tab"]');
      if (t) pick(t);
    });
    list.addEventListener('keydown', e => {
      const i = ts.indexOf(document.activeElement);
      if (i < 0) return;
      const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      const n = step ? (i + step + ts.length) % ts.length : e.key === 'Home' ? 0 : e.key === 'End' ? ts.length - 1 : -1;
      if (n < 0) return;
      e.preventDefault();
      ts[n].focus();
      pick(ts[n]);
    });
    pick(ts.find(t => t.getAttribute('aria-selected') === 'true') || ts[0]);
  }
  // build tab buttons from data for a single re-rendered panel
  function dataTabs(listId, panelId, items, label, render) {
    const list = $('#' + listId),
      panel = $('#' + panelId);
    list.innerHTML = items
      .map(
        (d, i) =>
          `<button role="tab" type="button" id="${listId}-${i}" aria-controls="${panelId}" aria-selected="${i === 0}">${label(d, i)}</button>`,
      )
      .join('');
    tabs(list, i => {
      panel.setAttribute('aria-labelledby', `${listId}-${i}`);
      panel.innerHTML = render(items[i], i);
    });
  }

  /* ---------- line icons (24px grid), drawn in by stroke ---------- */
  const ICONS = {
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    people:
      '<circle cx="9" cy="8" r="3"/><path d="M3 19c0-3 3-5 6-5s6 2 6 5"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14c3 0 5 2 5 5"/>',
    building: '<path d="M4 20V7l8-4 8 4v13H4"/><path d="M9 20v-4h6v4M8 10h2M14 10h2"/>',
    form: '<path d="M7 3h7l4 4v14H7V3"/><path d="M14 3v4h4M10 12h5M10 16h5"/>',
    fax: '<rect x="3" y="9" width="18" height="10" rx="2"/><path d="M7 9V4h8l2 2v3M7 14h5"/>',
    phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
    email: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
    portal: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M3 8h18M8 21h8M12 17v4"/>',
    eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12"/><circle cx="12" cy="12" r="3"/>',
    owner: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-7 8-7s8 3 8 7"/>',
    heart: '<path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10"/>',
    sprout: '<path d="M12 21v-9M12 12C12 8 9 6 5 6c0 4 3 6 7 6M12 10c0-3 2-5 6-5 0 3-2 5-6 5"/>',
    checklist:
      '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8l1.5 1.5L12 7M14 8h3M8 14l1.5 1.5L12 13M14 14h3"/>',
    table: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M3 14h18M9 4v16"/>',
    flag: '<path d="M5 21V4h12l-2 4 2 4H5"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    knot: '<path d="M3 12c2-6 5 6 7 0s5 6 7 0 3 2 4 0"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M16 7l3 3"/>',
    doctor: '<circle cx="12" cy="7" r="3.5"/><path d="M5 21c0-4 3-7 7-7s7 3 7 7M9 14v3a3 3 0 0 0 6 0v-3"/>',
    idcard:
      '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2"/><path d="M6 16c.5-1.5 1.7-2 3-2s2.5.5 3 2M14 10h4M14 13h3"/>',
    pen: '<path d="M4 20l4-1L19 8l-3-3L5 16l-1 4"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"/>',
    bell: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l2 2H4l2-2"/><path d="M10 20a2 2 0 0 0 4 0"/>',
    sms: '<path d="M4 5h16v11H9l-5 4V5"/><path d="M8 9h8M8 12h5"/>',
    chart: '<path d="M4 4v16h16"/><path d="M8 16v-4M12 16V8M16 16v-6"/>',
    ehr: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M12 8v6M9 11h6"/>',
  };
  // pathLength="1" lets one dash rule draw any shape in, whatever its length
  const icon = n =>
    `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n].replace(/<(path|circle|rect)/g, '<$1 pathLength="1"')}</svg>`;
  $$('[data-icon]').forEach(el => {
    el.innerHTML = icon(el.dataset.icon);
  });

  /* ---------- phase menu: mark the phase being read ---------- */
  const railLinks = $$('.rail a'),
    phases = $$('[data-phase]');
  let phaseCur = -2;
  function onScroll() {
    // the active phase is the last one whose heading has passed the upper third of the screen
    let cur = -1;
    phases.forEach((s, i) => {
      if (s.getBoundingClientRect().top < innerHeight * 0.35) cur = i;
    });
    if (cur === phaseCur) return;
    phaseCur = cur;
    railLinks.forEach((a, i) => {
      a.classList.toggle('on', i === cur);
      if (i === cur) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
  }
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- hero: the wait, one square per day ---------- */
  const cal = $('#cal'),
    DAYS = 371;
  cal.innerHTML = '<i></i>'.repeat(DAYS);
  const cells = [...cal.children],
    calDay = $('#calDay'),
    calLab = $('#calLab');
  let calRaf;
  function runCal(mode) {
    cancelAnimationFrame(calRaf);
    const before = mode === 'before',
      target = before ? DAYS : 14,
      cls = before ? 'w' : 's',
      dur = before ? 2400 : 900;
    const paint = n =>
      cells.forEach((c, i) => {
        c.className = i < n ? cls : '';
      });
    const finish = () => {
      paint(target);
      calDay.textContent = before ? '365+' : '14';
      calLab.textContent = before ? 'days and still waiting' : 'days to a specialist visit';
    };
    if (reduce) {
      finish();
      return;
    }
    calLab.textContent = before ? 'days waiting' : 'days to a visit';
    const t0 = performance.now();
    const step = t => {
      const p = clamp((t - t0) / dur, 0, 1),
        n = Math.round(target * ease(p));
      paint(n);
      calDay.textContent = Math.min(n, 365);
      if (p < 1) calRaf = requestAnimationFrame(step);
      else finish();
    };
    calRaf = requestAnimationFrame(step);
  }
  pressGroup($$('[data-cal]'), b => runCal(b.dataset.cal));
  runCal('before');

  /* ---------- research plan: methods inside the double diamond ---------- */
  // each lens is a kind of evidence; icons are drawn around 0,0 to sit inside a circle
  const LENSES = {
    listen: {
      name: 'Listen',
      hint: 'what people say',
      color: 'var(--teal)',
      ic: '<path d="M-10-8h20a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3h-9l-6 5v-5h-5a3 3 0 0 1-3-3v-9a3 3 0 0 1 3-3z"/>',
    },
    watch: {
      name: 'Watch',
      hint: 'what people do',
      color: 'var(--gold)',
      ic: '<path d="M-12 0Q0-12 12 0Q0 12-12 0z"/><circle r="4"/>',
    },
    read: {
      name: 'Read the record',
      hint: 'what the data shows',
      color: 'var(--accent)',
      ic: '<path d="M-7-10h9l5 5v15h-14z"/><path d="M-3-1h6M-3 4h6"/>',
    },
    make: {
      name: 'Make',
      hint: 'what we build to learn',
      color: 'var(--ok)',
      ic: '<rect x="-10" y="-10" width="12" height="12" rx="2"/><rect x="-2" y="-2" width="12" height="12" rx="2"/>',
    },
  };
  const lensIcon = (k, r = 24, scale = 1) =>
    `<g class="lic" style="--lens:${LENSES[k].color}"><circle r="${r}"/><g class="ic" transform="scale(${scale})">${LENSES[k].ic}</g></g>`;
  // t: position along the 12 weeks (0-1); s: position across the diamond's width (-1 to 1)
  const METHODS = [
    {
      n: 'Artifact audit',
      l: 'Audit',
      lens: 'read',
      t: 0.12,
      s: -0.3,
      w: [1, 2],
      who: '214 paper referrals',
      why: 'There was no workflow document. The referrals were the only record of how the process behaved.',
      lim: 'Paper only shows what was written down. Calls and verbal handoffs left no trace.',
    },
    {
      n: 'Specialist office calls',
      l: 'Office calls',
      lens: 'listen',
      t: 0.12,
      s: 0.3,
      w: [1, 2],
      who: '18 partner offices',
      why: 'Every office had its own rules. The same four questions made them comparable.',
      lim: 'Answers came from whoever picked up and sometimes changed between calls.',
    },
    {
      n: 'Contextual inquiry',
      l: 'Shadowing',
      lens: 'watch',
      t: 0.21,
      s: -0.55,
      w: [1, 3],
      who: '6 shadowing sessions',
      why: 'Staff couldn’t describe a process that was never written down. Watching showed the steps they skipped.',
      lim: 'My presence likely made staff more careful than usual.',
    },
    {
      n: 'Stakeholder interviews',
      l: 'Staff interviews',
      lens: 'listen',
      t: 0.25,
      s: 0.5,
      w: [2, 3],
      who: '4 providers · 2 front desk · 1 director',
      why: 'To learn who believed they owned each step, and where those beliefs conflicted.',
      lim: 'Volunteer providers had little time, so two sessions ran under 20 minutes.',
    },
    {
      n: 'Patient interviews',
      l: 'Patient interviews',
      lens: 'listen',
      t: 0.32,
      s: -0.15,
      w: [3, 4],
      who: '9 patients with open referrals',
      why: 'The audit showed where referrals stalled. Only patients could explain why.',
      lim: 'I only reached patients who still answered the clinic’s calls.',
    },
    {
      n: 'Affinity synthesis',
      l: 'Synthesis',
      lens: 'make',
      t: 0.45,
      s: 0,
      w: [4, 4],
      who: '142 notes',
      why: 'To turn observations from five sources into patterns the team could act on.',
      lim: 'Synthesized solo, then checked with two staff members to reduce bias.',
    },
    {
      n: 'Ideation + scoring',
      l: 'Ideation',
      lens: 'make',
      t: 0.57,
      s: 0.3,
      w: [5, 5],
      who: 'Director + 2 staff',
      why: 'No budget and no developers, so ideas had to be ranked by impact against effort.',
      lim: 'Scores were team estimates, not measurements.',
    },
    {
      n: 'Prototype + usability tests',
      l: 'Usability tests',
      lens: 'watch',
      t: 0.7,
      s: -0.4,
      w: [5, 8],
      who: '4 staff · 3 rounds',
      why: 'The tracker only works if a busy person can read it in seconds. Think-aloud tests showed where they hesitated.',
      lim: 'Small samples find problems; they don’t prove significance.',
    },
    {
      n: 'Rollout + measurement',
      l: 'Rollout',
      lens: 'read',
      t: 0.86,
      s: 0.2,
      w: [8, 12],
      who: 'Every active referral',
      why: 'The outcome that mattered was whether patients were seen sooner.',
      lim: 'No baseline instrumentation, so “before” is reconstructed from dates.',
    },
  ];
  const dd = $('#dd'),
    mcard = $('#mcard'),
    lensBtns = $('#lenses');
  let planSel = 0,
    planLens = null,
    planVert = null,
    planRaf;
  // wide screens run time left to right; phones run it top to bottom
  const planGeo = vert =>
    vert
      ? { W: 360, H: 780, P: (t, s) => [200 + s * 140, 50 + t * 680] }
      : { W: 1000, H: 400, P: (t, s) => [40 + t * 920, 200 + s * 150] };
  function drawPlan() {
    const vert = dd.clientWidth < 600;
    if (vert === planVert) return;
    planVert = vert;
    const { W, H, P } = planGeo(vert),
      pt = (t, s) =>
        P(t, s)
          .map(v => v.toFixed(1))
          .join(' ');
    const outline = [
      [0, 0],
      [0.225, 1],
      [0.45, 0],
      [0.7, 1],
      [1, 0],
      [0.7, -1],
      [0.45, 0],
      [0.225, -1],
    ];
    let h = `<path class="env" pathLength="1" d="M${outline.map(([t, s]) => pt(t, s)).join('L')}Z"/>`;
    [
      ['DISCOVER', 0.11],
      ['DEFINE', 0.34],
      ['DEVELOP', 0.58],
      ['DELIVER', 0.85],
    ].forEach(([n, t]) => {
      const [x, y] = vert ? [8, P(t, 0)[1]] : [P(t, 0)[0], 24];
      h += `<text class="phl" x="${x}" y="${y}" text-anchor="${vert ? 'start' : 'middle'}">${n}</text>`;
    });
    // the diamonds are drawn by phase, not to a linear week scale, so only the phase edges get a week marker
    [
      ['WK 1', 0, 'start'],
      ['WK 4', 0.45, 'middle'],
      ['WK 12', 1, 'end'],
    ].forEach(([n, t, anchor]) => {
      const [x, y] = vert ? [352, P(t, 0)[1] + 4] : [P(t, 0)[0], 388];
      h += `<text class="wkl" x="${x}" y="${y}" text-anchor="${vert ? 'end' : anchor}">${n}</text>`;
    });
    h += '<line class="head" id="ddHead"/>';
    h += METHODS.map((m, i) => {
      const [x, y] = P(m.t, m.s);
      return `<g class="mnode" data-m="${i}" data-lens="${m.lens}" role="button" tabindex="0" aria-label="${m.n}, weeks ${m.w[0]} to ${m.w[1]}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><g class="pop">${lensIcon(m.lens)}${vert ? '' : `<text y="44" text-anchor="middle">${m.l}</text>`}</g></g>`;
    }).join('');
    dd.setAttribute('viewBox', `0 0 ${W} ${H}`);
    dd.innerHTML = h;
    selectMethod(planSel);
    applyLens();
  }
  function selectMethod(i) {
    planSel = i;
    $$('.mnode', dd).forEach(g => g.setAttribute('aria-pressed', +g.dataset.m === i));
    const m = METHODS[i];
    mcard.innerHTML = `<div class="who"><svg viewBox="-26 -26 52 52" aria-hidden="true">${lensIcon(m.lens)}</svg><div><b>${m.n}</b><span class="mono">Wk ${m.w[0]}${m.w[1] > m.w[0] ? '–' + m.w[1] : ''} · ${m.who}</span></div></div><p><span class="mono">Why this method</span>${m.why}</p><p class="blind"><span class="mono">Blind spot</span>${m.lim}</p>`;
  }
  const applyLens = () =>
    $$('.mnode', dd).forEach(g => g.classList.toggle('dim', !!planLens && g.dataset.lens !== planLens));
  dd.addEventListener('click', e => {
    const g = e.target.closest('.mnode');
    if (g) selectMethod(+g.dataset.m);
  });
  dd.addEventListener('keydown', e => {
    const g = e.target.closest('.mnode');
    if (g && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      selectMethod(+g.dataset.m);
    }
  });
  lensBtns.innerHTML = Object.entries(LENSES)
    .map(
      ([k, l]) =>
        `<button type="button" aria-pressed="false" data-lens="${k}"><svg viewBox="-17 -17 34 34" aria-hidden="true">${lensIcon(k, 15, 0.62)}</svg>${l.name} <span>${l.hint}</span></button>`,
    )
    .join('');
  lensBtns.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    planLens = planLens === b.dataset.lens ? null : b.dataset.lens;
    $$('button', lensBtns).forEach(x => x.setAttribute('aria-pressed', x.dataset.lens === planLens));
    applyLens();
    if (planLens) selectMethod(METHODS.findIndex(m => m.lens === planLens));
  });
  // draw the outline, then sweep a playhead through the weeks while each method pops in
  function playPlan() {
    if (reduce) return;
    cancelAnimationFrame(planRaf);
    const head = $('#ddHead'),
      { P } = planGeo(planVert),
      dur = 2600,
      pops = $$('.mnode .pop', dd);
    dd.classList.add('pre', 'instant');
    dd.getBoundingClientRect();
    dd.classList.remove('instant');
    pops.forEach((p, i) => {
      p.style.transitionDelay = Math.round(500 + METHODS[i].t * dur) + 'ms';
    });
    // reveal without waiting on a frame, so the diagram never stays hidden in a throttled tab
    dd.getBoundingClientRect();
    dd.classList.remove('pre');
    const t0 = performance.now() + 500;
    const step = now => {
      const t = clamp((now - t0) / dur, 0, 1),
        [x1, y1] = P(t, -1.15),
        [x2, y2] = P(t, 1.15);
      Object.entries({ x1, y1, x2, y2 }).forEach(([k, v]) => head.setAttribute(k, v));
      head.style.opacity = t > 0 && t < 1 ? 1 : 0;
      if (t < 1) planRaf = requestAnimationFrame(step);
      else
        pops.forEach(p => {
          p.style.transitionDelay = '';
        });
    };
    planRaf = requestAnimationFrame(step);
  }
  drawPlan();
  new ResizeObserver(drawPlan).observe(dd);
  $('#planReplay').addEventListener('click', playPlan);
  if (!reduce && dd.getBoundingClientRect().top > innerHeight) {
    dd.classList.add('pre', 'instant');
    dd.getBoundingClientRect();
    dd.classList.remove('instant');
    onView(dd, playPlan, 0.4);
  }

  /* ---------- artifact audit ---------- */
  const DIMS = {
    age: {
      note: '61% had been waiting more than six months.',
      cats: [
        ['Under 3 months', 24],
        ['3–6 months', 59],
        ['6–12 months', 68],
        ['Over 12 months', 63],
      ],
      colors: [
        'color-mix(in srgb,var(--accent) 25%,var(--bg-2))',
        'color-mix(in srgb,var(--accent) 50%,var(--bg-2))',
        'color-mix(in srgb,var(--accent) 75%,var(--bg-2))',
        'var(--accent)',
      ],
    },
    stall: {
      note: '38% stalled on financial aid paperwork, more than any other step.',
      cats: [
        ['Waiting on aid paperwork', 82],
        ['Never sent', 71],
        ['Sent, no response', 39],
        ['Bounced, missing notes', 22],
      ],
      colors: ['var(--warn)', 'var(--accent)', 'var(--teal)', 'var(--gold)'],
    },
    next: {
      note: 'Not one referral said what should happen next, or who should do it.',
      cats: [
        ['No next action recorded', 214],
        ['Next action recorded', 0],
      ],
      colors: ['var(--faint)', 'var(--accent)'],
    },
  };
  const dots = $('#dots');
  dots.innerHTML = '<i></i>'.repeat(214);
  const dotEls = [...dots.children];
  function showDim(key) {
    const d = DIMS[key];
    let k = 0;
    d.cats.forEach(([, n], c) => {
      for (let j = 0; j < n; j++) dotEls[k++].style.background = d.colors[c];
    });
    $('#auditNote').textContent = d.note;
    $('#legend').innerHTML = d.cats
      .map(
        ([l, n], c) => `<li><i style="background:${d.colors[c]}"></i>${l}<b>${n} · ${Math.round(n / 2.14)}%</b></li>`,
      )
      .join('');
  }
  pressGroup($$('[data-dim]'), b => showDim(b.dataset.dim));
  showDim('age');

  /* ---------- affinity board ---------- */
  const THEMES = [
    'No shared owner',
    'One-size-fits-all packets',
    'No visibility',
    'Patient carries the load',
    'No closure point',
  ];
  const NOTES = [
    [0, 'staff', 'I write the referral and assume the front desk takes it from there.', 'Provider'],
    [0, 'staff', 'I thought the doctors followed up on those.', 'Front desk'],
    [0, 'staff', 'Nobody’s name is on any of them.', 'Clinic director'],
    [0, 'audit', '0 of 214 referrals listed an owner.', 'Audit'],
    [1, 'staff', 'We send the same three pages to everyone.', 'Front desk'],
    [1, 'office', 'Half of what the clinic faxes, we can’t use.', 'Specialist office'],
    [1, 'office', 'Our aid form is different. They never include it.', 'Specialist office'],
    [1, 'audit', '22 referrals bounced for missing clinical notes.', 'Audit'],
    [2, 'staff', 'Once it’s faxed, it’s gone.', 'Front desk'],
    [2, 'staff', 'I’ve asked about the same patient four times.', 'Provider'],
    [2, 'audit', '0 of 214 had a recorded next action.', 'Audit'],
    [2, 'staff', 'We had no way to say how old a referral was.', 'Clinic director'],
    [3, 'patient', 'They gave me a list. I don’t have a printer.', 'Patient'],
    [3, 'patient', 'I took off work twice to get one letter.', 'Patient'],
    [3, 'patient', 'The form asked for things I didn’t understand.', 'Patient'],
    [3, 'audit', '82 referrals stalled on aid paperwork.', 'Audit'],
    [4, 'patient', 'I stopped calling. I figured they forgot about me.', 'Patient'],
    [4, 'staff', 'I don’t know if she was ever seen.', 'Provider'],
    [4, 'staff', 'I don’t think anyone has ever closed one.', 'Front desk'],
    [4, 'office', 'We never hear back after the visit.', 'Specialist office'],
  ];
  const notesEl = $('#notes');
  // DOM order is grouped by theme so screen readers get the clustered reading order
  notesEl.innerHTML = THEMES.map(
    (t, ti) =>
      `<li class="head" data-t="${ti}">${t}</li>` +
      NOTES.filter(n => n[0] === ti)
        .map(n => `<li data-t="${ti}"><div class="note" data-src="${n[1]}">“${n[2]}”<small>${n[3]}</small></div></li>`)
        .join(''),
  ).join('');
  const noteItems = $$('li', notesEl);
  // clustered packs each theme (header + notes) into the shortest column;
  // scattered packs the notes one by one in a shuffled order, slightly askew
  const themeGroups = THEMES.map((_, ti) =>
    noteItems.map((li, i) => (+li.dataset.t === ti ? i : -1)).filter(i => i >= 0),
  );
  const noteIdx = noteItems.map((li, i) => (li.classList.contains('head') ? -1 : i)).filter(i => i >= 0);
  const shuffled = noteIdx
    .map(i => [rand(), i])
    .sort((a, b) => a[0] - b[0])
    .map(([, i]) => [i]);
  const tilt = noteItems.map(() => ({ x: (rand() - 0.5) * 16, r: (rand() - 0.5) * 7 }));
  let clustered = false;
  function pack(groups, cols, cw, hs, gap) {
    const colH = Array(cols).fill(0),
      pos = [];
    groups.forEach(g => {
      const c = colH.indexOf(Math.min(...colH));
      g.forEach(i => {
        pos[i] = { x: c * (cw + gap), y: colH[c] };
        colH[c] += hs[i] + gap;
      });
      colH[c] += gap;
    });
    return { pos, H: Math.max(...colH) };
  }
  function layoutNotes() {
    const W = notesEl.clientWidth,
      cols = W > 960 ? 5 : W > 560 ? 2 : 1,
      gap = 12,
      cw = (W - gap * (cols - 1)) / cols;
    noteItems.forEach(li => {
      li.style.width = cw + 'px';
    });
    const hs = noteItems.map(li => li.offsetHeight);
    const grouped = pack(themeGroups, cols, cw, hs, gap),
      loose = pack(shuffled, cols, cw, hs, gap + 6);
    notesEl.style.height = (clustered ? grouped.H : loose.H) + 'px';
    noteItems.forEach((li, i) => {
      const p = clustered || !loose.pos[i] ? grouped.pos[i] : loose.pos[i],
        t = clustered ? { x: 0, r: 0 } : tilt[i];
      li.style.transform = `translate(${p.x + t.x}px,${p.y}px) rotate(${t.r}deg)`;
    });
  }
  const clusterBtn = $('#clusterBtn');
  const setCluster = on => {
    clustered = on;
    notesEl.classList.toggle('clustered', on);
    clusterBtn.setAttribute('aria-pressed', on);
    clusterBtn.textContent = on ? 'Scatter notes' : 'Cluster by theme';
    layoutNotes();
  };
  clusterBtn.addEventListener('click', () => setCluster(!clustered));
  // relayout only when the width changes; layoutNotes sets the height itself
  let notesW = 0;
  new ResizeObserver(() => {
    if (notesEl.clientWidth !== notesW) {
      notesW = notesEl.clientWidth;
      layoutNotes();
    }
  }).observe(notesEl);
  // note heights change once the web font arrives
  document.fonts.ready.then(layoutNotes);
  if (reduce) setCluster(true);
  else onView(notesEl, () => setTimeout(() => setCluster(true), 900), 0.15);

  /* ---------- specialist office calls ---------- */
  const CHANNELS = {
    fax: ['Fax', 'var(--accent)'],
    phone: ['Phone', 'var(--teal)'],
    email: ['Email', 'var(--gold)'],
    portal: ['Portal', 'var(--ok)'],
  };
  // one letter per office, in call order: f=fax p=phone e=email o=portal
  const OFFICES = [...'fpfeffpfoepfpfeofp'].map(c => ({ f: 'fax', p: 'phone', e: 'email', o: 'portal' })[c]);
  const officesEl = $('#offices'),
    chansEl = $('#chans');
  officesEl.innerHTML = OFFICES.map(
    (c, i) =>
      `<li class="office" data-ch="${c}" aria-label="Office ${i + 1}, prefers ${CHANNELS[c][0].toLowerCase()}">${icon('building')}<span class="ch" style="--ch:${CHANNELS[c][1]}">${icon(c)}</span></li>`,
  ).join('');
  chansEl.innerHTML = Object.entries(CHANNELS)
    .map(
      ([k, [n, col]]) =>
        `<button type="button" aria-pressed="false" data-ch="${k}"><i style="--ch:${col}">${icon(k)}</i>${n} <b>${OFFICES.filter(c => c === k).length}</b></button>`,
    )
    .join('');
  let chanSel = null;
  chansEl.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    chanSel = chanSel === b.dataset.ch ? null : b.dataset.ch;
    $$('button', chansEl).forEach(x => x.setAttribute('aria-pressed', x.dataset.ch === chanSel));
    $$('.office', officesEl).forEach(o => o.classList.toggle('dim', !!chanSel && o.dataset.ch !== chanSel));
  });

  /* ---------- insights ---------- */
  // [theme, evidence, requirement icon, requirement, sticky-note tilt]
  const INSIGHTS = [
    ['No shared owner', '7 of 7 staff interviews', 'owner', 'One named coordinator owns every referral', -1.5],
    ['One-size-fits-all packets', '18 office calls', 'checklist', 'A checklist for each specialist office', 1],
    ['No visibility', '214 audited referrals', 'table', 'A tracker with a next action on every row', -0.8],
    ['Patient carries the load', '9 patient interviews', 'heart', 'Staff do the paperwork with the patient', 1.4],
    ['No closure point', '0 closed referrals', 'flag', '“Closed” means the patient was seen', -1],
  ];
  $('#insights').innerHTML = INSIGHTS.map(
    ([t, e, ic, req, r]) =>
      `<li><div class="theme" style="--r:${r}deg"><b>${t}</b><small class="mono">${e}</small></div><span class="arrow" aria-hidden="true"></span><div class="req"><span class="badge">${icon(ic)}</span>${req}</div></li>`,
  ).join('');

  /* ---------- personas ---------- */
  // flat portraits: background tint, body color and a prop that says what the person does
  const PROPS = {
    headset:
      '<path d="M42 50a18 18 0 0 1 36 0" fill="none" stroke="var(--ink)" stroke-width="3" stroke-linecap="round"/><rect x="37" y="47" width="7" height="12" rx="3" fill="var(--ink)"/><rect x="76" y="47" width="7" height="12" rx="3" fill="var(--ink)"/><path d="M80 59q0 9-10 10" fill="none" stroke="var(--ink)" stroke-width="2.5" stroke-linecap="round"/>',
    stethoscope:
      '<path d="M48 84v12a12 12 0 0 0 24 0V84" fill="none" stroke="var(--surface-solid)" stroke-width="3" stroke-linecap="round"/><circle cx="60" cy="110" r="5" fill="var(--surface-solid)"/>',
    folder:
      '<g transform="rotate(-8 74 100)"><rect x="60" y="88" width="34" height="26" rx="3" fill="var(--surface-solid)" stroke="var(--ink)" stroke-width="2"/><path d="M66 97h20M66 104h14" stroke="var(--ink)" stroke-width="2" stroke-linecap="round"/></g>',
  };
  const portrait = p =>
    `<svg class="portrait" viewBox="0 0 120 120" aria-hidden="true"><defs><clipPath id="pc-${p.prop}"><circle cx="60" cy="60" r="58"/></clipPath></defs><circle cx="60" cy="60" r="58" fill="${p.tint}"/><g clip-path="url(#pc-${p.prop})"><path d="M18 122c0-27 19-42 42-42s42 15 42 42z" fill="${p.body}"/><circle cx="60" cy="50" r="17" fill="var(--surface-solid)" stroke="var(--ink)" stroke-width="2"/>${PROPS[p.prop]}</g></svg>`;
  const PERSONAS = [
    {
      role: 'Primary user',
      name: 'The Coordinator',
      prop: 'headset',
      tint: 'var(--peri)',
      body: 'var(--accent)',
      bio: 'Front-desk staff member. Handles check-in, phones and every referral, often at once.',
      quote: 'I want to come in and know exactly which five things to do first.',
      goal: 'Know what to do next each morning',
      pain: 'No list of open referrals',
      need: 'One queue sorted by urgency',
      impl: 'the tracker’s “next action first” layout.',
    },
    {
      role: 'Stakeholder',
      name: 'The Referring Provider',
      prop: 'stethoscope',
      tint: 'var(--mist)',
      body: 'var(--teal)',
      bio: 'Volunteer physician, one day a week. Writes referrals, rarely learns what happened.',
      quote: 'Three months later they’re back in my chair asking what happened.',
      goal: 'Get patients seen in time',
      pain: 'No word after referring',
      need: 'Status visible at the next visit',
      impl: 'a five-state status anyone can read in two seconds.',
    },
    {
      role: 'Who it’s for',
      name: 'The Patient',
      prop: 'folder',
      tint: 'var(--blush)',
      body: 'var(--gold)',
      bio: 'Uninsured, works hourly shifts, prefers Spanish. No printer at home.',
      quote: 'I stopped calling. I figured they forgot about me.',
      goal: 'See a specialist before it gets worse',
      pain: 'Forms full of unfamiliar terms',
      need: 'Someone to do the paperwork with',
      impl: 'in-person paperwork sessions and one call once it’s booked.',
    },
  ];
  const fact = (ic, label, text) =>
    `<li><span class="badge">${icon(ic)}</span><div><small class="mono">${label}</small>${text}</div></li>`;
  dataTabs(
    'personaTabs',
    'personaPanel',
    PERSONAS,
    p => p.name,
    p => `<div class="persona">${portrait(p)}
  <div class="body"><div><span class="mono">${p.role} · composite</span><h4>${p.name}</h4><p class="muted" style="margin-top:6px">${p.bio}</p></div>
  <blockquote>“${p.quote}”</blockquote>
  <ul class="facts">${fact('target', 'Goal', p.goal)}${fact('knot', 'Frustration', p.pain)}${fact('key', 'Needs', p.need)}</ul>
  <p class="impl"><b>Shaped:</b> ${p.impl}</p></div></div>`,
  );

  /* ---------- journey map ---------- */
  const LANES = ['Clinic', 'Specialist', 'Patient', 'No owner'];
  // [stage, lane, what happens, feeling -2..2, pain or opportunity]
  const JOURNEY = {
    before: [
      [
        'Referral written',
        'Clinic',
        'A provider writes a specialist referral in the chart.',
        1,
        'Hope is high. The patient leaves believing help is coming.',
      ],
      [
        'Handoff',
        'No owner',
        'The order enters the front office with no defined owner.',
        0,
        'Opportunity: name one accountable coordinator.',
      ],
      [
        'Packet sent',
        'Clinic',
        'The same generic packet is faxed to every specialist.',
        0,
        'Opportunity: a checklist for each office’s requirements.',
      ],
      [
        'Bounced or buried',
        'Specialist',
        'The office returns it for missing items, or it sits unread.',
        -1,
        'Opportunity: a named contact at each office and a follow-up date.',
      ],
      [
        'No follow-up',
        'No owner',
        'Nobody tracks status. The referral goes silent.',
        -2,
        'Opportunity: a tracker where every row has a next action.',
      ],
      [
        'Patient waits',
        'Patient',
        'More than 12 months pass. Symptoms worsen.',
        -2,
        'Opportunity: define “closed” as the patient being seen.',
      ],
    ],
    after: [
      [
        'Referral written',
        'Clinic',
        'A provider writes a specialist referral in the chart.',
        1,
        'Logged in the tracker the same day.',
      ],
      [
        'Coordinator owns it',
        'Clinic',
        'The SOP names one coordinator as accountable.',
        1,
        'Every row has an owner and a due date.',
      ],
      [
        'Paperwork, together',
        'Patient',
        'The patient completes aid forms in person, with help.',
        1,
        'The hardest step moves off the patient.',
      ],
      [
        'Tailored packet',
        'Clinic',
        'Each office gets exactly what its checklist requires.',
        1,
        'Sent to a named contact, confirmed by phone.',
      ],
      [
        'Accepted',
        'Specialist',
        'The office accepts and books an appointment.',
        2,
        'Coordinator calls the patient with the date.',
      ],
      ['Patient seen', 'Patient', 'The referral closes when care happens.', 2, 'Median: 14 days from referral.'],
    ],
  };
  let jView = 'before',
    jStage = 0;
  const lanesEl = $('#lanes');
  function drawJourney() {
    const S = JOURNEY[jView],
      lanes = jView === 'after' ? LANES.slice(0, 3) : LANES;
    let h = '<div></div>' + S.map((_, i) => `<div class="stg">STAGE ${i + 1}</div>`).join('');
    lanes.forEach(l => {
      h += `<div class="lab">${l}</div>`;
      S.forEach((s, i) => {
        h += `<div class="cell">${s[1] === l ? `<button type="button" class="node${l === 'No owner' ? ' none' : ''}${i === jStage ? ' cur' : ''}" data-i="${i}" aria-pressed="${i === jStage}">${s[0]}</button>` : ''}</div>`;
      });
    });
    // feeling row: x at column centers, y from -2 (bottom) to 2 (top)
    const pts = S.map((s, i) => [((i + 0.5) / S.length) * 100, ((2 - s[3]) / 4) * 80 + 8]);
    h += `<div class="lab">Patient feels</div><div class="feel"><svg viewBox="0 0 100 96" preserveAspectRatio="none" aria-hidden="true"><line x1="0" x2="100" y1="48" y2="48"/><path d="${pts.map((p, i) => (i ? 'L' : 'M') + p[0] + ' ' + p[1]).join(' ')}"/></svg>${pts.map((p, i) => `<b class="${S[i][3] < 0 ? 'low' : ''}" style="left:${p[0]}%;top:${p[1]}px"></b>`).join('')}</div>`;
    lanesEl.innerHTML = h;
    const s = S[jStage],
      feel = ['Hopeless', 'Frustrated', 'Neutral', 'Reassured', 'Relieved'][s[3] + 2];
    $('#jdetail').innerHTML =
      `<div><span class="mono">Stage ${jStage + 1} · ${s[1]}</span><h4>${s[0]}</h4><p>${s[2]}</p></div><div class="opp"><span class="mono">Patient feels: ${feel}</span><p>${s[4]}</p></div>`;
    $('#jnum').textContent = `STAGE ${jStage + 1} / ${S.length}`;
  }
  lanesEl.addEventListener('click', e => {
    const b = e.target.closest('.node');
    if (b) {
      jStage = +b.dataset.i;
      drawJourney();
      $(`.node[data-i="${jStage}"]`, lanesEl).focus();
    }
  });
  pressGroup($$('[data-v]'), b => {
    jView = b.dataset.v;
    drawJourney();
  });
  drawJourney();

  /* ---------- impact / effort matrix ---------- */
  // [concept, impact 0-10, effort 0-10, verdict, reasoning]
  const CONCEPTS = [
    [
      'Shared referral tracker',
      9,
      2,
      'build',
      'Excel was already installed and familiar. It shipped in days and made every case visible.',
    ],
    [
      'Named coordinator role',
      9,
      3,
      'build',
      'Fixed the ownership gap directly. Cost was a role change, not new headcount.',
    ],
    [
      'Per-office checklists',
      8,
      3,
      'build',
      'The phone survey had already gathered the content. Formatting it took a few afternoons.',
    ],
    [
      'In-person aid sessions',
      8,
      5,
      'build',
      'Highest impact on the patients who stalled most. Effort was staff time, scheduled into slow hours.',
    ],
    ['Written SOP', 7, 3, 'build', 'Low effort, and the only way the process could survive staff turnover.'],
    [
      'SMS status updates',
      5,
      6,
      'later',
      'Useful, but needed a vendor, consent flows and translation. Deferred until the basics worked.',
    ],
    [
      'EHR referral module',
      7,
      9,
      'later',
      'The right long-term home, but required vendor configuration the clinic couldn’t fund yet.',
    ],
    [
      'Specialist partner portal',
      5,
      9,
      'no',
      'Offices wouldn’t adopt another login. A phone call to a named contact worked better.',
    ],
    [
      'Patient-facing app',
      3,
      10,
      'no',
      'Many patients lacked smartphones or data plans, and nobody could maintain it. It would have looked good in a portfolio and helped few people.',
    ],
  ];
  const matrix = $('#matrix'),
    mDetail = $('#mDetail');
  const VERDICT = { build: 'Build now', later: 'Later', no: 'Rejected' };
  matrix.insertAdjacentHTML(
    'beforeend',
    CONCEPTS.map(
      (c, i) =>
        `<button type="button" class="pt ${c[3]}" style="left:${c[2] * 9 + 5}%;bottom:${c[1] * 8 + 4}%" data-c="${i}" aria-pressed="${i === 0}" aria-label="${c[0]}: impact ${c[1]}, effort ${c[2]}, ${VERDICT[c[3]]}"></button>`,
    ).join(''),
  );
  const showConcept = c => {
    mDetail.innerHTML = `<span class="verdict ${c[3]}">${VERDICT[c[3]]}</span><h4>${c[0]}</h4><p class="mono">Impact ${c[1]} / 10 · Effort ${c[2]} / 10</p><p>${c[4]}</p><div class="m-key"><span><i style="background:var(--accent)"></i>Build now</span><span><i style="background:var(--gold)"></i>Later</span><span><i style="background:var(--faint)"></i>Rejected</span></div>`;
  };
  pressGroup($$('.pt', matrix), b => showConcept(CONCEPTS[b.dataset.c]));
  showConcept(CONCEPTS[0]);

  /* ---------- decision log ---------- */
  const DECISIONS = [
    {
      short: 'App or tracker?',
      q: 'Patient-facing app, or an internal tracker?',
      finding: 'Hundreds of referrals lived on paper in a drawer. No one could see what was open or how old it was.',
      insight:
        'The bottleneck wasn’t effort. It was invisibility. Nothing forced an open referral to demand its next action.',
      decision: 'Build one shared tracker that surfaces every open case and its next action daily.',
      outcome: 'The backlog became workable. Median referral time fell from 12+ months to 14 days.',
      tradeoff: 'Less visible “design” than a patient app, but it’s the tool the team could run every day without me.',
    },
    {
      short: 'Who owns the handoff?',
      q: 'Who owns the handoff to the specialist?',
      finding: 'Packets went into a void. Offices had no point of contact at the clinic and often never responded.',
      insight: 'The failure was structural: an ownerless handoff between the clinic and each specialist.',
      decision: 'Name a single coordinator who holds each specialist relationship and its aid contact.',
      outcome:
        'Cases moved in days, and partners gained a reliable coordinator, cited in Mercy’s public staff feature.',
      tradeoff: 'Concentrating knowledge in one role created a single point of failure, which decision 3 addressed.',
    },
    {
      short: 'Outlive me',
      q: 'Clear more cases now, or make the process outlive me?',
      finding: 'A process that worked only because one person pushed it would collapse when that person left.',
      insight: 'Durability is a design requirement. A win that can’t survive a handoff doesn’t count.',
      decision: 'Encode the work into an SOP, per-office checklists and a daily cadence anyone could run.',
      outcome: 'The system stayed in use after I left.',
      tradeoff: 'I spent time documenting instead of clearing a few more cases in the short term.',
    },
  ];
  const STEPS = [
    ['finding', 'Finding'],
    ['insight', 'Insight'],
    ['decision', 'Decision'],
    ['outcome', 'Outcome'],
    ['tradeoff', 'Tradeoff accepted'],
  ];
  let decCur = 0,
    decShown = reduce ? 5 : 1;
  const decPanel = $('#decPanel');
  const renderDecision = (
    d,
    i,
  ) => `<div class="dec"><div><span class="mono">Decision ${i + 1} of ${DECISIONS.length}</span><h4>${d.q}</h4>
  <div class="dec-ctrl"><button class="sbtn dark" type="button" data-a="next" ${decShown >= 5 ? 'disabled' : ''}>Show next step →</button><button class="sbtn" type="button" data-a="all">Show all</button></div></div>
  <div class="steps">${STEPS.map(([k, l], j) => `<div class="stepx${j < decShown ? ' on' : ''}${k === 'tradeoff' ? ' trade' : ''}"><small>${l}</small><p>${d[k]}</p></div>`).join('')}</div></div>`;
  dataTabs(
    'decTabs',
    'decPanel',
    DECISIONS,
    (d, i) => `0${i + 1} · ${d.short}`,
    (d, i) => {
      if (i !== decCur) {
        decCur = i;
        decShown = reduce ? 5 : 1;
      }
      return renderDecision(d, i);
    },
  );
  decPanel.addEventListener('click', e => {
    const b = e.target.closest('[data-a]');
    if (!b) return;
    decShown = b.dataset.a === 'all' ? 5 : Math.min(5, decShown + 1);
    decPanel.innerHTML = renderDecision(DECISIONS[decCur], decCur);
    const nb = $('[data-a="next"]', decPanel);
    (nb.disabled ? $('[data-a="all"]', decPanel) : nb).focus();
  });

  /* ---------- prototype iterations ---------- */
  const ITERS = [
    {
      tab: 'v1 · Paper sketch',
      sketch: true,
      cols: ['patient', 'DOB', 'specialty', 'fin. aid?', 'sent?', 'NEXT ACTION', 'status'],
      hot: 5,
      rows: [],
      what: 'Sketched in a team meeting and reviewed with the clinic director.',
      learn: [
        'The director asked, <b>“How would anyone know what to do with this row?”</b> That question added the Next Action column.',
        'One row per referral, never per patient, since one patient can have several.',
      ],
      tasks: null,
    },
    {
      tab: 'v2 · First spreadsheet',
      cols: ['Patient', 'DOB', 'Specialty', 'Referral date', 'Financial aid', 'Sent', 'Appt', 'Notes', 'Status'],
      hot: -1,
      rows: [
        [
          'D. Williams',
          '09/15/81',
          'Orthopedics',
          '12/01/24',
          'pending',
          '–',
          '–',
          'called pt, needs DOL letter, try again thurs?',
          'waiting',
        ],
        ['R. Thompson', '02/28/55', 'Optometry', '11/30/24', 'Approved', '12/02/24', '–', 'f/u w/ office', 'sent?'],
      ],
      what: 'Built in Excel and tested with 4 staff members on 3 tasks.',
      learn: [
        'Next steps were <b>buried in free-text Notes</b>, so nobody could sort by them.',
        'Staff typed statuses freely: <b>14 different spellings</b> of “waiting” in one week.',
        'DOB duplicated the EHR and added unnecessary patient data to a shared file.',
      ],
      tasks: [
        ['Find every overdue follow-up', '2 / 4', '94s'],
        ['Log a new referral', '3 / 4', '70s'],
        ['Say what a patient needs next', '1 / 4', '60s'],
      ],
    },
    {
      tab: 'v3 · Shipped',
      cols: ['Next action', 'Due', 'Patient', 'Specialty', 'Financial aid', 'Status'],
      hot: 0,
      rows: [
        [
          'Book in-office aid session',
          '12/09',
          'M. Davis',
          'Dermatology',
          'Not started',
          '<span class="st open">Open</span>',
          1,
        ],
        [
          'Call DOL with patient',
          '12/10',
          'D. Williams',
          'Orthopedics',
          'Pending DOL letter',
          '<span class="st awaiting">Awaiting docs</span>',
        ],
      ],
      what: 'Retested with the same 4 staff members and the same 3 tasks.',
      learn: [
        '<b>Next action and Due moved to the front</b>, and rows sort by due date.',
        'Status became a <b>five-option dropdown</b>.',
        '<b>Overdue rows highlight automatically</b> with conditional formatting.',
        'DOB removed. The tracker holds the minimum patient data needed.',
      ],
      tasks: [
        ['Find every overdue follow-up', '4 / 4', '18s'],
        ['Log a new referral', '4 / 4', '45s'],
        ['Say what a patient needs next', '4 / 4', '9s'],
      ],
    },
  ];
  const mockTable = v =>
    `<div class="mock${v.sketch ? ' sketch' : ''}" tabindex="0" role="region" aria-label="Tracker mock-up"><table><thead><tr>${v.cols.map((c, i) => `<th class="${i === v.hot ? 'hot' : ''}">${c}</th>`).join('')}</tr></thead><tbody>${
      v.rows.length
        ? v.rows
            .map(
              r =>
                `<tr class="${r[v.cols.length] ? 'late' : ''}">${r
                  .slice(0, v.cols.length)
                  .map(c => `<td>${c}</td>`)
                  .join('')}</tr>`,
            )
            .join('')
        : `<tr><td colspan="${v.cols.length}">One row = one referral. Never let a row go quiet.</td></tr>`
    }</tbody></table></div>`;
  const taskTable = v =>
    v.tasks
      ? `<table class="task"><thead><tr><th>Task</th><th>Success</th><th>Avg time</th></tr></thead><tbody>${v.tasks.map(t => `<tr><td>${t[0]}</td><td class="num${v === ITERS[2] ? ' up' : ''}">${t[1]}</td><td class="num">${t[2]}</td></tr>`).join('')}</tbody></table>`
      : '<p class="cap">Reviewed, not tested. Paper is for finding the right columns, not for timing tasks.</p>';
  dataTabs(
    'iterTabs',
    'iterPanel',
    ITERS,
    v => v.tab,
    v =>
      `<div class="iter"><div style="display:flex;flex-direction:column;gap:16px;min-width:0">${mockTable(v)}<span class="mono">${v.what}</span>${taskTable(v)}</div><div style="min-width:0"><span class="mono">What we learned</span><ul style="margin-top:12px">${v.learn.map(l => `<li>${l}</li>`).join('')}</ul></div></div>`,
  );

  /* ---------- solution tabs (static panels) ---------- */
  tabs($('#solTabs'), i =>
    $$('.sol [role="tabpanel"]').forEach((p, j) => {
      p.hidden = j !== i;
    }),
  );
  // daily loop: four stops around a ring centered at 220,135, labels pushed outward
  const LOOP = [
    ['table', 'Open the tracker', 220, 50, 220, 16, 'middle'],
    ['checklist', 'Work top-down', 305, 135, 340, 139, 'start'],
    ['phone', 'Call offices', 220, 220, 220, 268, 'middle'],
    ['pen', 'Update rows', 135, 135, 100, 139, 'end'],
  ];
  $('#cycle').innerHTML =
    '<circle class="ring" cx="220" cy="135" r="85"/><circle class="orbit" cx="220" cy="50" r="6"/>' +
    `<g transform="translate(208 112)">${icon('sun').replace('<svg', '<svg width="24" height="24"')}</g><text class="hub" x="220" y="160" text-anchor="middle">EVERY MORNING</text>` +
    LOOP.map(
      ([ic, label, x, y, lx, ly, anchor]) =>
        `<circle class="stop" cx="${x}" cy="${y}" r="26"/><g transform="translate(${x - 12} ${y - 12})">${icon(ic).replace('<svg', '<svg width="24" height="24"')}</g><text x="${lx}" y="${ly}" text-anchor="${anchor}">${label}</text>`,
    ).join('');
  const boxes = $$('.check input'),
    ckOut = $('#ckOut');
  const updateCheck = () => {
    const n = boxes.filter(b => b.checked).length;
    ckOut.textContent = n === 5 ? '✓ Packet ready to send' : `${n} of 5 ready`;
    ckOut.classList.toggle('ok', n === 5);
  };
  boxes.forEach(b => b.addEventListener('change', updateCheck));
  updateCheck();

  /* ---------- working tracker ---------- */
  const TODAY = new Date(2024, 11, 10);
  // [next action, due, patient, specialty, aid, sent, appt, status]
  const ROWS = [
    ['Book in-office aid session', '12/09/24', 'M. Davis', 'Dermatology', 'Not started', '–', '–', 'open'],
    ['Call DOL with patient', '12/10/24', 'D. Williams', 'Orthopedics', 'Pending DOL letter', '–', '–', 'awaiting'],
    ['Follow up with partner office', '12/11/24', 'R. Thompson', 'Optometry', 'Approved', '12/02/24', '–', 'sent'],
    ['Confirm fax received', '12/12/24', 'K. Nguyen', 'GI · Hepatology', 'Approved', '12/04/24', '–', 'sent'],
    ['Help gather pay stubs', '12/12/24', 'S. Patel', 'Mental health', 'Pending proof of income', '–', '–', 'awaiting'],
    [
      'Reminder call to patient',
      '12/13/24',
      'A. Martinez',
      'Cardiology',
      'Approved',
      '11/18/24',
      '12/16/24',
      'scheduled',
    ],
    ['Reminder call to patient', '12/16/24', 'J. Wilson', 'Neurology', 'Approved', '11/12/24', '12/18/24', 'scheduled'],
    ['Patient seen ✓', '–', 'T. Brown', 'GI · Hepatology', 'Approved', '10/28/24', '11/15/24', 'closed'],
    ['Patient seen ✓', '–', 'L. Garcia', 'Mental health', 'Approved', '10/20/24', '11/04/24', 'closed'],
  ];
  const STATUS = { open: 'Open', awaiting: 'Awaiting docs', sent: 'Sent', scheduled: 'Scheduled', closed: 'Closed' };
  const parse = s => {
    const [m, d, y] = s.split('/');
    return new Date(2000 + +y, m - 1, +d);
  };
  const dueCell = s => {
    if (s === '–') return '<span class="due">–</span>';
    const d = parse(s),
      late = d < TODAY,
      today = +d === +TODAY;
    return `<span class="due${late || today ? ' late' : ''}">${s.slice(0, 5)}${late ? ' · overdue' : today ? ' · today' : ''}</span>`;
  };
  $('#trackBody').innerHTML = ROWS.map(
    r =>
      `<tr data-s="${r[7]}"><td>${r[0]}</td><td>${dueCell(r[1])}</td><td>${r[2]}</td><td>${r[3]}</td><td>${r[4]}</td><td class="num">${r[5]}</td><td class="num">${r[6]}</td><td><span class="st ${r[7]}">${STATUS[r[7]]}</span></td></tr>`,
  ).join('');
  const filtersEl = $('#filters'),
    trackRows = $$('#trackBody tr');
  filtersEl.innerHTML = [['all', 'All'], ...Object.entries(STATUS)]
    .map(([k, l], i) => `<button class="sbtn" type="button" data-f="${k}" aria-pressed="${i === 0}">${l}</button>`)
    .join('');
  const applyFilter = f => {
    let n = 0;
    trackRows.forEach(r => {
      const show = f === 'all' || r.dataset.s === f;
      r.hidden = !show;
      n += show;
    });
    $('#trackCount').textContent = `${n} referral${n === 1 ? '' : 's'} · today is 12/10/24`;
  };
  pressGroup($$('[data-f]', filtersEl), b => applyFilter(b.dataset.f));
  applyFilter('all');

  /* ---------- outcome charts ---------- */
  const BACKLOG = [214, 205, 188, 166, 142, 118, 96, 77, 60, 46, 35, 27, 22];
  const X = i => 34 + i * (316 / 12),
    Y = v => 150 - v * 0.65;
  const d = BACKLOG.map((v, i) => (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(v).toFixed(1)).join(' ');
  const burn = $('#burn'),
    end = $('#burnEnd'),
    lab = $('#burnLab'),
    last = BACKLOG.length - 1;
  burn.setAttribute('d', d);
  $('#burnArea').setAttribute('d', `${d} L350 150 L34 150 Z`);
  end.setAttribute('cx', X(last));
  end.setAttribute('cy', Y(BACKLOG[last]));
  lab.setAttribute('x', X(last) - 8);
  lab.setAttribute('y', Y(BACKLOG[last]) - 10);
  lab.textContent = BACKLOG[last] + ' open';
  if (!reduce) {
    const charts = $('#charts'),
      ring = $('#ring'),
      fills = $$('.fill[data-w]'),
      len = burn.getTotalLength();
    // only replay the draw-in when the charts start below the fold, so the resting state is never blank
    if (charts.getBoundingClientRect().top > innerHeight) {
      burn.style.strokeDasharray = len;
      burn.style.strokeDashoffset = len;
      ring.style.strokeDashoffset = 376.99;
      fills.forEach(f => {
        f.style.width = '0%';
      });
      onView(charts, () => {
        burn.style.transition = 'stroke-dashoffset 1.6s cubic-bezier(.2,.8,.2,1)';
        burn.style.strokeDashoffset = 0;
        ring.style.strokeDashoffset = 37.7;
        fills.forEach(f => {
          f.style.width = f.dataset.w + '%';
        });
      });
    }
  }

  /* ---------- draw-in for illustrated sections ---------- */
  // children of a [data-stagger] list get an index so they arrive one after another
  $$('[data-stagger]').forEach(list => [...list.children].forEach((el, i) => el.style.setProperty('--i', i)));
  // like the charts, only sections that start below the fold wait to be drawn in
  if (!reduce)
    $$('[data-draw]').forEach(sec => {
      if (sec.getBoundingClientRect().top <= innerHeight) return;
      sec.classList.add('undrawn');
      onView(sec, () => sec.classList.remove('undrawn'), 0.2);
    });
})();
