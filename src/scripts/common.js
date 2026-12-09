// Small helpers shared by every tool: copy with a spoken "Copied", downloads, messages, and the
// text-plus-picker colour inputs.
import { parseColor, hex } from '../lib/color.js';

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

let announcer;
/** Say something to screen readers through the tool's aria-live region. */
export function announce(text) {
  announcer ??= document.querySelector('[data-announce]');
  if (!announcer) return;
  announcer.textContent = '';
  // A new text node each time so repeated messages ("Copied") are read again.
  setTimeout(() => { announcer.textContent = text; }, 30);
}

/** Show a message in a [data-msg] style paragraph. kind: '', 'ok', 'warn' or 'error'. */
export function setMsg(el, text = '', kind = '') {
  if (!el) return;
  el.textContent = text;
  if (kind) el.dataset.kind = kind; else delete el.dataset.kind;
}

async function writeClipboard(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* fall through */ }
  const ta = document.createElement('textarea');
  ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
  document.body.append(ta); ta.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch { ok = false; }
  ta.remove();
  return ok;
}

/** Copy text; the button briefly reads "Copied" and screen readers hear it. */
export async function copyText(text, btn, what = '') {
  const ok = await writeClipboard(text);
  announce(ok ? `Copied${what ? ' ' + what : ''}: ${text.length > 60 ? text.slice(0, 60) + '…' : text}` : 'Copy failed. Select the text and copy it by hand.');
  if (btn) {
    const label = btn.querySelector('[data-label]') ?? btn;
    if (!btn.dataset.text) btn.dataset.text = label.textContent;
    label.textContent = ok ? 'Copied' : 'Copy failed';
    clearTimeout(btn._t);
    btn._t = setTimeout(() => { label.textContent = btn.dataset.text; }, 1400);
  }
  return ok;
}

/** Save a string or Blob as a file. */
export function download(name, data, type = 'text/plain') {
  const blob = data instanceof Blob ? data : new Blob([data], { type: `${type};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name; a.hidden = true;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  announce(`Downloaded ${name}`);
}

/** Buttons with data-copy="#selector" copy that field's value or text. */
export function bindCopyButtons(root) {
  root.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-copy]');
    if (!btn) return;
    const src = document.querySelector(btn.dataset.copy);
    if (src) copyText('value' in src ? src.value : src.textContent, btn);
  });
}

/**
 * Link a text input (any CSS colour) with an <input type=color> (sRGB hex only). Calls onChange(colour)
 * with the parsed colour, or onChange(null) when the text is not a colour.
 */
export function colorField(text, pick, onChange) {
  const sync = () => {
    const c = parseColor(text.value);
    if (c) { text.removeAttribute('aria-invalid'); pick.value = hex({ ...c, alpha: 1 }); } else text.setAttribute('aria-invalid', 'true');
    onChange(c);
  };
  text.addEventListener('input', sync);
  pick.addEventListener('input', () => { text.value = pick.value; sync(); });
  return {
    set(value) { text.value = value; sync(); },
    get: () => parseColor(text.value),
    sync,
  };
}

/** True when a key press is meant for a form control or link, not for a page shortcut. */
export function isTyping(target) {
  return !!(target && target.closest && target.closest('input, textarea, select, button, a, summary, label, [contenteditable=""], [contenteditable="true"], canvas'));
}
