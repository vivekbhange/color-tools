// Image colour picker. The image is decoded and drawn to a canvas in this tab; nothing is uploaded.
import { formats, extractPalette, encodePalette, exportColors, oklch } from '../lib/color.js';
import { $, setMsg, copyText, announce } from './common.js';

const MAX_SIDE = 4096;
const LOUPE_PX = 11; // pixels across the magnifier
const toHex = (r, g, b) => '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('');

export function init(root) {
  const msg = $('[data-msg]', root);
  const stage = $('#im-stage', root);
  const drop = $('#im-drop', root);
  const wrap = $('.canvas-wrap', root);
  const canvas = $('#im-canvas', root);
  const cross = $('.cross', root);
  const loupe = $('#im-loupe', root);
  const hoverText = $('#im-hover', root);
  const picked = $('#im-picked', root);
  const extractBtn = $('#im-extract', root);
  const palBox = $('#im-pal-box', root);
  const palList = $('#im-palette', root);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const lctx = loupe.getContext('2d');
  let data = null; // ImageData of the whole image
  let cursor = null; // keyboard position {x, y}
  let palette = [];

  function pixel(x, y) {
    const i = (y * data.width + x) * 4;
    return [data.data[i], data.data[i + 1], data.data[i + 2], data.data[i + 3]];
  }

  function show(source, w, h, label) {
    const scale = Math.min(1, MAX_SIDE / Math.max(w, h));
    canvas.width = Math.max(1, Math.round(w * scale));
    canvas.height = Math.max(1, Math.round(h * scale));
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
    data = ctx.getImageData(0, 0, canvas.width, canvas.height);
    drop.hidden = true;
    wrap.hidden = false;
    stage.classList.add('has-image');
    extractBtn.disabled = false;
    cursor = null;
    cross.hidden = true;
    palBox.hidden = true;
    setMsg(msg, `${label}: ${canvas.width} × ${canvas.height} pixels${scale < 1 ? ' (scaled down)' : ''}. Click the image to pick a colour.`);
    announce('Image opened. Click it, or focus it and use the arrow keys, to pick colours.');
    drawLoupe(Math.floor(canvas.width / 2), Math.floor(canvas.height / 2));
  }

  async function openFile(file) {
    if (!file) return;
    if (!file.type.startsWith('image/')) { setMsg(msg, `${file.name} is not an image.`, 'error'); return; }
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      show(img, img.naturalWidth || 1024, img.naturalHeight || 1024, file.name);
    } catch {
      setMsg(msg, `Your browser could not open ${file.name} as an image.`, 'error');
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  function sample() {
    // A drawn landscape, so the tool can be tried without a file.
    const c = document.createElement('canvas');
    c.width = 1200; c.height = 800;
    const g = c.getContext('2d');
    const sky = g.createLinearGradient(0, 0, 0, 520);
    sky.addColorStop(0, '#1d2b64'); sky.addColorStop(0.55, '#c4517a'); sky.addColorStop(1, '#f9a65a');
    g.fillStyle = sky; g.fillRect(0, 0, 1200, 520);
    g.fillStyle = '#ffd56b'; g.beginPath(); g.arc(820, 430, 90, 0, Math.PI * 2); g.fill();
    const hills = [['#5b2a63', 470, 0.004, 60], ['#3a1f4d', 520, 0.006, 45], ['#22163a', 560, 0.009, 35]];
    for (const [col, base, f, amp] of hills) {
      g.fillStyle = col; g.beginPath(); g.moveTo(0, 800);
      for (let x = 0; x <= 1200; x += 10) g.lineTo(x, base - Math.sin(x * f + base) * amp - Math.sin(x * f * 2.7) * amp * 0.4);
      g.lineTo(1200, 800); g.fill();
    }
    const sea = g.createLinearGradient(0, 600, 0, 800);
    sea.addColorStop(0, '#2c5d78'); sea.addColorStop(1, '#0f2a3a');
    g.fillStyle = sea; g.fillRect(0, 600, 1200, 200);
    g.fillStyle = 'rgba(255, 213, 107, 0.55)';
    for (let y = 615; y < 790; y += 14) g.fillRect(820 - (y - 600) * 0.5, y, (y - 600) * 1.0, 3);
    show(c, 1200, 800, 'Sample image');
  }

  function posFromEvent(e) {
    const rect = canvas.getBoundingClientRect();
    const x = Math.floor(((e.clientX - rect.left) / rect.width) * canvas.width);
    const y = Math.floor(((e.clientY - rect.top) / rect.height) * canvas.height);
    return { x: Math.min(canvas.width - 1, Math.max(0, x)), y: Math.min(canvas.height - 1, Math.max(0, y)) };
  }

  function drawLoupe(x, y) {
    if (!data) return;
    const size = loupe.width;
    const cell = size / LOUPE_PX;
    const half = Math.floor(LOUPE_PX / 2);
    lctx.imageSmoothingEnabled = false;
    lctx.fillStyle = '#808080';
    lctx.fillRect(0, 0, size, size);
    lctx.drawImage(canvas, x - half, y - half, LOUPE_PX, LOUPE_PX, 0, 0, size, size);
    lctx.lineWidth = 2;
    lctx.strokeStyle = '#000';
    lctx.strokeRect(half * cell, half * cell, cell, cell);
    lctx.strokeStyle = '#fff';
    lctx.strokeRect(half * cell - 2, half * cell - 2, cell + 4, cell + 4);
    const [r, g, b] = pixel(x, y);
    hoverText.textContent = `${toHex(r, g, b)}  rgb(${r} ${g} ${b})  at ${x}, ${y}`;
  }

  function pick(x, y) {
    const [r, g, b, a] = pixel(x, y);
    const h = toHex(r, g, b);
    if (picked.querySelector('.empty')) picked.replaceChildren();
    picked.prepend(item(h, a < 255 ? `Opacity ${Math.round((a / 255) * 100)}% ignored` : `at ${x}, ${y}`));
    while (picked.children.length > 24) picked.lastElementChild.remove();
    announce(`Picked ${h}`);
  }

  function item(h, note) {
    const li = document.createElement('li');
    const f = formats(h).list;
    const o = oklch(h);
    li.innerHTML = `<span class="chip-sw" aria-hidden="true"></span><span class="pk-text"><span class="mono pk-hex"></span><small class="mono"></small></span>
      <button type="button" class="btn xs"><span data-label>Copy</span></button>`;
    li.querySelector('.chip-sw').style.background = h;
    li.querySelector('.pk-hex').textContent = h;
    li.querySelector('small').textContent = `${f.find((x) => x.id === 'rgb').value} · oklch(${o.l.toFixed(3)} ${o.c.toFixed(3)} ${Math.round(o.h)})${note ? ' · ' + note : ''}`;
    const btn = li.querySelector('button');
    btn.setAttribute('aria-label', `Copy ${h}`);
    btn.addEventListener('click', () => copyText(h, btn));
    return li;
  }

  function extract() {
    if (!data) return;
    const k = Number($('#im-k', root).value);
    // Work on a small copy: plenty for the main colours, and fast.
    const s = Math.min(1, 320 / Math.max(canvas.width, canvas.height));
    const small = document.createElement('canvas');
    small.width = Math.max(1, Math.round(canvas.width * s));
    small.height = Math.max(1, Math.round(canvas.height * s));
    const sctx = small.getContext('2d', { willReadFrequently: true });
    sctx.drawImage(canvas, 0, 0, small.width, small.height);
    palette = extractPalette(sctx.getImageData(0, 0, small.width, small.height).data, k);
    if (!palette.length) { setMsg(msg, 'The image has no opaque pixels to take colours from.', 'error'); return; }
    palList.replaceChildren(...palette.map((p) => item(p.hex, `${Math.round(p.share * 100)}% of the image`)));
    $('#im-open-pal', root).href = '/palette-generator/' + encodePalette(palette.map((p) => p.hex));
    palBox.hidden = false;
    announce(`Extracted ${palette.length} colours: ${palette.map((p) => p.hex).join(', ')}`);
  }

  // Open, drop and paste.
  $('#im-file', root).addEventListener('change', (e) => { openFile(e.target.files[0]); e.target.value = ''; });
  $('#im-sample', root).addEventListener('click', sample);
  extractBtn.addEventListener('click', extract);
  $('#im-copy-css', root).addEventListener('click', (e) => copyText(exportColors(palette.map((p, i) => ({ name: String(i + 1), hex: p.hex })), { prefix: 'image' }), e.currentTarget, 'CSS'));
  for (const ev of ['dragover', 'drop']) document.addEventListener(ev, (e) => e.preventDefault());
  stage.addEventListener('dragover', () => stage.classList.add('over'));
  stage.addEventListener('dragleave', () => stage.classList.remove('over'));
  stage.addEventListener('drop', (e) => { stage.classList.remove('over'); openFile(e.dataTransfer?.files?.[0]); });
  document.addEventListener('paste', (e) => {
    const file = [...(e.clipboardData?.files ?? [])].find((f) => f.type.startsWith('image/'));
    if (file) { e.preventDefault(); openFile(file); }
  });

  // Pointer: magnifier on move, pick on click.
  canvas.addEventListener('pointermove', (e) => { if (data) { const p = posFromEvent(e); drawLoupe(p.x, p.y); } });
  canvas.addEventListener('click', (e) => { if (data) { const p = posFromEvent(e); cursor = p; pick(p.x, p.y); } });

  // Keyboard: arrow keys move a crosshair, Enter or Space picks.
  function placeCross() {
    const rect = canvas.getBoundingClientRect();
    cross.hidden = false;
    cross.style.left = `${canvas.offsetLeft + ((cursor.x + 0.5) / canvas.width) * rect.width}px`;
    cross.style.top = `${canvas.offsetTop + ((cursor.y + 0.5) / canvas.height) * rect.height}px`;
    drawLoupe(cursor.x, cursor.y);
  }
  canvas.addEventListener('focus', () => { if (data) { cursor ??= { x: Math.floor(canvas.width / 2), y: Math.floor(canvas.height / 2) }; placeCross(); } });
  canvas.addEventListener('blur', () => { cross.hidden = true; });
  canvas.addEventListener('keydown', (e) => {
    if (!data) return;
    const step = e.shiftKey ? 10 : 1;
    const moves = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    if (moves[e.key]) {
      e.preventDefault();
      cursor.x = Math.min(canvas.width - 1, Math.max(0, cursor.x + moves[e.key][0]));
      cursor.y = Math.min(canvas.height - 1, Math.max(0, cursor.y + moves[e.key][1]));
      placeCross();
      announce(hoverText.textContent);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      pick(cursor.x, cursor.y);
    }
  });
  window.addEventListener('resize', () => { if (cursor && !cross.hidden) placeCross(); });
}
