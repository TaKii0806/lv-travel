/**
 * DOM builders that prevent XSS by defaulting to textContent.
 * All dynamic values coming from user input or localStorage MUST go through these helpers.
 */

export function escapeHTML(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function safeSetHTML(el, html) {
  if (!el) return;
  if ('setHTML' in Element.prototype && typeof el.setHTML === 'function') {
    el.setHTML(String(html ?? ''), {
      sanitizer: {
        elements: ['p', 'b', 'i', 'strong', 'em', 'br', 'ul', 'li', 'span'],
        attributes: ['class'],
      },
    });
  } else {
    // Graceful degradation without heavy polyfill: render escaped text safely
    el.textContent = String(html ?? '');
  }
}

export function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [key, val] of Object.entries(attrs || {})) {
    if (val === null || val === undefined || val === false) continue;
    if (key === 'className' || key === 'class') {
      node.className = String(val);
    } else if (key === 'text') {
      node.textContent = String(val);
    } else if (key === 'style' && typeof val === 'object') {
      for (const [prop, sVal] of Object.entries(val)) {
        node.style.setProperty(prop, String(sVal));
      }
    } else if (key === 'dataset' && typeof val === 'object') {
      for (const [dKey, dVal] of Object.entries(val)) {
        node.dataset[dKey] = String(dVal);
      }
    } else if (key.startsWith('on') && typeof val === 'function') {
      node.addEventListener(key.slice(2).toLowerCase(), val);
    } else if (val === true) {
      node.setAttribute(key, '');
    } else {
      node.setAttribute(key, String(val));
    }
  }
  const list = Array.isArray(children) ? children : [children];
  for (const child of list) {
    if (child === null || child === undefined || child === false) continue;
    if (child instanceof Node) {
      node.appendChild(child);
    } else {
      node.appendChild(document.createTextNode(String(child)));
    }
  }
  return node;
}

export function icon(tokenName, size = '1em') {
  const span = document.createElement('span');
  span.className = 'svg-icon';
  span.setAttribute('aria-hidden', 'true');
  span.style.setProperty('--icon-img', `var(--icon-${tokenName})`);
  span.style.setProperty('--icon-size', size);
  return span;
}

export function badge(label, variant = 'neutral', iconName = null) {
  const children = [];
  if (iconName) children.push(icon(iconName, '0.9em'));
  children.push(label);
  return el('span', { className: `badge badge-${variant}` }, children);
}

export function clear(node) {
  if (!node) return;
  node.replaceChildren();
}

export function bindDialogLightDismiss(dialog) {
  if (!dialog) return;
  dialog.addEventListener('close', () => {
    dialog.returnValue = '';
  });
  if (!('closedBy' in HTMLDialogElement.prototype) && dialog.getAttribute('closedby') === 'any') {
    const isOutside = (e) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    let pressedOutside = false;
    dialog.addEventListener('pointerdown', (e) => {
      pressedOutside = isOutside(e);
    });
    dialog.addEventListener('pointerup', (e) => {
      if (pressedOutside && isOutside(e)) dialog.close();
    });
  }
}
