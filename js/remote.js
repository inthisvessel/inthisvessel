/* Rethink the Remote: phone prototype, contrast lab, findings, flip cards and decision log. */
(() => {
  const $ = s => document.querySelector(s),
    $$ = s => [...document.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const pick = (sel, fn) =>
    $$(sel).forEach(b =>
      b.addEventListener('click', () => {
        $$(sel).forEach(x => x.setAttribute('aria-pressed', x === b));
        fn(b);
      }),
    );

  /* prototype */
  const SL = [
    ['', 'Blank'],
    ['PEOPLE COME TOGETHER', 'Verse 1'],
    ['STRANGE AS NEIGHBORS OUR BLOOD IS ONE', 'Verse 2'],
    ['WE WILL FIGHT FOR ONE ANOTHER', 'Chorus'],
    ['WE LIFT UP OUR PRAISE', 'Chorus'],
    ['GOOD GRACE', 'Outro'],
  ];
  let cur = 1;
  const scr = $('#scr');
  function draw() {
    const s = SL[cur],
      n = SL[cur + 1];
    $('#liveTxt').textContent = s[0] || '(blank)';
    $('#liveTxt2').textContent = s[0] || '(blank)';
    $('#nextTxt2').textContent = n ? n[0] || '(blank)' : 'End';
    $('#nextLbl').textContent = n ? n[1] : 'End of presentation';
    $('#posTxt').textContent = `Slide ${cur + 1} of ${SL.length}`;
    $('#secTxt').textContent = s[1];
    $('#list').innerHTML = SL.map(
      (x, i) =>
        `<button type="button" class="${i === cur ? 'on' : ''}" data-i="${i}"><span>${x[0] || '(blank)'}</span><span>${i + 1} · ${x[1]}</span></button>`,
    ).join('');
  }
  $('#prev').addEventListener('click', () => {
    cur = Math.max(0, cur - 1);
    draw();
  });
  $('#next').addEventListener('click', () => {
    cur = Math.min(SL.length - 1, cur + 1);
    draw();
  });
  $('#list').addEventListener('click', e => {
    const b = e.target.closest('[data-i]');
    if (b) {
      cur = +b.dataset.i;
      draw();
    }
  });
  const sheet = $('#sheet');
  $('#stage').addEventListener('click', () => sheet.classList.add('open'));
  $('#sheetClose').addEventListener('click', () => sheet.classList.remove('open'));
  sheet.addEventListener('click', e => {
    const b = e.target.closest('[data-msg]');
    if (!b) return;
    $('#bannerTxt').textContent = b.dataset.msg;
    $('#banner').hidden = false;
    sheet.classList.remove('open');
  });
  $('#banner').addEventListener('click', () => ($('#banner').hidden = true));
  pick('[data-skin]', b => {
    scr.classList.toggle('before', b.dataset.skin === 'before');
    scr.classList.toggle('after', b.dataset.skin === 'after');
    const before = b.dataset.skin === 'before';
    $('#ratio').textContent = before ? '2.7 : 1' : '7.8 : 1';
    const v = $('#verdict');
    v.className = 'verdict ' + (before ? 'fail' : 'pass');
    v.textContent = before ? 'Fails WCAG 1.4.3' : 'Passes AAA';
  });
  pick('[data-lay]', b => {
    $('#focusView').hidden = b.dataset.lay !== 'focus';
    $('#opView').hidden = b.dataset.lay === 'focus';
  });
  pick('[data-ts]', b => scr.style.setProperty('--ts', b.dataset.ts));
  $('#vo').addEventListener('change', e => scr.classList.toggle('vo-on', e.target.checked));
  draw();

  /* contrast lab: real WCAG relative luminance */
  const lum = h => {
    const c = [1, 3, 5]
      .map(i => parseInt(h.slice(i, i + 2), 16) / 255)
      .map(v => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  let fg = '#ffffff',
    bg = '#f57c2a';
  function lab() {
    const a = lum(fg),
      b = lum(bg),
      r = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    $('#sw').style.background = '#121417';
    const sb = $('#swb');
    sb.style.background = bg;
    sb.style.color = fg;
    $('#labRatio').textContent = r.toFixed(1) + ' : 1';
    $('#labChecks').innerHTML = [
      ['AA large', 3],
      ['AA', 4.5],
      ['AAA', 7],
    ]
      .map(([l, t]) => `<span class="${r >= t ? 'ok' : 'no'}">${r >= t ? '✓' : '✕'} ${l}</span>`)
      .join('');
  }
  pick('[data-fg]', b => {
    fg = b.dataset.fg;
    lab();
  });
  pick('[data-bg]', b => {
    bg = b.dataset.bg;
    lab();
  });
  lab();

  /* annotated findings */
  pick('#hots [data-h]', b => $$('#scr2 .pin').forEach(p => p.classList.toggle('on', p.dataset.pin === b.dataset.h)));
  $('#scr2 .pin[data-pin="1"]').classList.add('on');

  // count up numbers that carry data-count
  const cio = new IntersectionObserver(
    es =>
      es.forEach(e => {
        if (!e.isIntersecting || reduce) return;
        cio.unobserve(e.target);
        const el = e.target,
          to = +el.dataset.count,
          suf = el.dataset.suffix || '',
          t0 = performance.now();
        const step = t => {
          const p = clamp((t - t0) / 1100, 0, 1);
          el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))) + suf;
          if (p < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      }),
    { threshold: 0.6 },
  );
  $$('[data-count]').forEach(el => cio.observe(el));

  // flip cards
  $$('.flip').forEach(b =>
    b.addEventListener('click', () => b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true')),
  );

  // decision log: tabs plus a step-through of finding, insight, decision, outcome, tradeoff
  $$('.decision').forEach(root => {
    const data = JSON.parse(root.querySelector('script[type="application/json"]').textContent);
    const tabs = root.querySelector('.dec-tabs'),
      body = root.querySelector('.dec-body');
    const labels = [
      ['finding', 'Finding'],
      ['insight', 'Insight'],
      ['decision', 'Decision'],
      ['outcome', 'Outcome'],
      ['tradeoff', 'Tradeoff accepted'],
    ];
    let tab = 0,
      shown = 1;
    tabs.innerHTML = data
      .map(
        (d, i) =>
          `<button type="button" role="tab" aria-selected="${i === 0}" data-i="${i}">0${i + 1} · ${d.short}</button>`,
      )
      .join('');
    function render() {
      const d = data[tab];
      body.innerHTML = `<div><div class="mono muted">Decision ${tab + 1} of ${data.length}</div><h3 style="margin-top:10px">${d.q}</h3>
      <div class="dec-ctrl"><button class="sbtn dark" type="button" data-a="next" ${shown >= 5 ? 'disabled' : ''}>Show next step →</button><button class="sbtn" type="button" data-a="all">Show all</button></div></div>
      <div class="steps">${labels.map(([k, l], i) => `<div class="stepx${i < shown ? ' on' : ''}${k === 'tradeoff' ? ' trade' : ''}"><small>${l}</small><p>${d[k]}</p></div>`).join('')}</div>`;
    }
    tabs.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      tab = +b.dataset.i;
      shown = 1;
      tabs.querySelectorAll('button').forEach(x => x.setAttribute('aria-selected', x === b));
      render();
    });
    body.addEventListener('click', e => {
      const b = e.target.closest('[data-a]');
      if (!b) return;
      shown = b.dataset.a === 'all' ? 5 : Math.min(5, shown + 1);
      render();
      /* render() replaces the buttons, so hand keyboard focus to the new one */
      body.querySelector(`[data-a="${shown < 5 ? b.dataset.a : 'all'}"]`).focus({ preventScroll: true });
    });
    if (reduce) shown = 5;
    render();
  });
})();
