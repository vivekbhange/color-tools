import { hex, oklch, harmony, randomBase, encodePalette, decodePalette, exportColors, svgStrip, readableOn, HARMONIES } from '../lib/color.js';
import { $, setMsg, copyText, colorField, download, isTyping, announce } from './common.js';

const LOCK = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
const UNLOCK = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 7.7-1.5"/></svg>';

export function init(root) {
  const list = $('#pl-swatches', root);
  const mode = $('#pl-mode', root);
  const msg = $('[data-msg]', root);
  const out = $('#pl-out', root);
  const kind = $('#pl-kind', root);
  const as = $('#pl-as', root);
  const prefix = $('#pl-prefix', root);

  let colors = [];
  let locked = [];
  let base = null;

  const fmtOk = (h) => { const o = oklch(h); return `oklch(${o.l.toFixed(3)} ${o.c.toFixed(3)} ${Math.round(o.h)})`; };

  function build() {
    list.replaceChildren(...colors.map((_, i) => {
      const li = document.createElement('li');
      li.className = 'sw';
      li.innerHTML = `<div class="sw-color"><span class="sw-lockmark" hidden>${LOCK}<span>Locked</span></span></div>
        <div class="sw-info"><span class="sw-hex mono"></span><span class="sw-sub mono"></span>
        <div class="sw-actions">
          <button type="button" class="btn xs" data-act="copy"><span data-label>Copy</span></button>
          <button type="button" class="btn xs" data-act="lock" aria-pressed="false"></button>
          <label class="btn xs edit">Edit<input type="color" class="sr-only" data-act="edit" /></label>
        </div></div>`;
      li.dataset.i = i;
      return li;
    }));
  }

  function render({ hash = true } = {}) {
    if (list.children.length !== colors.length) build();
    colors.forEach((c, i) => {
      const li = list.children[i];
      const n = i + 1;
      li.querySelector('.sw-color').style.background = c;
      li.querySelector('.sw-lockmark').hidden = !locked[i];
      li.querySelector('.sw-lockmark').style.color = readableOn(c);
      li.querySelector('.sw-hex').textContent = c.toUpperCase();
      li.querySelector('.sw-sub').textContent = fmtOk(c);
      const copy = li.querySelector('[data-act=copy]');
      copy.setAttribute('aria-label', `Copy colour ${n}, ${c}`);
      const lock = li.querySelector('[data-act=lock]');
      lock.setAttribute('aria-pressed', String(!!locked[i]));
      lock.setAttribute('aria-label', `Lock colour ${n}, ${c}`);
      lock.innerHTML = `${locked[i] ? LOCK : UNLOCK}<span>${locked[i] ? 'Locked' : 'Lock'}</span>`;
      const edit = li.querySelector('[data-act=edit]');
      edit.value = c.slice(0, 7);
      edit.setAttribute('aria-label', `Edit colour ${n}, ${c}`);
    });
    out.value = exportColors(colors.map((h, i) => ({ name: String(i + 1), hex: h })), { kind: kind.value, prefix: prefix.value, as: as.value });
    if (hash) history.replaceState(null, '', encodePalette(colors, { m: mode.value }));
  }

  function regenerate() {
    if (!base) return;
    const fresh = harmony(base, mode.value);
    if (fresh.length !== colors.length) { locked = fresh.map((_, i) => !!locked[i] && i < colors.length); }
    colors = fresh.map((c, i) => (locked[i] && colors[i] ? colors[i] : c));
    render();
  }

  const baseField = colorField($('#pl-base', root), $('#pl-pick', root), (c) => {
    if (!c) { setMsg(msg, 'The base colour is not a colour CSS understands.', 'error'); return; }
    setMsg(msg, '');
    base = hex({ ...c, alpha: 1 });
    regenerate();
  });

  function shuffle() {
    if (colors.length && locked.every(Boolean)) { setMsg(msg, 'Every colour is locked. Unlock one to shuffle it.'); announce('Every colour is locked.'); return; }
    baseField.set(randomBase());
    announce(`New palette: ${colors.join(', ')}`);
  }

  mode.addEventListener('change', regenerate);
  for (const el of [kind, as]) el.addEventListener('change', () => render({ hash: false }));
  prefix.addEventListener('input', () => render({ hash: false }));
  $('#pl-shuffle', root).addEventListener('click', shuffle);
  $('#pl-link', root).addEventListener('click', (e) => copyText(location.href, e.currentTarget, 'link'));

  list.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-act]');
    if (!btn) return;
    const i = Number(btn.closest('.sw').dataset.i);
    if (btn.dataset.act === 'copy') copyText(colors[i], btn, `colour ${i + 1}`);
    if (btn.dataset.act === 'lock') {
      locked[i] = !locked[i];
      render({ hash: false });
      announce(`Colour ${i + 1} ${locked[i] ? 'locked' : 'unlocked'}`);
    }
  });
  list.addEventListener('input', (e) => {
    if (e.target.dataset.act !== 'edit') return;
    const i = Number(e.target.closest('.sw').dataset.i);
    colors[i] = e.target.value;
    render();
  });

  document.addEventListener('keydown', (e) => {
    if (e.code !== 'Space' && e.key !== ' ') return;
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || isTyping(e.target)) return;
    e.preventDefault();
    shuffle();
  });

  $('#pl-svg', root).addEventListener('click', () => download('palette.svg', svgStrip(colors), 'image/svg+xml'));
  $('#pl-png', root).addEventListener('click', () => {
    const W = 1500, H = 500, w = W / colors.length;
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d');
    colors.forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.fillRect(Math.floor(i * w), 0, Math.ceil(w) + 1, H);
      ctx.fillStyle = readableOn(c);
      ctx.font = '600 28px ui-monospace, Menlo, Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(c.toUpperCase(), i * w + w / 2, H - 36);
    });
    cv.toBlob((blob) => blob && download('palette.png', blob));
  });

  function fromHash() {
    const d = decodePalette(location.hash);
    if (d.colors.length < 2) return false;
    if (d.m && HARMONIES.includes(d.m)) mode.value = d.m;
    colors = d.colors.map((c) => hex(c));
    locked = colors.map(() => false);
    $('#pl-base', root).value = colors[0];
    $('#pl-pick', root).value = colors[0].slice(0, 7);
    base = colors[0];
    render({ hash: false });
    return true;
  }
  window.addEventListener('hashchange', () => { if (decodePalette(location.hash).colors.join() !== colors.join()) fromHash(); });
  if (!fromHash()) baseField.sync();
}
