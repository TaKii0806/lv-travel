export function formatVND(amount) {
  const num = Number(amount) || 0;
  return `${new Intl.NumberFormat('vi-VN').format(Math.round(num))}đ`;
}

export function formatDateVN(isoDate) {
  if (!isoDate) return '';
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(isoDate));
  if (!m) return String(isoDate);
  return `${m[3]}/${m[2]}/${m[1]}`;
}

export function formatDateTimeVN(isoDateTime) {
  if (!isoDateTime) return '';
  const d = new Date(isoDateTime);
  if (Number.isNaN(d.getTime())) return String(isoDateTime);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const mo = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${hh}:${mm} ngày ${dd}/${mo}/${yyyy}`;
}

export function formatCountdown(isoTarget, nowMs = Date.now()) {
  const target = new Date(isoTarget).getTime();
  const diff = Math.max(0, target - nowMs);
  const totalSec = Math.floor(diff / 1000);
  const hrs = String(Math.floor(totalSec / 3600)).padStart(2, '0');
  const mins = String(Math.floor((totalSec % 3600) / 60)).padStart(2, '0');
  const secs = String(totalSec % 60).padStart(2, '0');
  return { expired: diff <= 0, label: `${hrs}:${mins}:${secs}`, remainingMs: diff };
}

export function calcAgeAtDate(birthDateIso, refDateIso) {
  if (!birthDateIso || !refDateIso) return null;
  const b = new Date(`${birthDateIso}T00:00:00`);
  const r = new Date(`${refDateIso}T00:00:00`);
  if (Number.isNaN(b.getTime()) || Number.isNaN(r.getTime())) return null;
  let age = r.getFullYear() - b.getFullYear();
  const m = r.getMonth() - b.getMonth();
  if (m < 0 || (m === 0 && r.getDate() < b.getDate())) age -= 1;
  return age;
}

export function addDaysIso(isoDate, days) {
  const d = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(d.getTime())) return isoDate;
  d.setDate(d.getDate() + days);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function dateDiffDays(isoA, isoB) {
  const a = new Date(`${isoA}T00:00:00`).getTime();
  const b = new Date(`${isoB}T00:00:00`).getTime();
  return Math.round(Math.abs(a - b) / 86400000);
}

export function toOrderCode(dateObj = new Date(), seq = 158) {
  const yy = String(dateObj.getFullYear()).slice(-2);
  const mm = String(dateObj.getMonth() + 1).padStart(2, '0');
  const dd = String(dateObj.getDate()).padStart(2, '0');
  const num = String(seq).padStart(4, '0');
  return `LV-${yy}${mm}${dd}-${num}`;
}

export function resolveRootPrefix() {
  const path = window.location.pathname.replaceAll('\\', '/');
  return path.includes('/admin/') ? '../' : '';
}

export function assetUrl(relPath) {
  if (!relPath) return '';
  if (/^(https?:|data:|blob:)/i.test(relPath)) return relPath;
  const clean = relPath.replace(/^(\.\/|\.\.\/)+/, '');
  return `${resolveRootPrefix()}${clean}`;
}

export function normalizeVi(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email || '').trim());
}

export function isValidPhoneVN(phone) {
  const digits = String(phone || '').replace(/[\s.-]/g, '');
  return /^(0|\+84)[0-9]{8,10}$/.test(digits) || /^[0-9]{9,11}$/.test(digits);
}
