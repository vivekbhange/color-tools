import { hex, shades, contrastRatio, formatRatio, readableOn, exportColors } from '../lib/color.js';
import { $, setMsg, copyText, colorField, download } from './common.js';

const grade = (r) => (r >= 7 ? 'AAA' : r >= 4.5 ? 'AA' : r >= 3 ? 'AA large' : 'Fail');

export function init(root) {
  const scale = $('#sh-scale', root);
  const rows = $('#sh-rows', root);
  const msg = $('[data-msg]', root);
  const name = $('#sh-name', root);
  const keep = $('#sh-keep', root);
  const kind = $('#sh-kind', root);
  const as = $('#sh-as', root);
  const out = $('#sh-out', root);
  const text = $('#sh-in', root);

  const params = new URLSearchParams(location.hash.slice(1));
  if (/^[0-9a-f]{6}$/i.test(params.get('c') || '')) text.value = '#' + params.get('c').toLowerCase();
  if (params.get('n')) name.value = params.get('n').slice(0, 40);

  let current = null;
  let list = [];

  function cell(content, cls) {
    const td = document.createElement('td');
    if (cls) td.className = cls;
    if (content instanceof Node) td.append(content); else td.textContent = content;
    return td;
  }
  function ratioCell(h, against) {
    const r = contrastRatio(h, against);
    const g = grade(r);
    const span = document.createElement('span');
    span.innerHTML = `<span class="mono">${formatRatio(r)}:1</span> <span class="badge ${g === 'Fail' ? 'fail' : 'pass'}">${g}</span>`;
    return cell(span);
  }

  function renderExport() {
    out.value = exportColors(list.map((s) => ({ name: String(s.step), hex: s.hex })), { kind: kind.value, prefix: name.value || 'brand', as: as.value });
  }

  function render() {
    if (!current) { setMsg(msg, 'That is not a colour CSS understands. Try #3b82f6 or oklch(0.62 0.19 260).', 'error'); return; }
    setMsg(msg, '');
    list = shades(current, { keep: keep.checked });
    scale.replaceChildren(...list.map((s) => {
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'tile';
      b.style.background = s.hex;
      b.style.color = readableOn(s.hex);
      b.innerHTML = `<span class="t-step">${s.step}</span><span class="t-hex mono" data-label>${s.hex}</span>${s.isBase ? '<span class="t-base">Your colour</span>' : ''}`;
      b.setAttribute('aria-label', `Copy ${s.step}, ${s.hex}${s.isBase ? ', your colour' : ''}`);
      b.addEventListener('click', () => copyText(s.hex, b, `shade ${s.step}`));
      li.append(b);
      return li;
    }));
    rows.replaceChildren(...list.map((s) => {
      const tr = document.createElement('tr');
      const th = document.createElement('th');
      th.scope = 'row';
      th.innerHTML = `<span class="dot" aria-hidden="true"></span>${s.step}${s.isBase ? ' <small>yours</small>' : ''}`;
      th.querySelector('.dot').style.background = s.hex;
      const o = s.oklch;
      tr.append(th, cell(s.hex, 'mono'), cell(`oklch(${o.l.toFixed(3)} ${o.c.toFixed(3)} ${o.h.toFixed(1)})`, 'mono'), ratioCell(s.hex, '#ffffff'), ratioCell(s.hex, '#000000'));
      return tr;
    }));
    renderExport();
    history.replaceState(null, '', `#c=${hex({ ...current, alpha: 1 }).slice(1)}&n=${encodeURIComponent(name.value)}`);
  }

  const field = colorField(text, $('#sh-pick', root), (c) => { current = c; render(); });
  keep.addEventListener('change', render);
  name.addEventListener('input', render);
  kind.addEventListener('change', renderExport);
  as.addEventListener('change', renderExport);
  $('#sh-dl', root).addEventListener('click', () => {
    const ext = { css: 'css', tailwind4: 'css', tailwind3: 'js', json: 'json' }[kind.value];
    const base = (name.value || 'brand').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    download(`${base}-shades.${ext}`, out.value, ext === 'json' ? 'application/json' : ext === 'js' ? 'text/javascript' : 'text/css');
  });
  field.sync();
}
