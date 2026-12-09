// Entry for every tool page: wires the shared copy buttons, then loads only the current tool's code.
import { bindCopyButtons } from './common.js';

const tools = {
  converter: () => import('./converter.js'),
  contrast: () => import('./contrast.js'),
  palette: () => import('./palette.js'),
  shades: () => import('./shades.js'),
  image: () => import('./image.js'),
};
const root = document.querySelector('[data-tool]');
if (root) {
  bindCopyButtons(root);
  tools[root.dataset.ui]?.().then((m) => m.init(root));
}
