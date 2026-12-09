import { hex, contrastRatio, formatRatio, wcag, apca, suggestPassing } from '../lib/color.js';
import { $, $$, setMsg, colorField, announce } from './common.js';

export function init(root) {
  const fgText = $('#ct-fg', root);
  const bgText = $('#ct-bg', root);
  const sample = $('#ct-sample', root);
  const ratioEl = $('#ct-ratio', root);
  const apcaEl = $('#ct-apca', root);
  const msg = $('[data-msg]', root);
  const fixMsg = $('[data-fix-msg]', root);
  const target = $('#ct-target', root);

  // A shared link can carry the pair: #fg=777777&bg=ffffff
  const params = new URLSearchParams(location.hash.slice(1));
  if (params.get('fg')) fgText.value = '#' + params.get('fg').replace(/^#/, '');
  if (params.get('bg')) bgText.value = '#' + params.get('bg').replace(/^#/, '');

  let fg = null, bg = null;
  function render() {
    if (!fg || !bg) {
      setMsg(msg, `The ${!fg ? 'text' : 'background'} colour is not a colour CSS understands. Try #333, rgb(51 51 51) or oklch(0.3 0 0).`, 'error');
      ratioEl.textContent = '-'; apcaEl.textContent = '-';
      return;
    }
    setMsg(msg, '');
    const f = hex(fg), b = hex(bg);
    sample.style.color = f;
    sample.style.background = b;
    const ratio = contrastRatio(fg, bg);
    ratioEl.textContent = `${formatRatio(ratio)}:1`;
    const lc = apca(fg, bg);
    apcaEl.textContent = `Lc ${lc.toFixed(1)}`;
    const res = wcag(ratio);
    for (const td of $$('[data-r]', root)) {
      const pass = res[td.dataset.r];
      td.innerHTML = '';
      const s = document.createElement('span');
      s.className = `badge ${pass ? 'pass' : 'fail'}`;
      s.textContent = pass ? 'Pass' : 'Fail';
      td.append(s);
    }
    history.replaceState(null, '', `#fg=${f.slice(1)}&bg=${b.slice(1)}`);
  }

  const fgField = colorField(fgText, $('#ct-fg-pick', root), (c) => { fg = c; render(); });
  const bgField = colorField(bgText, $('#ct-bg-pick', root), (c) => { bg = c; render(); });

  $('#ct-swap', root).addEventListener('click', () => {
    const a = fgText.value, b = bgText.value;
    fgField.set(b); bgField.set(a);
    announce('Colours swapped');
  });

  root.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-fix]');
    if (!btn || !fg || !bg) return;
    const which = btn.dataset.fix;
    const t = parseFloat(target.value);
    const label = target.selectedOptions[0].textContent;
    const res = suggestPassing(fg, bg, t, which);
    const name = which === 'text' ? 'text colour' : 'background';
    if (!res) {
      setMsg(fixMsg, `No lightness of this ${name}'s hue reaches ${t}:1 against the other colour. Try fixing the ${which === 'text' ? 'background' : 'text colour'} instead, or choose a lower level.`, 'error');
      return;
    }
    const before = hex(which === 'text' ? fg : bg);
    if (res.from === res.to) {
      setMsg(fixMsg, `Already passes ${label}: ${formatRatio(res.ratio)}:1. Nothing to change.`, 'ok');
      return;
    }
    (which === 'text' ? fgField : bgField).set(res.hex);
    setMsg(fixMsg, `Changed the ${name} from ${before} to ${res.hex}, which passes ${label} at ${formatRatio(res.ratio)}:1. OKLCH lightness ${res.from.toFixed(3)} became ${res.to.toFixed(3)}; the hue is unchanged.`, 'ok');
  });

  fgField.sync();
  bgField.sync();
}
