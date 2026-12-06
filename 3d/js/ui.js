// DOM behaviour that needs no WebGL: typewriter, scroll spy, smooth anchor jumps, the active card,
// and the reaction-coordinate line in the top bar.

const PHRASES = [...document.querySelectorAll('.role__list li')].map((li) => li.textContent);

// Typewriter: 60 ms per character, 34 ms deleting, 1.8 s hold, 0.35 s gap. Starts with the whole first phrase.
export function startTypewriter(reduced) {
  const el = document.querySelector('.role__typed');
  if (!el || reduced || PHRASES.length < 2) return;
  let p = 0, n = PHRASES[0].length, dir = -1;
  const tick = () => {
    let wait;
    if (dir < 0) { n--; wait = 34; if (n === 0) { dir = 1; p = (p + 1) % PHRASES.length; wait = 350; } }
    else { n++; wait = 60; if (n === PHRASES[p].length) { dir = -1; wait = 1800; } }
    el.textContent = PHRASES[p].slice(0, n);
    setTimeout(tick, wait);
  };
  setTimeout(tick, 4200);                                // first hold is longer: a still taken at load shows the whole phrase
}

// Scroll spy: the section under the activation line gets is-active + aria-current; Resume at the page bottom.
export function initNav(reduced) {
  const links = [...document.querySelectorAll('.topbar nav a')];
  const secs = links.map((a) => document.getElementById(a.getAttribute('href').slice(1)));
  const spy = () => {
    const line = innerHeight * 0.35;
    let cur = -1;
    secs.forEach((s, i) => { if (s.getBoundingClientRect().top <= line) cur = i; });
    if (scrollY >= document.documentElement.scrollHeight - innerHeight - 2) cur = links.length - 1;
    links.forEach((a, i) => {
      a.classList.toggle('is-active', i === cur);
      if (i === cur) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current');
    });
  };
  addEventListener('scroll', spy, { passive: true });
  addEventListener('resize', spy);
  spy();
  // In-page jumps: smooth, so a jump is a fast flight down the valley. No CSS scroll-behavior (the shot tool scrolls instantly).
  document.querySelectorAll('.topbar a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
    const t = document.getElementById(a.getAttribute('href').slice(1));
    if (!t) return;
    e.preventDefault();
    const top = a.getAttribute('href') === '#top' ? 0 : t.getBoundingClientRect().top + scrollY - parseFloat(getComputedStyle(t).scrollMarginTop || 0);
    scrollTo({ top, behavior: reduced ? 'auto' : 'smooth' });
    history.replaceState(null, '', a.getAttribute('href'));
    // keyboard: the next Tab continues inside the section (preventScroll: the flight above is the scroll)
    const f = a.getAttribute('href') === '#top' ? document.getElementById('main') : t;
    if (!f.hasAttribute('tabindex')) f.setAttribute('tabindex', '-1');
    f.focus({ preventScroll: true });
  }));
}

// The card nearest the 35% line is "active": amber rule in the rail, amber pin in the scene.
export function initActiveCards(onChange) {
  const cards = [...document.querySelectorAll('.card, .skillgroup')];
  let cur = null;
  const upd = () => {
    const line = innerHeight * 0.35;
    let best = null, bd = 1e9;
    for (const c of cards) {
      const r = c.getBoundingClientRect();
      if (r.bottom < 60 || r.top > innerHeight) continue;
      const d = r.top <= line && r.bottom >= line ? 0 : Math.min(Math.abs(r.top - line), Math.abs(r.bottom - line));
      if (d < bd) { bd = d; best = c; }
    }
    if (best !== cur) {
      if (cur) cur.classList.remove('is-active');
      if (best) best.classList.add('is-active');
      cur = best; onChange && onChange(best);
    }
  };
  addEventListener('scroll', upd, { passive: true });
  addEventListener('resize', upd);
  upd();
  return { cards, current: () => cur, refresh: upd };
}

// Reaction-coordinate line: energy along the trajectory at 240 scroll fractions (x = scroll fraction).
export function initRC(energyAtFraction, sectionFractions) {
  const svg = document.querySelector('svg.rc');
  if (!svg) return { update() {}, rebuild() {} };
  const NS = 'http://www.w3.org/2000/svg';
  const mk = (tag, cls) => { const e = document.createElementNS(NS, tag); if (cls) e.setAttribute('class', cls); svg.appendChild(e); return e; };
  svg.setAttribute('viewBox', '0 0 1000 100');
  const clip = mk('clipPath'); clip.id = 'rc-clip';
  const rect = document.createElementNS(NS, 'rect'); rect.setAttribute('height', '140'); rect.setAttribute('y', '-20'); clip.appendChild(rect);
  const area = mk('polygon', 'rc-area'), rest = mk('polyline', 'rc-rest'), done = mk('polyline', 'rc-done');
  area.setAttribute('clip-path', 'url(#rc-clip)');
  done.setAttribute('clip-path', 'url(#rc-clip)');
  const ticks = sectionFractions().map(() => mk('line', 'rc-tick'));
  const dot = document.createElement('span'); dot.className = 'rc-dot'; dot.setAttribute('aria-hidden', 'true');
  svg.parentNode.appendChild(dot);
  let ys = new Float32Array(241), lo = 0, hi = 1;
  const yOf = (f) => { const i = Math.min(239, Math.floor(f * 240)), t = f * 240 - i; return ys[i] + (ys[i + 1] - ys[i]) * t; };
  function rebuild() {
    lo = 1e9; hi = -1e9;
    for (let i = 0; i <= 240; i++) { ys[i] = energyAtFraction(i / 240); lo = Math.min(lo, ys[i]); hi = Math.max(hi, ys[i]); }
    let pts = '';
    for (let i = 0; i <= 240; i++) { ys[i] = 8 + 84 * (1 - (ys[i] - lo) / (hi - lo)); pts += `${(i / 240 * 1000).toFixed(1)},${ys[i].toFixed(1)} `; }
    rest.setAttribute('points', pts); done.setAttribute('points', pts); area.setAttribute('points', pts + '1000,100 0,100');
    sectionFractions().forEach((f, i) => {
      const y = yOf(Math.min(1, f));
      ticks[i].setAttribute('x1', f * 1000); ticks[i].setAttribute('x2', f * 1000); ticks[i].setAttribute('y1', y - 22); ticks[i].setAttribute('y2', y + 22);
    });
  }
  function update(f) {
    rect.setAttribute('width', (f * 1000).toFixed(1));
    const r = svg.getBoundingClientRect(), bar = svg.parentNode.getBoundingClientRect();
    dot.style.transform = `translate(${(r.left - bar.left + f * r.width).toFixed(1)}px, ${(-(bar.bottom - r.top) + (yOf(f) / 100) * r.height + 3.5).toFixed(1)}px)`;
  }
  return { update, rebuild };
}
