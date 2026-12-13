'use strict';

/* ============================================================
   ЛЕНТА ЭВОЛЮЦИИ — режим таймлайна
   Порт ступенчатой ленты из evolution_mega.html.
   Данные: STEPS и eraConf — в timeline-data.js.
   Работает автономно, стиль — фиксированный «космический».
   ============================================================ */

const TL = (() => {
  let inited = false;
  const SW = 88, SH = 78, DX = 56, DY = 32, RL = 22, CANW = 1500;

  function calcCanvas() {
    const total = STEPS.length;
    const runs = Math.ceil(total / RL);
    const H = 100 + runs * (RL * DY + 140) + 200;
    return { w: CANW, h: H };
  }

  function pos(i) {
    const run = Math.floor(i / RL), p = i % RL;
    const maxX = 50 + (RL - 1) * DX;
    const baseY = calcCanvas().h - 120 - SH;
    const rowH = RL * DY + 140;
    const cy = baseY - run * rowH;
    const right = (run % 2 === 0);
    const bx = right ? 50 : maxX;
    const x = right ? bx + p * DX : bx - p * DX;
    const y = cy - p * DY;
    return { x, y };
  }

  function init() {
    if (inited || typeof STEPS === 'undefined') return;
    inited = true;

    const dims = calcCanvas();
    const sc = document.getElementById('sc');
    sc.style.width = dims.w + 'px';
    sc.style.height = dims.h + 'px';
    const svg = document.getElementById('svgbg');
    svg.setAttribute('viewBox', `0 0 ${dims.w} ${dims.h}`);

    const positions = STEPS.map((_, i) => pos(i));

    // водяные знаки эр
    const eraFirst = {};
    STEPS.forEach((s, i) => { if (eraFirst[s.era] === undefined) eraFirst[s.era] = i; });
    Object.entries(eraFirst).forEach(([era, idx]) => {
      const ec = eraConf[era];
      if (!ec) return;
      const p = positions[idx];
      const d = document.createElement('div');
      d.className = 'ewm';
      d.style.left = (p.x - 10) + 'px';
      d.style.top = (p.y - 40) + 'px';
      d.style.color = ec.ac;
      d.textContent = ec.label;
      sc.appendChild(d);
    });

    // ступени
    positions.forEach((p, i) => {
      const s = STEPS[i];
      const ec = eraConf[s.era] || eraConf['homo_sapiens'];
      const el = document.createElement('div');
      el.className = 'step';
      el.style.left = p.x + 'px';
      el.style.top = p.y + 'px';
      el.style.animationDelay = Math.min(i * 0.015, 3) + 's';
      el.innerHTML = `
        <div class="sp" style="background:${ec.ph};border:1px solid ${ec.ac}44">
          <span class="sn">${i + 1}</span>
          <span class="se">${s.e}</span>
        </div>
        <div class="sr" style="background:${ec.rh};border:1px solid ${ec.ac}22">
          <div class="sname" style="color:${ec.tc}">${s.n}</div>
          <div class="stime">${s.t}</div>
        </div>
        <div class="tt">
          <div class="tt-name" style="color:${ec.tc}">${s.n}</div>
          ${s.r ? `<div class="tt-ru">${s.r}</div>` : ''}
          <div class="tt-desc">${s.d}</div>
          <div class="tt-time">${s.t}</div>
        </div>`;
      sc.appendChild(el);
    });

    // соединительный путь
    const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
    defs.innerHTML = `<linearGradient id="pg" x1="0%" y1="100%" x2="0%" y2="0%">
      <stop offset="0%" stop-color="#7766ee" stop-opacity=".7"/>
      <stop offset="20%" stop-color="#22cc77" stop-opacity=".6"/>
      <stop offset="50%" stop-color="#ffaa33" stop-opacity=".6"/>
      <stop offset="80%" stop-color="#ff6699" stop-opacity=".6"/>
      <stop offset="100%" stop-color="#ffd700" stop-opacity=".9"/>
    </linearGradient>`;
    svg.appendChild(defs);

    let d = '';
    positions.forEach((p, i) => {
      const cx = p.x + SW / 2, cy = p.y + SH / 2;
      if (i === 0) { d += `M${cx} ${cy} `; }
      else {
        const pp = positions[i - 1];
        const px2 = pp.x + SW / 2, py2 = pp.y + SH / 2;
        const dist = Math.sqrt((cx - px2) ** 2 + (cy - py2) ** 2);
        if (dist > 180) {
          const sx = cx > px2 ? 1 : -1;
          d += `C${px2 + sx * 60} ${py2 - 60},${cx - sx * 60} ${cy + 60},${cx} ${cy} `;
        } else { d += `L${cx} ${cy} `; }
      }
    });
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', d);
    path.setAttribute('fill', 'none');
    path.setAttribute('stroke', 'url(#pg)');
    path.setAttribute('stroke-width', '1.5');
    path.setAttribute('stroke-dasharray', '4 8');
    path.setAttribute('opacity', '0.65');
    svg.appendChild(path);

    // светящиеся точки под ступенями
    positions.forEach((p, i) => {
      const s = STEPS[i];
      const ec = eraConf[s.era] || eraConf['homo_sapiens'];
      const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      c.setAttribute('cx', p.x + SW / 2);
      c.setAttribute('cy', p.y + SH);
      c.setAttribute('r', '2.5');
      c.setAttribute('fill', ec.ac);
      c.setAttribute('opacity', '0.4');
      svg.appendChild(c);
    });

    // легенда эр
    const leg = document.getElementById('tl-leg');
    let html = '';
    Object.values(eraConf).forEach(v => {
      html += `<div class="li"><div class="ld" style="background:${v.ac}"></div><span>${v.label}</span></div>`;
    });
    leg.innerHTML = html;
  }

  // подсветка ступеней по поисковому запросу; возвращает число совпадений
  function search(q) {
    if (!inited) return 0;
    const cards = document.querySelectorAll('#sc .step');
    let n = 0;
    STEPS.forEach((s, i) => {
      const el = cards[i];
      if (!el) return;
      const hit = !!q && (s.n + ' ' + (s.r || '') + ' ' + (s.d || '')).toLowerCase().includes(q);
      if (hit) { n++; el.classList.add('found'); el.classList.remove('dim'); }
      else { el.classList.remove('found'); el.classList.toggle('dim', !!q); }
    });
    return n;
  }

  // прокрутить к первому совпадению
  function first() {
    const f = document.querySelector('#sc .step.found');
    if (f) f.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
  }

  return { init, search, first };
})();

// если страница открыта сразу в режиме ленты
if (document.body.classList.contains('mode-timeline')) TL.init();
window.TL = TL;
