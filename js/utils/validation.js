/**
 * Form validation sync matching Modern Web Guidance `validate-input-after-interaction`.
 * - Keeps aria-invalid in sync with :user-invalid (and fallback class if needed).
 * - Adds data-error id to aria-describedby only while invalid.
 * - Uses one shared polite live region for announcements.
 */

let initialized = false;
let announcer = null;
let announceTimer = null;
let announcedField = null;
const flagged = new WeakSet();
const announced = new WeakSet();
const dirtyFallback = new WeakMap();

function spokenText(node) {
  const copy = node.cloneNode(true);
  copy.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove());
  return (copy.textContent || '').replace(/\s+/g, ' ').trim();
}

function linkError(input, shown) {
  const errorId = input.dataset?.error;
  if (!errorId) return;
  const ids = (input.getAttribute('aria-describedby') || '')
    .split(/\s+/)
    .filter((id) => id && id !== errorId);
  if (shown) ids.push(errorId);
  if (ids.length) input.setAttribute('aria-describedby', ids.join(' '));
  else input.removeAttribute('aria-describedby');
}

function announceError(input) {
  if (!announcer || !input.dataset?.error) return;
  const errEl = document.getElementById(input.dataset.error);
  if (!errEl) return;
  const label = input.labels?.[0] ? `${spokenText(input.labels[0])}: ` : '';
  clearTimeout(announceTimer);
  announcer.textContent = '';
  announcedField = input;
  announceTimer = setTimeout(() => {
    announcer.textContent = `${label}${spokenText(errEl)}`;
  }, 450);
}

export function setFieldError(input, message) {
  if (!input) return;
  input.setCustomValidity(message || '');
  const errEl = input.dataset?.error ? document.getElementById(input.dataset.error) : null;
  if (errEl && message) {
    errEl.textContent = `Lỗi: ${message}`;
  }
  const field = input.closest('.field');
  if (message) {
    input.classList.add('user-invalid-fallback');
    input.classList.remove('user-valid-fallback');
    input.setAttribute('aria-invalid', 'true');
    if (field) field.classList.add('has-error');
    linkError(input, true);
    flagged.add(input);
  } else {
    input.classList.remove('user-invalid-fallback');
    if (field) field.classList.remove('has-error');
    linkError(input, false);
    input.setAttribute('aria-invalid', 'false');
    flagged.delete(input);
  }
}

export function initFormValidation() {
  if (initialized) return;
  initialized = true;

  announcer = document.createElement('div');
  announcer.setAttribute('aria-live', 'polite');
  announcer.className = 'visually-hidden';
  document.body.appendChild(announcer);

  const supportsUserInvalid = typeof CSS !== 'undefined' && CSS.supports && CSS.supports('selector(:user-invalid)');

  const isControlInvalid = (el) => {
    if (!el.matches?.('input, select, textarea')) return false;
    if (supportsUserInvalid) {
      return el.matches(':user-invalid') || el.classList.contains('user-invalid-fallback');
    }
    const state = dirtyFallback.get(el);
    return Boolean(state?.hasBlurred && !el.validity.valid);
  };

  const syncAria = (el, announce = false) => {
    if (!el.matches?.('input, select, textarea')) return;
    const invalid = isControlInvalid(el);
    if (invalid) {
      if (announce && !announced.has(el)) {
        announceError(el);
        announced.add(el);
      }
      el.setAttribute('aria-invalid', 'true');
      linkError(el, true);
      flagged.add(el);
    } else if (flagged.has(el) || el.getAttribute('aria-invalid') !== 'true') {
      el.setAttribute('aria-invalid', 'false');
      linkError(el, false);
      flagged.delete(el);
      announced.delete(el);
      if (announcedField === el) {
        clearTimeout(announceTimer);
        announcer.textContent = '';
      }
    }
  };

  document.querySelectorAll('input, select, textarea').forEach((el) => {
    if (!el.hasAttribute('aria-invalid')) el.setAttribute('aria-invalid', 'false');
  });

  document.addEventListener('blur', (e) => {
    if (!supportsUserInvalid && e.target.matches?.('input, select, textarea')) {
      const st = dirtyFallback.get(e.target) || { hasInteracted: false, hasBlurred: false };
      st.hasBlurred = true;
      dirtyFallback.set(e.target, st);
      if (st.hasInteracted) {
        e.target.classList.toggle('user-invalid-fallback', !e.target.validity.valid);
        e.target.classList.toggle('user-valid-fallback', e.target.validity.valid);
      }
    }
    syncAria(e.target, true);
  }, true);

  document.addEventListener('input', (e) => {
    if (!e.target.matches?.('input, select, textarea')) return;
    if (e.target.dataset.customErr === '1') {
      setFieldError(e.target, '');
      delete e.target.dataset.customErr;
    }
    if (!supportsUserInvalid) {
      const st = dirtyFallback.get(e.target) || { hasInteracted: false, hasBlurred: false };
      st.hasInteracted = true;
      dirtyFallback.set(e.target, st);
      if (st.hasBlurred) {
        e.target.classList.toggle('user-invalid-fallback', !e.target.validity.valid);
        e.target.classList.toggle('user-valid-fallback', e.target.validity.valid);
      }
    }
    if (e.target.hasAttribute('aria-invalid')) syncAria(e.target, false);
  });

  document.addEventListener('change', (e) => syncAria(e.target, true), true);

  document.addEventListener('invalid', (e) => {
    if (!supportsUserInvalid && e.target.matches?.('input, select, textarea')) {
      dirtyFallback.set(e.target, { hasInteracted: true, hasBlurred: true });
      e.target.classList.add('user-invalid-fallback');
    }
    announced.add(e.target);
    syncAria(e.target, false);
  }, true);

  document.addEventListener('reset', (e) => {
    setTimeout(() => {
      for (const control of e.target.elements || []) {
        dirtyFallback.delete(control);
        control.classList.remove('user-invalid-fallback', 'user-valid-fallback');
        if (control.matches?.('input, select, textarea')) syncAria(control, false);
      }
    });
  }, true);
}

export function focusFirstInvalid(form) {
  if (!form) return false;
  const first = form.querySelector(':invalid, .user-invalid-fallback, [aria-invalid="true"]');
  if (first) {
    first.focus();
    first.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return true;
  }
  return false;
}
