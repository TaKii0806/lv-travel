import { mountShell } from '../components/shell.js';
import { login, registerCustomer, switchRoleDemo } from '../store/lv-store.js';
import { el, clear, icon } from '../utils/dom.js';
import { setFieldError, focusFirstInvalid } from '../utils/validation.js';
import { showToast } from '../components/toast.js';

mountShell();

const params = new URLSearchParams(window.location.search);
const returnUrl = params.get('returnUrl') || '';

const tabLogin = document.getElementById('tab-login');
const tabRegister = document.getElementById('tab-register');
const panelLogin = document.getElementById('panel-login');
const panelRegister = document.getElementById('panel-register');
const authAlert = document.getElementById('auth-alert');

function showBanner(msg, variant = 'danger') {
  authAlert.hidden = false;
  clear(authAlert);
  authAlert.appendChild(
    el('div', { className: `banner banner-${variant}`, role: 'alert' }, [
      icon(variant === 'ok' ? 'check' : 'alert', '1.15em'),
      el('span', { text: msg }),
    ]),
  );
}

function selectTab(which) {
  const isLogin = which === 'login';
  tabLogin.setAttribute('aria-selected', String(isLogin));
  tabRegister.setAttribute('aria-selected', String(!isLogin));
  panelLogin.hidden = !isLogin;
  panelRegister.hidden = isLogin;
  authAlert.hidden = true;
}

tabLogin.addEventListener('click', () => selectTab('login'));
tabRegister.addEventListener('click', () => selectTab('register'));

function bindPwToggle(btnId, inputId) {
  const btn = document.getElementById(btnId);
  const inp = document.getElementById(inputId);
  btn.addEventListener('click', () => {
    const show = inp.type === 'password';
    inp.type = show ? 'text' : 'password';
    btn.setAttribute('aria-pressed', String(show));
    btn.textContent = show ? 'Ẩn' : 'Hiện';
    btn.setAttribute('aria-label', show ? 'Ẩn mật khẩu' : 'Hiện mật khẩu');
  });
}

bindPwToggle('toggle-login-pw', 'login-password');
bindPwToggle('toggle-reg-pw', 'reg-password');

function redirectAfterAuth(role) {
  if (returnUrl) {
    try {
      const target = new URL(returnUrl, window.location.href);
      if (target.origin === window.location.origin) {
        window.location.href = target.toString();
        return;
      }
    } catch { /* fallback below */ }
  }
  window.location.href = role === 'STAFF' ? 'admin/tours.html' : 'tours.html';
}

document.getElementById('login-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const form = e.currentTarget;
  authAlert.hidden = true;
  if (!form.checkValidity()) {
    focusFirstInvalid(form);
    return;
  }
  const res = login(
    document.getElementById('login-email').value,
    document.getElementById('login-password').value,
  );
  if (!res.ok) {
    showBanner(res.error, 'danger');
    return;
  }
  showToast(`Xin chào ${res.user.ho_ten}!`, 'ok');
  redirectAfterAuth(res.role);
});

document.getElementById('register-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const form = e.currentTarget;
  authAlert.hidden = true;
  const emailInp = document.getElementById('reg-email');
  setFieldError(emailInp, '');
  if (!form.checkValidity()) {
    focusFirstInvalid(form);
    return;
  }
  const res = registerCustomer({
    ho_ten: document.getElementById('reg-name').value,
    email: emailInp.value,
    so_dien_thoai: document.getElementById('reg-phone').value,
    mat_khau: document.getElementById('reg-password').value,
  });
  if (!res.ok) {
    if (res.field === 'email') {
      emailInp.dataset.customErr = '1';
      setFieldError(emailInp, res.error);
      emailInp.focus();
    } else {
      showBanner(res.error, 'danger');
    }
    return;
  }
  showToast('Đăng ký thành công!', 'ok');
  redirectAfterAuth('CUSTOMER');
});

document.getElementById('demo-login-customer').addEventListener('click', () => {
  switchRoleDemo('CUSTOMER');
  showToast('Đã đăng nhập tài khoản Chị Lan (Khách hàng).', 'ok');
  redirectAfterAuth('CUSTOMER');
});

document.getElementById('demo-login-staff').addEventListener('click', () => {
  switchRoleDemo('STAFF');
  showToast('Đã đăng nhập tài khoản Anh Minh (NV03).', 'ok');
  redirectAfterAuth('STAFF');
});
