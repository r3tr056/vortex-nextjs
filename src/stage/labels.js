// Names of the parts, with a thin line from each name to its part.
import { $, app, project } from './core.js';
import { widthOf } from './field.js';
let owner = null,
  list = [];
export function labels(craft, tags, a = 0) {
  if (!craft || owner !== craft) {
    $('#vx-tags').replaceChildren();
    $('#vx-lead').replaceChildren();
    list = [];
    owner = craft;
    if (!craft) return;
    list = tags.map(([g, text, side], i) => {
      const el = document.createElement('span');
      el.textContent = text;
      $('#vx-tags').append(el);
      const ln = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      $('#vx-lead').append(ln);
      return { p: craft.part(g, side ?? (i % 2 ? -1 : 1)), el, ln, i };
    });
  }
  if (a < 0.005) {
    list.forEach((q) => {
      q.el.style.opacity = q.ln.style.opacity = 0;
    });
    return;
  }
  const mid = project(craft.root.position)[0],
    rows = { 1: [], '-1': [] };
  list.forEach((q) => {
    [q.x, q.y] = project(craft.where(q.p));
  });
  [...list].sort((p, q) => q.x - p.x).forEach((q, i) => rows[Math.abs(q.x - mid) > 40 ? (q.x > mid ? 1 : -1) : i < list.length / 2 ? 1 : -1].push(q));
  while (rows[1].length > 4) rows[-1].push(rows[1].sort((p, q) => q.x - p.x).pop());
  while (rows[-1].length > 4) rows[1].push(rows[-1].sort((p, q) => p.x - q.x).pop());
  const edge = Math.min(app.W * 0.36, 520);
  for (const k of [1, -1]) {
    rows[k].sort((p, q) => p.y - q.y);
    let y0 = 0;
    const n = rows[k].length;
    rows[k].forEach((q, j) => {
      let y = Math.max(q.y, y0 + 44, 100);
      y = Math.min(y, app.H - 110 - (n - 1 - j) * 44);
      y0 = y;
      const w = widthOf(q.el),
        out = app.W < 760 ? app.W / 2 - w - 14 : Math.max(Math.abs(q.x - mid) + 64, edge);
      let x = app.W < 760 ? app.W / 2 + k * out : mid + k * out;
      x = k > 0 ? Math.min(x, app.W - w - 16) : Math.max(x, w + 16);
      const o = app.W < 760 && q.i > 4 ? 0 : a;
      q.el.style.opacity = q.ln.style.opacity = o;
      q.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(${k > 0 ? 0 : -100}%,-50%)`;
      const el = x - k * 26;
      q.ln.setAttribute('d', `M${q.x.toFixed(1)} ${q.y.toFixed(1)}L${el.toFixed(1)} ${y.toFixed(1)}H${x.toFixed(1)}`);
    });
  }
}
