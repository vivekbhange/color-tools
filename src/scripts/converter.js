import { formats, nearestName } from '../lib/color.js';
import { $, setMsg, copyText, colorField } from './common.js';

export function init(root) {
  const text = $('#cv-in', root);
  const rows = $('#cv-rows', root);
  const msg = $('[data-msg]', root);
  const near = $('#cv-near', root);
  const typed = $('[data-as-typed]', root);
  const mapped = $('[data-mapped]', root);
  const cap = $('[data-cap]', root);

  function render(c) {
    if (!c) {
      setMsg(msg, 'That is not a colour CSS understands. Try #ff6b35, rgb(255 107 53), hsl(18 100% 60%) or oklch(0.7 0.19 41).', 'error');
      return;
    }
    const f = formats(c);
    const get = (id) => f.list.find((x) => x.id === id).value;
    typed.style.background = get('oklch');
    mapped.style.background = get('hex');
    mapped.hidden = f.inSrgb;
    cap.hidden = f.inSrgb;
    if (f.inSrgb) setMsg(msg, '');
    else setMsg(msg, `This colour is outside the sRGB gamut${f.inP3 ? '' : ' and outside Display P3'}, so ${f.inP3 ? 'only wide-gamut screens can show it' : 'few screens can show it exactly'}. HEX, RGB, HSL and HWB show the nearest sRGB colour (marked "mapped").`, 'warn');

    rows.replaceChildren(...f.list.map((row) => {
      const tr = document.createElement('tr');
      const th = document.createElement('th');
      th.scope = 'row'; th.textContent = row.label;
      const td = document.createElement('td');
      const code = document.createElement('code');
      code.textContent = row.value;
      td.append(code);
      const note = row.mapped ? 'mapped' : row.id === 'p3' && !f.inP3 ? 'outside P3' : '';
      if (note) { const s = document.createElement('small'); s.className = 'tag'; s.textContent = note; td.append(' ', s); }
      const tdb = document.createElement('td');
      const btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'btn xs'; btn.textContent = 'Copy';
      btn.setAttribute('aria-label', `Copy ${row.label} value`);
      btn.addEventListener('click', () => copyText(row.value, btn, row.label));
      tdb.append(btn);
      tr.append(th, td, tdb);
      return tr;
    }));
    const hasName = f.list.some((x) => x.id === 'name');
    const n = nearestName(c);
    near.textContent = hasName ? '' : `Closest CSS colour name: ${n.name} (${n.hex}).`;
  }

  const field = colorField(text, $('#cv-pick', root), render);
  root.addEventListener('click', (e) => {
    const ex = e.target.closest('[data-example]');
    if (ex) { field.set(ex.dataset.example); text.focus(); }
  });
  field.sync();
}
