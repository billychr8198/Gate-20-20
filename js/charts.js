/* Gate 20/20 — lightweight SVG bar charts (no dependencies) */
(function (G) {
  'use strict';

  function niceMax(v) {
    if (!v || v <= 0) return 1;
    const p = Math.pow(10, Math.floor(Math.log10(v)));
    const n = v / p;
    const s = n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10;
    return s * p;
  }
  function roundTop(x, y, w, h, r) {
    if (h <= 0) return '';
    r = Math.min(r, w / 2, h);
    return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`;
  }

  const ro = 'ResizeObserver' in window ? new ResizeObserver((entries) => {
    entries.forEach((en) => { const el = en.target; if (el._chart && Math.abs(el.clientWidth - el._chartW) > 4) bar(el, el._chart); });
  }) : null;

  /**
   * bar(el, { labels, series:[{name,color,values}], stacked, goal:{value,label}, yMax, yFmt, tip(i), height })
   */
  function bar(el, o) {
    el._chart = o;
    const W = Math.max(280, el.clientWidth || 600);
    el._chartW = W;
    const H = o.height || 240;
    const m = { l: 42, r: 10, t: 16, b: 30 };
    const n = o.labels.length;
    const iw = W - m.l - m.r, ih = H - m.t - m.b;
    const stacked = o.stacked !== false;
    const totals = o.labels.map((_, i) => stacked ? o.series.reduce((s, se) => s + (Number(se.values[i]) || 0), 0) : Math.max(...o.series.map((se) => Number(se.values[i]) || 0)));
    const max = o.yMax || niceMax(Math.max(...totals, o.goal ? o.goal.value * 1.1 : 0, 0.0001));
    const y = (v) => m.t + ih - (v / max) * ih;
    const band = iw / Math.max(1, n);
    const bw = Math.max(2, Math.min(34, band * 0.66));
    const yFmt = o.yFmt || ((v) => v);
    let svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${G.esc(o.aria || 'Bar chart')}">`;
    // grid + y axis
    for (let k = 0; k <= 4; k++) {
      const v = (max / 4) * k, yy = y(v);
      svg += `<line class="gl" x1="${m.l}" x2="${W - m.r}" y1="${yy}" y2="${yy}"/>`;
      svg += `<text class="ax" x="${m.l - 6}" y="${yy + 4}" text-anchor="end">${yFmt(Math.round(v * 100) / 100)}</text>`;
    }
    // bars
    o.labels.forEach((lab, i) => {
      const cx = m.l + band * i + band / 2;
      if (stacked) {
        let acc = 0;
        const segs = o.series.map((se) => ({ v: Number(se.values[i]) || 0, c: se.color })).filter((s) => s.v > 0);
        segs.forEach((s, j) => {
          const y0 = y(acc), y1 = y(acc + s.v);
          const hgt = Math.max(0, y0 - y1 - (j > 0 ? 2 : 0));
          const top = j === segs.length - 1;
          svg += top ? `<path d="${roundTop(cx - bw / 2, y1, bw, hgt, 4)}" fill="${s.c}"/>` : `<rect x="${cx - bw / 2}" y="${y1}" width="${bw}" height="${hgt}" fill="${s.c}"/>`;
          acc += s.v;
        });
      } else {
        const k = o.series.length, sub = Math.min(bw / k, 18), g = 2;
        o.series.forEach((se, j) => {
          const v = Number(se.values[i]) || 0; if (v <= 0) return;
          const x = cx - (k * sub + (k - 1) * g) / 2 + j * (sub + g);
          svg += `<path d="${roundTop(x, y(v), sub, y(0) - y(v), 3)}" fill="${se.color}"/>`;
        });
      }
    });
    // goal line
    if (o.goal && o.goal.value) {
      const gy = y(o.goal.value);
      svg += `<line class="goal" x1="${m.l}" x2="${W - m.r}" y1="${gy}" y2="${gy}"/><text class="goal-lbl" x="${W - m.r}" y="${gy - 5}" text-anchor="end">${G.esc(o.goal.label)}</text>`;
    }
    // baseline
    svg += `<line x1="${m.l}" x2="${W - m.r}" y1="${y(0)}" y2="${y(0)}" stroke="var(--line-2)"/>`;
    // x labels (thinned)
    const every = Math.max(1, Math.ceil(n / Math.floor(iw / 46)));
    o.labels.forEach((lab, i) => {
      if (i % every !== 0 && i !== n - 1) return;
      if (i === n - 1 && i % every !== 0 && (n - 1) % every < every * 0.6) return;
      svg += `<text class="ax" x="${m.l + band * i + band / 2}" y="${H - 10}" text-anchor="middle">${G.esc(lab)}</text>`;
    });
    // hit targets
    o.labels.forEach((_, i) => { svg += `<rect class="hit" data-i="${i}" x="${m.l + band * i}" y="${m.t}" width="${band}" height="${ih}"/>`; });
    svg += '</svg>';
    el.innerHTML = svg;
    if (o.tip) {
      el.querySelectorAll('.hit').forEach((r) => {
        const i = +r.dataset.i;
        const show = (e) => { G.tip.show(o.tip(i), e.clientX, e.clientY); r.classList.add('on'); };
        r.addEventListener('mousemove', show);
        r.addEventListener('click', show);
        r.addEventListener('mouseleave', () => { G.tip.hide(); r.classList.remove('on'); });
      });
    }
    if (ro && !el._observed) { ro.observe(el); el._observed = true; }
  }

  /** Horizontal HTML bars: rows [{label, value(0..1 or number), text, color}] */
  function hbars(rows, max = 1) {
    if (!rows.length) return '<p class="muted">No data yet.</p>';
    return `<div class="hbars">${rows.map((r) => `
      <div class="hbar" title="${G.esc(r.label)}: ${G.esc(r.text)}">
        <span class="hb-label">${G.esc(r.label)}</span>
        <span class="hb-track"><i style="width:${Math.max(0, Math.min(100, (r.value / max) * 100))}%;${r.color ? `background:${r.color}` : ''}"></i></span>
        <span class="hb-val">${G.esc(r.text)}</span>
      </div>`).join('')}</div>`;
  }

  function legend(items) {
    return `<div class="legend">${items.map((it) => `<span>${it.dash ? '<i class="dash"></i>' : `<i style="background:${it.color}"></i>`}${G.esc(it.name)}</span>`).join('')}</div>`;
  }

  G.charts = { bar, hbars, legend, niceMax };
})(window.G2);
