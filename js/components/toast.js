import { el, icon } from '../utils/dom.js';

let regionEl = null;

function ensureRegion() {
  if (regionEl && document.body.contains(regionEl)) return regionEl;
  regionEl = document.createElement('div');
  regionEl.className = 'toast-region';
  regionEl.setAttribute('role', 'region');
  regionEl.setAttribute('aria-label', 'Thông báo hệ thống');
  regionEl.setAttribute('aria-live', 'polite');
  document.body.appendChild(regionEl);
  return regionEl;
}

export function showToast(message, variant = 'info', durationMs = 4500) {
  const region = ensureRegion();
  const item = el('div', { className: `toast-item ${variant}`, role: 'status' });
  const text = el('span', { text: message });
  const closeBtn = el('button', {
    type: 'button',
    className: 'toast-close',
    'aria-label': 'Đóng thông báo',
    onClick: () => item.remove(),
  }, icon('x', '0.95rem'));

  item.append(text, closeBtn);
  region.appendChild(item);

  let timer = null;
  const schedule = () => {
    if (durationMs > 0) {
      timer = setTimeout(() => item.remove(), durationMs);
    }
  };
  item.addEventListener('focusin', () => clearTimeout(timer));
  item.addEventListener('focusout', schedule);
  item.addEventListener('pointerenter', () => clearTimeout(timer));
  item.addEventListener('pointerleave', schedule);
  schedule();
  return item;
}
