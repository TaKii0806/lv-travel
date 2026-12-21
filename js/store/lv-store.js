import { createSeedState, SCHEMA_VERSION, DEFAULT_APP_TIME } from './seed-data.js';
import { toOrderCode, calcAgeAtDate, dateDiffDays, normalizeVi, isValidEmail, isValidPhoneVN } from '../utils/format.js';

const STORAGE_KEY = 'lv_travel_state_v1';

function uid(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function getAppNowMsFromState(state) {
  if (state?.clock && Number.isFinite(state.clock.baseAppMs) && Number.isFinite(state.clock.baseRealMs)) {
    return state.clock.baseAppMs + Math.max(0, Date.now() - state.clock.baseRealMs);
  }
  return new Date(DEFAULT_APP_TIME).getTime();
}

function toLocalIsoDate(dateObj) {
  const yyyy = dateObj.getFullYear();
  const mm = String(dateObj.getMonth() + 1).padStart(2, '0');
  const dd = String(dateObj.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function readRaw() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.version !== SCHEMA_VERSION) return null;
    return parsed;
  } catch {
    return null;
  }
}

function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    return {
      ok: false,
      quotaExceeded: true,
      error: 'Bộ nhớ lưu trữ trình duyệt đã đầy. Vui lòng chọn tệp dung lượng nhỏ hơn hoặc giảm bớt số lượng ảnh/video đính kèm.',
    };
  }
  window.dispatchEvent(new CustomEvent('lv:state-change'));
  return { ok: true };
}

export function getState() {
  let state = readRaw();
  if (!state) {
    state = createSeedState();
    saveState(state);
    return state;
  }
  const sync = syncTimeDrivenStatesInternal(state);
  if (sync.changed > 0) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch { /* ignore quota error on background sync */ }
  }
  return state;
}

function syncTimeDrivenStatesInternal(state) {
  const nowMs = getAppNowMsFromState(state);
  const todayIso = toLocalIsoDate(new Date(nowMs));
  let changed = 0;
  let expired = 0;
  let started = 0;
  let completed = 0;

  // A. Đơn CHO_THANH_TOAN quá hạn 24h hoặc đợt khởi hành đã tới ngày đi
  for (const order of state.don_dat_tour) {
    const dot = state.dot_khoi_hanh.find((d) => d.id === order.dot_khoi_hanh_id);
    if (order.trang_thai === 'CHO_THANH_TOAN') {
      const deadline = new Date(order.han_thanh_toan).getTime();
      const overdue = !Number.isNaN(deadline) && deadline <= nowMs;
      const departed = dot && dot.ngay_di <= todayIso;
      if (overdue || departed) {
        order.trang_thai = 'DA_HUY';
        order.huy_ly_do = 'Quá hạn thanh toán 24 giờ';
        if (dot) {
          const seats = (order.so_nguoi_lon || 0) + (order.so_tre_em || 0) + (order.so_em_be || 0);
          dot.so_cho_con_trong = Math.min(dot.so_cho_toi_da, dot.so_cho_con_trong + seats);
          if (dot.trang_thai === 'HET_CHO' && dot.so_cho_con_trong > 0 && !dot.manual_full) {
            dot.trang_thai = 'MO_BAN';
          }
        }
        expired += 1;
        changed += 1;
      }
      continue;
    }

    if (!dot) continue;
    const hasReview = state.danh_gia.some((r) => r.don_id === order.id);

    // B. Vòng đời đơn đã thanh toán theo todayIso vs ngay_di / ngay_ve
    if (order.trang_thai === 'DA_THANH_TOAN') {
      if (todayIso > dot.ngay_ve) {
        order.trang_thai = 'HOAN_THANH';
        completed += 1;
        changed += 1;
      } else if (todayIso >= dot.ngay_di && todayIso <= dot.ngay_ve) {
        order.trang_thai = 'DANG_DIEN_RA';
        started += 1;
        changed += 1;
      }
    } else if (order.trang_thai === 'DANG_DIEN_RA') {
      if (todayIso > dot.ngay_ve) {
        order.trang_thai = 'HOAN_THANH';
        completed += 1;
        changed += 1;
      } else if (todayIso < dot.ngay_di) {
        order.trang_thai = 'DA_THANH_TOAN';
        changed += 1;
      }
    } else if (order.trang_thai === 'HOAN_THANH' && !hasReview) {
      if (todayIso < dot.ngay_di) {
        order.trang_thai = 'DA_THANH_TOAN';
        changed += 1;
      } else if (todayIso >= dot.ngay_di && todayIso <= dot.ngay_ve) {
        order.trang_thai = 'DANG_DIEN_RA';
        changed += 1;
      }
    }
  }

  // C. Trạng thái đợt khởi hành theo todayIso
  for (const dot of state.dot_khoi_hanh) {
    if (dot.ngay_di <= todayIso && dot.trang_thai !== 'DA_DONG') {
      dot.trang_thai = 'DA_DONG';
      changed += 1;
    } else if (dot.ngay_di > todayIso && dot.trang_thai === 'DA_DONG' && !dot.manual_closed) {
      dot.trang_thai = dot.manual_full || dot.so_cho_con_trong === 0 ? 'HET_CHO' : 'MO_BAN';
      changed += 1;
    }
  }

  return { changed, expired, started, completed };
}

/* ================= VIRTUAL SYSTEM CLOCK ================= */
export function getAppNowMs() {
  return getAppNowMsFromState(getState());
}

export function getAppNow() {
  return new Date(getAppNowMs());
}

export function getAppDateIso() {
  return toLocalIsoDate(getAppNow());
}

export function setAppTime(targetDateOrIso) {
  const state = getState();
  const targetMs = targetDateOrIso instanceof Date
    ? targetDateOrIso.getTime()
    : new Date(targetDateOrIso).getTime();
  if (Number.isNaN(targetMs)) {
    return { ok: false, error: 'Thời gian không hợp lệ.' };
  }
  state.clock = {
    baseAppMs: targetMs,
    baseRealMs: Date.now(),
  };
  const summary = syncTimeDrivenStatesInternal(state);
  saveState(state);
  window.dispatchEvent(new CustomEvent('lv:clock-change', { detail: { nowMs: targetMs, summary } }));
  return { ok: true, now: new Date(targetMs), summary };
}

export function shiftAppTime({ days = 0, hours = 0, minutes = 0 } = {}) {
  const state = getState();
  const delta = (days * 86400000) + (hours * 3600000) + (minutes * 60000);
  const targetMs = getAppNowMsFromState(state) + delta;
  return setAppTime(targetMs);
}

export function resetAppClock() {
  return setAppTime(DEFAULT_APP_TIME);
}

export function resetSeed() {
  const fresh = createSeedState();
  saveState(fresh);
  window.dispatchEvent(new CustomEvent('lv:clock-change', { detail: { nowMs: fresh.clock.baseAppMs, summary: { changed: 0, expired: 0, started: 0, completed: 0 } } }));
  return fresh;
}

/* ================= SESSION & AUTH ================= */
export function getSession() {
  const state = getState();
  const { role, userId } = state.session;
  if (role === 'CUSTOMER') {
    const user = state.khach_hang.find((u) => u.id === userId) || null;
    if (!user) return { role: 'GUEST', user: null };
    return { role: 'CUSTOMER', user };
  }
  if (role === 'STAFF') {
    const staff = state.nhan_vien.find((u) => u.id === userId) || null;
    if (!staff) return { role: 'GUEST', user: null };
    return { role: 'STAFF', user: staff };
  }
  return { role: 'GUEST', user: null };
}

export function switchRoleDemo(role) {
  const state = getState();
  if (role === 'CUSTOMER') {
    state.session = { role: 'CUSTOMER', userId: 'kh1' };
  } else if (role === 'STAFF') {
    state.session = { role: 'STAFF', userId: 'nv1' };
  } else {
    state.session = { role: 'GUEST', userId: null };
  }
  saveState(state);
  return getSession();
}

export function logout() {
  const state = getState();
  state.session = { role: 'GUEST', userId: null };
  saveState(state);
}

export function login(email, password) {
  const state = getState();
  const cleanEmail = String(email || '').trim().toLowerCase();
  const staff = state.nhan_vien.find((s) => s.email.toLowerCase() === cleanEmail);
  if (staff) {
    if (staff.mat_khau !== password) return { ok: false, error: 'Email hoặc mật khẩu chưa chính xác.' };
    state.session = { role: 'STAFF', userId: staff.id };
    saveState(state);
    return { ok: true, role: 'STAFF', user: staff };
  }
  const customer = state.khach_hang.find((c) => c.email.toLowerCase() === cleanEmail);
  if (!customer || customer.mat_khau !== password) {
    return { ok: false, error: 'Email hoặc mật khẩu chưa chính xác.' };
  }
  state.session = { role: 'CUSTOMER', userId: customer.id };
  saveState(state);
  return { ok: true, role: 'CUSTOMER', user: customer };
}

export function registerCustomer({ ho_ten, email, so_dien_thoai, mat_khau }) {
  const state = getState();
  const cleanEmail = String(email || '').trim().toLowerCase();
  // BB12: Email đăng nhập không trùng
  const dup =
    state.khach_hang.some((c) => c.email.toLowerCase() === cleanEmail) ||
    state.nhan_vien.some((s) => s.email.toLowerCase() === cleanEmail);
  if (dup) {
    return { ok: false, field: 'email', error: 'Email này đã được đăng ký trong hệ thống.' };
  }
  const newUser = {
    id: uid('kh'),
    ho_ten: String(ho_ten).trim(),
    email: cleanEmail,
    so_dien_thoai: String(so_dien_thoai).trim(),
    mat_khau: String(mat_khau),
  };
  state.khach_hang.push(newUser);
  state.session = { role: 'CUSTOMER', userId: newUser.id };
  saveState(state);
  return { ok: true, role: 'CUSTOMER', user: newUser };
}

/* ================= DEMO FLAGS ================= */
export function getDemoFlags() {
  return getState().demoFlags;
}

export function toggleDemoFlag(key, value) {
  const state = getState();
  state.demoFlags[key] = Boolean(value);
  saveState(state);
  return state.demoFlags;
}

/* ================= REVIEW STATS (Computed dynamically) ================= */
export function computeTourReviewStats(state, tourId) {
  const tour = state.tour.find((t) => t.id === tourId);
  const publicReviews = state.danh_gia.filter((r) => r.tour_id === tourId && r.trang_thai === 'CONG_KHAI');
  const dist = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  let sum = 0;
  let count = 0;

  let hdvSum = 0;
  let luuTruSum = 0;
  let anUongSum = 0;
  let lichTrinhSum = 0;
  let critCount = 0;

  const base = tour?.base_review_stats;
  if (base?.distribution) {
    for (const s of [5, 4, 3, 2, 1]) {
      const n = Number(base.distribution[s]) || 0;
      dist[s] += n;
      sum += s * n;
      count += n;
    }
    if (base.avgCriteria && count > 0) {
      hdvSum += (base.avgCriteria.hdv || 0) * count;
      luuTruSum += (base.avgCriteria.luu_tru || 0) * count;
      anUongSum += (base.avgCriteria.an_uong || 0) * count;
      lichTrinhSum += (base.avgCriteria.lich_trinh || 0) * count;
      critCount += count;
    }
  }

  for (const r of publicReviews) {
    const s = Math.max(1, Math.min(5, Number(r.so_sao) || 5));
    dist[s] += 1;
    sum += s;
    count += 1;

    hdvSum += Number(r.diem_huong_dan_vien) || s;
    luuTruSum += Number(r.diem_luu_tru) || s;
    anUongSum += Number(r.diem_an_uong) || s;
    lichTrinhSum += Number(r.diem_lich_trinh) || s;
    critCount += 1;
  }

  if (count === 0) {
    return {
      count: 0,
      avg: null,
      distribution: dist,
      criteria: null,
      publicReviews,
    };
  }

  return {
    count,
    avg: Math.round((sum / count) * 10) / 10,
    distribution: dist,
    criteria: {
      hdv: Math.round((hdvSum / critCount) * 10) / 10,
      luu_tru: Math.round((luuTruSum / critCount) * 10) / 10,
      an_uong: Math.round((anUongSum / critCount) * 10) / 10,
      lich_trinh: Math.round((lichTrinhSum / critCount) * 10) / 10,
    },
    publicReviews,
  };
}

export function getTourCover(state, tourId) {
  const media = state.tu_lieu.filter((m) => m.tour_id === tourId && m.loai === 'ANH');
  const cover = media.find((m) => m.la_anh_bia) || media[0];
  return cover?.duong_dan || 'assets/media/dn01-cover.webp';
}

export function getPendingReviewCount() {
  const state = getState();
  return state.danh_gia.filter((r) => r.trang_thai === 'CONG_KHAI' && !r.phan_hoi).length;
}

/* ================= UC01: SEARCH, FILTER, SORT ================= */
export function getDestinations() {
  return getState().diem_den;
}

export function getTourSummary(state, tour, preferredDate = '') {
  const dest = state.diem_den.find((d) => d.id === tour.diem_den_id);
  const stats = computeTourReviewStats(state, tour.id);
  const departures = state.dot_khoi_hanh
    .filter((d) => d.tour_id === tour.id && d.trang_thai !== 'DA_DONG')
    .sort((a, b) => a.ngay_di.localeCompare(b.ngay_di));

  let nearest = departures[0] || null;
  if (preferredDate && departures.length) {
    const within = departures
      .filter((d) => dateDiffDays(d.ngay_di, preferredDate) <= 7)
      .sort((a, b) => dateDiffDays(a.ngay_di, preferredDate) - dateDiffDays(b.ngay_di, preferredDate));
    nearest = within[0] || null;
  }

  const openDots = departures.filter((d) => d.trang_thai === 'MO_BAN' && d.so_cho_con_trong > 0);
  const pricePool = openDots.length ? openDots : departures;
  const minPrice = pricePool.length
    ? Math.min(...pricePool.map((d) => Number(d.gia_nguoi_lon) || Infinity))
    : null;

  return {
    ...tour,
    diem_den: dest,
    cover_url: getTourCover(state, tour.id),
    rating_avg: stats.avg,
    rating_count: stats.count,
    departures,
    preferred_date: preferredDate,
    open_departures_count: openDots.length,
    min_price: Number.isFinite(minPrice) ? minPrice : null,
    nearest_departure: nearest,
    any_open_departure: openDots.length > 0,
  };
}

export function searchTours({ q = '', date = '', maxPrice = null, days = [], types = [], vehicles = [], sort = 'nearest' } = {}) {
  const state = getState();
  const cleanQ = normalizeVi(q);
  const published = state.tour.filter((t) => t.trang_thai === 'DANG_HIEN_THI');

  let mapped = published.map((t) => getTourSummary(state, t, date));

  if (cleanQ) {
    mapped = mapped.filter((t) => {
      const hay = normalizeVi([t.ten, t.ma_tour, t.diem_den?.ten, t.diem_den?.tinh_thanh, t.loai_tour, t.diem_noi_bat]
        .filter(Boolean)
        .join(' '));
      return hay.includes(cleanQ);
    });
  }

  if (date) {
    mapped = mapped.filter((t) => Boolean(t.nearest_departure));
  }

  if (maxPrice !== null && Number(maxPrice) > 0) {
    const cap = Number(maxPrice);
    mapped = mapped.filter((t) => {
      const refDot = t.nearest_departure || t.departures[0];
      return refDot && refDot.gia_nguoi_lon <= cap;
    });
  }

  if (days.length > 0) {
    mapped = mapped.filter((t) =>
      days.some((bucket) => {
        if (bucket === '1-3') return t.so_ngay >= 1 && t.so_ngay <= 3;
        if (bucket === '4-5') return t.so_ngay >= 4 && t.so_ngay <= 5;
        if (bucket === '6+') return t.so_ngay >= 6;
        return false;
      }),
    );
  }

  if (types.length > 0) {
    mapped = mapped.filter((t) => types.includes(t.loai_tour));
  }

  if (vehicles.length > 0) {
    mapped = mapped.filter((t) => vehicles.includes(t.phuong_tien));
  }

  // Sắp xếp (S-2)
  mapped.sort((a, b) => {
    const dotA = a.nearest_departure || a.departures[0];
    const dotB = b.nearest_departure || b.departures[0];
    if (sort === 'price_asc') return (dotA?.gia_nguoi_lon || Infinity) - (dotB?.gia_nguoi_lon || Infinity);
    if (sort === 'price_desc') return (dotB?.gia_nguoi_lon || 0) - (dotA?.gia_nguoi_lon || 0);
    if (sort === 'rating_desc') return (b.rating_avg ?? -1) - (a.rating_avg ?? -1);
    return (dotA?.ngay_di || '9999').localeCompare(dotB?.ngay_di || '9999');
  });

  // Gợi ý ngoại lệ 3a: cùng điểm đến vào ngày khác hoặc tour nổi bật khác
  let suggestions = [];
  if (mapped.length === 0) {
    if (cleanQ) {
      suggestions = published
        .map((t) => getTourSummary(state, t, ''))
        .filter((t) => {
          const hay = normalizeVi(`${t.ten} ${t.diem_den?.ten || ''} ${t.diem_den?.tinh_thanh || ''}`);
          return hay.includes(cleanQ);
        });
    }
    if (suggestions.length === 0) {
      suggestions = published.slice(0, 3).map((t) => getTourSummary(state, t, ''));
    }
  }

  return { results: mapped, suggestions };
}

/* ================= UC02: TOUR DETAIL ================= */
export function getTourDetail(maOrId, { includeHidden = false } = {}) {
  const state = getState();
  const key = String(maOrId || '').trim().toLowerCase();
  const tour = state.tour.find((t) => t.id.toLowerCase() === key || t.ma_tour.toLowerCase() === key);
  if (!tour) return { found: false, reason: 'NOT_FOUND', tour: null, suggestions: getFeaturedTours(3) };
  if (!includeHidden && tour.trang_thai !== 'DANG_HIEN_THI') {
    return {
      found: false,
      reason: 'HIDDEN',
      tour,
      suggestions: state.tour
        .filter((t) => t.trang_thai === 'DANG_HIEN_THI' && t.id !== tour.id)
        .slice(0, 3)
        .map((t) => getTourSummary(state, t, '')),
    };
  }

  const dest = state.diem_den.find((d) => d.id === tour.diem_den_id);
  const staff = state.nhan_vien.find((n) => n.id === tour.nhan_vien_id);
  const media = state.tu_lieu
    .filter((m) => m.tour_id === tour.id)
    .sort((a, b) => Number(Boolean(b.la_anh_bia)) - Number(Boolean(a.la_anh_bia)));
  const itinerary = state.lich_trinh
    .filter((l) => l.tour_id === tour.id)
    .sort((a, b) => a.ngay_thu - b.ngay_thu)
    .map((day) => {
      const poiIds = state.lich_trinh_diem_tham_quan
        .filter((lk) => lk.lich_trinh_id === day.id)
        .map((lk) => lk.diem_tham_quan_id);
      const pois = poiIds
        .map((pid) => state.diem_tham_quan.find((p) => p.id === pid))
        .filter(Boolean);
      return { ...day, diem_tham_quan: pois };
    });
  const departures = state.dot_khoi_hanh
    .filter((d) => d.tour_id === tour.id)
    .sort((a, b) => a.ngay_di.localeCompare(b.ngay_di));
  const stats = computeTourReviewStats(state, tour.id);
  const reviews = stats.publicReviews
    .slice()
    .sort((a, b) => b.ngay_gui.localeCompare(a.ngay_gui))
    .map((r) => ({
      ...r,
      photos: state.anh_danh_gia.filter((p) => p.danh_gia_id === r.id).map((p) => p.duong_dan),
    }));

  return {
    found: true,
    tour: {
      ...tour,
      diem_den: dest,
      nhan_vien: staff,
      tu_lieu: media,
      lich_trinh: itinerary,
      dot_khoi_hanh: departures,
      review_stats: {
        count: stats.count,
        avg: stats.avg,
        distribution: stats.distribution,
        criteria: stats.criteria,
      },
      reviews,
      cover_url: getTourCover(state, tour.id),
    },
  };
}

export function getFeaturedTours(limit = 6) {
  const state = getState();
  return state.tour
    .filter((t) => t.trang_thai === 'DANG_HIEN_THI')
    .slice(0, limit)
    .map((t) => getTourSummary(state, t, ''));
}

export function getDepartureById(dotId) {
  const state = getState();
  const dot = state.dot_khoi_hanh.find((d) => d.id === dotId);
  if (!dot) return null;
  const tour = state.tour.find((t) => t.id === dot.tour_id);
  if (!tour) return null;
  return { dot, tour, cover_url: getTourCover(state, tour.id) };
}

/* ================= UC03: BOOKING & SIMULATED PAYMENT ================= */
export function createBooking({ dotId, soNguoiLon, soTreEm, soEmBe, contact, passengers, selectedSurcharges }) {
  const state = getState();
  if (state.session.role !== 'CUSTOMER' || !state.session.userId) {
    return {
      ok: false,
      code: 'AUTH_REQUIRED',
      error: state.session.role === 'GUEST'
        ? 'Vui lòng đăng nhập để tiếp tục sử dụng dịch vụ.'
        : 'Tài khoản hiện tại không có quyền thực hiện thao tác này.',
    };
  }
  const dot = state.dot_khoi_hanh.find((d) => d.id === dotId);
  if (!dot) return { ok: false, code: 'NOT_FOUND', error: 'Không tìm thấy đợt khởi hành.' };
  const todayIso = toLocalIsoDate(new Date(getAppNowMsFromState(state)));
  if (dot.ngay_di <= todayIso || dot.trang_thai === 'DA_DONG') {
    return { ok: false, code: 'CLOSED', error: 'Đợt khởi hành này đã đóng đăng ký.' };
  }
  const tour = state.tour.find((t) => t.id === dot.tour_id);
  if (!tour || tour.trang_thai !== 'DANG_HIEN_THI') {
    return { ok: false, code: 'HIDDEN', error: 'Tour hiện không còn mở bán.' };
  }

  const nl = Number(soNguoiLon) || 0;
  const te = Number(soTreEm) || 0;
  const eb = Number(soEmBe) || 0;
  const totalGuests = nl + te + eb;

  // BB06
  if (nl < 1) {
    return { ok: false, code: 'BB06', error: 'Cần ít nhất 1 người lớn đi cùng trẻ em hoặc em bé.' };
  }
  // Demo race condition (UC03 8a) — non-destructive so subsequent flows still have seats
  if (state.demoFlags.simulateSoldOutOnConfirm) {
    state.demoFlags.simulateSoldOutOnConfirm = false;
    saveState(state);
    return {
      ok: false,
      code: '8a',
      remaining: dot.so_cho_con_trong,
      error: 'Số chỗ vừa có biến động do giao dịch đồng thời khác! Đơn chưa được tạo — vui lòng kiểm tra lại số chỗ còn trống và xác nhận lại.',
    };
  }
  // Validate contact email & phone
  if (!isValidEmail(contact?.email)) {
    return { ok: false, code: '5a', error: 'Email liên hệ không đúng định dạng (vd: ten@example.com).' };
  }
  if (!isValidPhoneVN(contact?.so_dien_thoai)) {
    return { ok: false, code: '5a', error: 'Số điện thoại liên hệ không hợp lệ (cần gồm 9–11 chữ số).' };
  }
  // BB04 & UC03 3a
  if (dot.trang_thai !== 'MO_BAN' || totalGuests > dot.so_cho_con_trong) {
    return {
      ok: false,
      code: '3a',
      remaining: dot.so_cho_con_trong,
      error: `Số khách (${totalGuests}) vượt quá số chỗ còn trống (${dot.so_cho_con_trong} chỗ). Vui lòng điều chỉnh số lượng hoặc chọn đợt khác.`,
    };
  }
  // BB07
  if (!Array.isArray(passengers) || passengers.length !== totalGuests) {
    return { ok: false, code: 'BB07', error: `Vui lòng nhập đầy đủ thông tin cho ${totalGuests} hành khách.` };
  }
  // Kiểm tra tuổi phù hợp với đối tượng (5a)
  for (let i = 0; i < passengers.length; i += 1) {
    const p = passengers[i];
    if (!p.ho_ten?.trim() || !p.ngay_sinh || !p.so_giay_to?.trim()) {
      return { ok: false, code: '5a', error: `Hành khách #${i + 1} đang thiếu thông tin bắt buộc.` };
    }
    const age = calcAgeAtDate(p.ngay_sinh, dot.ngay_di);
    if (age === null || age < 0) {
      return { ok: false, code: '5a', error: `Ngày sinh của hành khách "${p.ho_ten}" không hợp lệ.` };
    }
    if (p.loai === 'NL' && age < 12) {
      return { ok: false, code: '5a', error: `Hành khách "${p.ho_ten}" (${age} tuổi) chưa đủ 12 tuổi cho nhóm Người lớn.` };
    }
    if (p.loai === 'TE' && (age < 2 || age >= 12)) {
      return { ok: false, code: '5a', error: `Hành khách "${p.ho_ten}" (${age} tuổi) không nằm trong nhóm Trẻ em (2–11 tuổi).` };
    }
    if (p.loai === 'EB' && age >= 2) {
      return { ok: false, code: '5a', error: `Hành khách "${p.ho_ten}" (${age} tuổi) phải dưới 2 tuổi cho nhóm Em bé.` };
    }
  }

  // Tính tổng tiền chốt cố định tại thời điểm đặt
  const surchargeList = (selectedSurcharges || []).map((s) => ({
    ten: s.ten,
    gia: Number(s.gia) || 0,
    so_luong: Math.max(1, Number(s.so_luong) || 1),
  }));
  const surchargeTotal = surchargeList.reduce((acc, s) => acc + s.gia * s.so_luong, 0);
  const tongTien = nl * dot.gia_nguoi_lon + te * dot.gia_tre_em + eb * dot.gia_em_be + surchargeTotal;

  const now = new Date(getAppNowMsFromState(state));
  const deadline = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const seq = state.nextOrderSeq++;
  const maDon = toOrderCode(now, seq);
  const donId = uid('o');

  const order = {
    id: donId,
    ma_don: maDon,
    ngay_dat: now.toISOString(),
    so_nguoi_lon: nl,
    so_tre_em: te,
    so_em_be: eb,
    phu_thu_da_chon: surchargeList,
    lien_he_email: contact?.email || '',
    lien_he_sdt: contact?.so_dien_thoai || '',
    tong_tien: tongTien,
    han_thanh_toan: deadline.toISOString(),
    trang_thai: 'CHO_THANH_TOAN',
    khach_hang_id: state.session.userId,
    dot_khoi_hanh_id: dot.id,
  };

  state.don_dat_tour.unshift(order);
  for (const p of passengers) {
    state.hanh_khach.push({
      id: uid('hk'),
      don_id: donId,
      ho_ten: p.ho_ten.trim(),
      ngay_sinh: p.ngay_sinh,
      so_giay_to: p.so_giay_to.trim(),
      loai: p.loai,
    });
  }

  // Trừ số chỗ ngay khi tạo đơn giữ chỗ 24h
  dot.so_cho_con_trong -= totalGuests;
  if (dot.so_cho_con_trong === 0) dot.trang_thai = 'HET_CHO';

  saveState(state);
  return { ok: true, order };
}

export function payOrder(donId, hinhThuc) {
  const state = getState();
  const order = state.don_dat_tour.find((o) => o.id === donId || o.ma_don === donId);
  if (!order) return { ok: false, error: 'Không tìm thấy đơn đặt tour.' };
  if (state.session.role === 'CUSTOMER' && order.khach_hang_id !== state.session.userId) {
    return { ok: false, error: 'Tài khoản hiện tại không có quyền thực hiện thao tác này.' };
  }
  if (order.trang_thai !== 'CHO_THANH_TOAN') {
    return { ok: false, error: `Đơn đang ở trạng thái "${order.trang_thai}", không thể thanh toán.` };
  }
  const payment = {
    id: uid('tt'),
    don_id: order.id,
    hinh_thuc: hinhThuc === 'Văn phòng' || hinhThuc === 'Thanh toán tại văn phòng' ? 'Thanh toán tại văn phòng' : 'Chuyển khoản',
    so_tien: order.tong_tien,
    thoi_diem: new Date(getAppNowMsFromState(state)).toISOString(),
  };
  // BB08: đơn DA_THANH_TOAN phải có bản ghi ThanhToan
  state.thanh_toan.push(payment);
  order.trang_thai = 'DA_THANH_TOAN';
  syncTimeDrivenStatesInternal(state);
  saveState(state);
  return { ok: true, order, payment };
}

export function getOrderDetail(orderId) {
  const state = getState();
  const order = state.don_dat_tour.find((o) => o.id === orderId || o.ma_don === orderId);
  if (!order) return null;
  if (state.session.role === 'CUSTOMER' && order.khach_hang_id !== state.session.userId) {
    return null;
  }
  const dot = state.dot_khoi_hanh.find((d) => d.id === order.dot_khoi_hanh_id);
  const tour = dot ? state.tour.find((t) => t.id === dot.tour_id) : null;
  const passengers = state.hanh_khach.filter((h) => h.don_id === order.id);
  const payment = state.thanh_toan.find((p) => p.don_id === order.id) || null;
  const review = state.danh_gia.find((r) => r.don_id === order.id) || null;
  const reviewPhotos = review ? state.anh_danh_gia.filter((a) => a.danh_gia_id === review.id).map((a) => a.duong_dan) : [];
  return {
    ...order,
    dot,
    tour,
    cover_url: tour ? getTourCover(state, tour.id) : '',
    passengers,
    payment,
    review: review ? { ...review, photos: reviewPhotos } : null,
  };
}

export function getMyOrders() {
  const state = getState();
  if (state.session.role !== 'CUSTOMER') return [];
  return state.don_dat_tour
    .filter((o) => o.khach_hang_id === state.session.userId)
    .sort((a, b) => b.ngay_dat.localeCompare(a.ngay_dat))
    .map((o) => getOrderDetail(o.id))
    .filter(Boolean);
}

/* ================= UC04: REVIEWS & MODERATION ================= */
export function submitReview({ donId, soSao, diemHdv, diemLuuTru, diemAnUong, diemLichTrinh, nhanXet, photos = [] }) {
  const state = getState();
  const order = state.don_dat_tour.find((o) => o.id === donId);
  if (!order) return { ok: false, error: 'Không tìm thấy đơn đặt tour.' };
  if (state.session.role === 'CUSTOMER' && order.khach_hang_id !== state.session.userId) {
    return { ok: false, error: 'Tài khoản hiện tại không có quyền thực hiện thao tác này.' };
  }
  // BB11
  if (order.trang_thai !== 'HOAN_THANH') {
    return { ok: false, code: '3a', error: 'Chỉ có thể đánh giá chuyến đi đã hoàn thành.' };
  }
  if (state.danh_gia.some((r) => r.don_id === order.id)) {
    return { ok: false, code: '3a', error: 'Đơn đặt tour này đã được đánh giá trước đó (mỗi đơn tối đa 1 đánh giá).' };
  }
  // BB09
  const scores = [soSao, diemHdv, diemLuuTru, diemAnUong, diemLichTrinh].map(Number);
  if (scores.some((s) => Number.isNaN(s) || s < 1 || s > 5)) {
    return { ok: false, code: '5a', error: 'Vui lòng chọn đầy đủ số sao (1–5) cho điểm tổng thể và 4 tiêu chí.' };
  }
  // BB10
  const text = String(nhanXet || '').trim();
  if (text.length < 20) {
    return { ok: false, code: '5a', error: `Nhận xét phải có ít nhất 20 ký tự (hiện có ${text.length} ký tự).` };
  }
  if (photos.length > 5) {
    return { ok: false, code: '5a', error: 'Chỉ được đính kèm tối đa 5 ảnh thực tế.' };
  }

  const dot = state.dot_khoi_hanh.find((d) => d.id === order.dot_khoi_hanh_id);
  const kh = state.khach_hang.find((c) => c.id === order.khach_hang_id);
  const reviewId = uid('dg');
  const review = {
    id: reviewId,
    don_id: order.id,
    tour_id: dot?.tour_id || '',
    ten_khach: kh?.ho_ten || 'Khách hàng LV Travel',
    so_sao: scores[0],
    diem_huong_dan_vien: scores[1],
    diem_luu_tru: scores[2],
    diem_an_uong: scores[3],
    diem_lich_trinh: scores[4],
    nhan_xet: text,
    ngay_gui: new Date(getAppNowMsFromState(state)).toISOString(),
    phan_hoi: '',
    trang_thai: 'CONG_KHAI',
    ly_do_an: '',
    nguoi_phan_hoi_id: null,
    nguoi_an_id: null,
  };
  state.danh_gia.unshift(review);
  for (const dataUrl of photos) {
    state.anh_danh_gia.push({ id: uid('adg'), danh_gia_id: reviewId, duong_dan: dataUrl });
  }
  const saved = saveState(state);
  if (!saved.ok) return saved;
  return { ok: true, review };
}

export function getAllReviewsForAdmin() {
  const state = getState();
  return state.danh_gia
    .slice()
    .sort((a, b) => b.ngay_gui.localeCompare(a.ngay_gui))
    .map((r) => {
      const tour = state.tour.find((t) => t.id === r.tour_id);
      const order = state.don_dat_tour.find((o) => o.id === r.don_id);
      const photos = state.anh_danh_gia.filter((a) => a.danh_gia_id === r.id).map((a) => a.duong_dan);
      const replier = r.nguoi_phan_hoi_id ? state.nhan_vien.find((n) => n.id === r.nguoi_phan_hoi_id) : null;
      const hider = r.nguoi_an_id ? state.nhan_vien.find((n) => n.id === r.nguoi_an_id) : null;
      return { ...r, tour, order, photos, replier, hider };
    });
}

export function replyReview(reviewId, content) {
  const state = getState();
  if (state.session.role !== 'STAFF') {
    return {
      ok: false,
      error: state.session.role === 'GUEST'
        ? 'Vui lòng đăng nhập để tiếp tục sử dụng dịch vụ.'
        : 'Tài khoản hiện tại không có quyền thực hiện thao tác này.',
    };
  }
  const rev = state.danh_gia.find((r) => r.id === reviewId);
  if (!rev) return { ok: false, error: 'Không tìm thấy đánh giá.' };
  const text = String(content || '').trim();
  if (!text) return { ok: false, error: 'Vui lòng nhập nội dung phản hồi.' };
  rev.phan_hoi = text;
  rev.nguoi_phan_hoi_id = state.session.userId;
  saveState(state);
  return { ok: true, review: rev };
}

export function hideReview(reviewId, reason) {
  const state = getState();
  if (state.session.role !== 'STAFF') {
    return {
      ok: false,
      error: state.session.role === 'GUEST'
        ? 'Vui lòng đăng nhập để tiếp tục sử dụng dịch vụ.'
        : 'Tài khoản hiện tại không có quyền thực hiện thao tác này.',
    };
  }
  const rev = state.danh_gia.find((r) => r.id === reviewId);
  if (!rev) return { ok: false, error: 'Không tìm thấy đánh giá.' };
  const text = String(reason || '').trim();
  if (!text) return { ok: false, error: 'Vui lòng nhập lý do ẩn đánh giá vi phạm.' };
  rev.trang_thai = 'DA_AN';
  rev.ly_do_an = text;
  rev.nguoi_an_id = state.session.userId;
  saveState(state);
  return { ok: true, review: rev };
}

const DEFAULT_COORDS_BY_NAME = [
  ['đà lạt', [11.9404, 108.4583]],
  ['lâm đồng', [11.9404, 108.4583]],
  ['ninh bình', [20.2506, 105.9745]],
  ['quy nhơn', [13.782, 109.2197]],
  ['bình định', [13.782, 109.2197]],
  ['huế', [16.4637, 107.5909]],
  ['thừa thiên', [16.4637, 107.5909]],
  ['hội an', [15.8801, 108.338]],
  ['quảng nam', [15.5394, 108.0191]],
  ['hà giang', [22.8026, 104.9784]],
  ['mộc châu', [20.8449, 104.6401]],
  ['sơn la', [21.3256, 103.9188]],
  ['côn đảo', [8.6833, 106.6]],
  ['cần thơ', [10.0452, 105.7469]],
  ['vũng tàu', [10.346, 107.0843]],
  ['phan thiết', [10.9289, 108.1021]],
  ['mũi né', [10.9333, 108.2833]],
  ['bình thuận', [10.9289, 108.1021]],
  ['tam đảo', [21.4567, 105.6433]],
  ['cát bà', [20.7278, 107.0482]],
  ['hải phòng', [20.8449, 106.6881]],
  ['lý sơn', [15.3833, 109.1167]],
  ['hà nội', [21.0285, 105.8542]],
  ['tp.hcm', [10.7769, 106.7009]],
  ['hồ chí minh', [10.7769, 106.7009]],
  ['đà nẵng', [16.0544, 108.2022]],
  ['sa pa', [22.3364, 103.8438]],
  ['lào cai', [22.4856, 103.9707]],
  ['phú quốc', [10.227, 103.9571]],
  ['kiên giang', [10.0125, 105.0809]],
  ['hạ long', [20.9599, 107.0425]],
  ['quảng ninh', [21.0064, 107.2925]],
  ['nha trang', [12.2388, 109.1967]],
  ['khánh hòa', [12.2388, 109.1967]],
  ['buôn ma thuột', [12.6667, 108.05]],
  ['tây nguyên', [13.9833, 108.0]],
  ['phú yên', [13.0955, 109.2995]],
];

function inferCoordsForDestination(dest) {
  const hay = `${dest?.ten || ''} ${dest?.tinh_thanh || ''}`.toLowerCase();
  for (const [key, coords] of DEFAULT_COORDS_BY_NAME) {
    if (hay.includes(key)) return coords;
  }
  return [16.0544, 108.2022];
}

export function addDestination({ ten, tinh_thanh, image } = {}) {
  const state = getState();
  if (state.session.role !== 'STAFF') {
    return {
      ok: false,
      error: state.session.role === 'GUEST'
        ? 'Vui lòng đăng nhập để tiếp tục sử dụng dịch vụ.'
        : 'Tài khoản hiện tại không có quyền thực hiện thao tác này.',
    };
  }
  const cleanTen = String(ten || '').trim();
  const cleanTinh = String(tinh_thanh || '').trim();
  if (!cleanTen) return { ok: false, error: 'Vui lòng nhập tên địa điểm.' };
  if (!cleanTinh) return { ok: false, error: 'Vui lòng nhập tỉnh hoặc thành phố.' };
  const dup = state.diem_den.find((d) => d.ten.toLowerCase() === cleanTen.toLowerCase());
  if (dup) {
    return { ok: false, error: `Địa điểm "${cleanTen}" đã có trong danh sách.` };
  }
  const destination = {
    id: uid('dd'),
    ten: cleanTen,
    tinh_thanh: cleanTinh,
    image: image || 'assets/media/dn01-cover.webp',
  };
  state.diem_den.push(destination);
  saveState(state);
  return { ok: true, destination };
}

export function addPoi({ ten, diem_den_id, vi_do, kinh_do } = {}) {
  const state = getState();
  if (state.session.role !== 'STAFF') {
    return {
      ok: false,
      error: state.session.role === 'GUEST'
        ? 'Vui lòng đăng nhập để tiếp tục sử dụng dịch vụ.'
        : 'Tài khoản hiện tại không có quyền thực hiện thao tác này.',
    };
  }
  const cleanTen = String(ten || '').trim();
  if (!cleanTen) return { ok: false, error: 'Vui lòng nhập tên điểm tham quan.' };
  const dest = state.diem_den.find((d) => d.id === diem_den_id);
  if (!dest) return { ok: false, error: 'Vui lòng chọn địa điểm hợp lệ trước khi thêm điểm tham quan.' };

  let lat;
  let lng;
  const hasLat = vi_do !== '' && vi_do !== null && vi_do !== undefined;
  const hasLng = kinh_do !== '' && kinh_do !== null && kinh_do !== undefined;
  if (hasLat || hasLng) {
    lat = Number(vi_do);
    lng = Number(kinh_do);
    if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lng) || lng < -180 || lng > 180) {
      return { ok: false, error: 'Tọa độ không hợp lệ (vĩ độ -90..90, kinh độ -180..180).' };
    }
  } else {
    const [baseLat, baseLng] = inferCoordsForDestination(dest);
    const sameDestCount = state.diem_tham_quan.filter((p) => p.diem_den_id === dest.id).length;
    lat = Math.round((baseLat + (sameDestCount * 0.014) - 0.01) * 10000) / 10000;
    lng = Math.round((baseLng + (sameDestCount * 0.018) - 0.01) * 10000) / 10000;
  }

  const poi = {
    id: uid('p'),
    ten: cleanTen,
    diem_den_id: dest.id,
    vi_do: lat,
    kinh_do: lng,
  };
  state.diem_tham_quan.push(poi);
  saveState(state);
  return { ok: true, poi };
}

/* ================= UC05: ADMIN TOUR MANAGEMENT ================= */
export function getAllPois() {
  return getState().diem_tham_quan;
}

export function getAllToursForAdmin() {
  const state = getState();
  return state.tour
    .slice()
    .sort((a, b) => b.thoi_diem_cap_nhat.localeCompare(a.thoi_diem_cap_nhat))
    .map((t) => {
      const dest = state.diem_den.find((d) => d.id === t.diem_den_id);
      const departures = state.dot_khoi_hanh.filter((d) => d.tour_id === t.id);
      const openDots = departures.filter((d) => d.trang_thai === 'MO_BAN' && d.so_cho_con_trong > 0).length;
      const orderCount = state.don_dat_tour.filter((o) =>
        departures.some((d) => d.id === o.dot_khoi_hanh_id),
      ).length;
      const stats = computeTourReviewStats(state, t.id);
      return {
        ...t,
        diem_den: dest,
        cover_url: getTourCover(state, t.id),
        total_departures: departures.length,
        open_departures: openDots,
        order_count: orderCount,
        rating_avg: stats.avg,
        rating_count: stats.count,
      };
    });
}

export function evaluatePublishChecklist(payload) {
  const soNgay = Number(payload.so_ngay) || 0;
  const soDem = Number(payload.so_dem);
  const basicOk =
    Boolean(payload.ma_tour?.trim()) &&
    Boolean(payload.ten?.trim()) &&
    Boolean(payload.diem_den_id) &&
    Boolean(payload.loai_tour) &&
    Boolean(payload.diem_khoi_hanh?.trim()) &&
    Boolean(payload.phuong_tien) &&
    soNgay >= 1 &&
    !Number.isNaN(soDem) &&
    soDem >= 0 &&
    soDem <= soNgay;

  const itinerary = Array.isArray(payload.lich_trinh) ? payload.lich_trinh : [];
  const itineraryOk =
    soNgay >= 1 &&
    itinerary.length >= soNgay &&
    itinerary.every((l) => l.tieu_de?.trim() && l.hoat_dong?.trim());

  const media = Array.isArray(payload.tu_lieu) ? payload.tu_lieu : [];
  const images = media.filter((m) => m.loai === 'ANH');
  const hasCover = images.some((m) => m.la_anh_bia);
  const mediaOk = images.length >= 3 && hasCover;

  const dots = Array.isArray(payload.dot_khoi_hanh) ? payload.dot_khoi_hanh : [];
  const hasPricing = dots.some(
    (d) => Number(d.gia_nguoi_lon) > 0 && Number(d.gia_tre_em) >= 0 && Number(d.gia_em_be) >= 0,
  );
  const hasOpenDot = dots.some((d) => d.trang_thai === 'MO_BAN' && Number(d.so_cho_toi_da) > 0 && d.ngay_di && d.ngay_ve >= d.ngay_di);

  const servicesOk =
    (payload.dich_vu_bao_gom || []).filter((s) => String(s).trim()).length > 0 &&
    (payload.dich_vu_khong_bao_gom || []).filter((s) => String(s).trim()).length > 0;

  const policyOk = (payload.chinh_sach_huy || []).filter((c) => c.moc?.trim() && c.phi?.trim()).length > 0;

  const items = [
    { key: 'basic', label: 'Đủ thông tin chung hợp lệ', ok: basicOk },
    { key: 'itinerary', label: `Lịch trình đủ ${soNgay || '?'} ngày (có tiêu đề & hoạt động)`, ok: itineraryOk },
    { key: 'media', label: `Tối thiểu 3 ảnh & có 1 ảnh bìa (hiện ${images.length} ảnh)`, ok: mediaOk },
    { key: 'pricing', label: 'Bảng giá đầy đủ theo 3 đối tượng', ok: hasPricing },
    { key: 'services', label: 'Dịch vụ bao gồm & không bao gồm', ok: servicesOk },
    { key: 'policy', label: 'Chính sách hủy theo từng mốc thời gian', ok: policyOk },
    { key: 'departure', label: 'Ít nhất 1 đợt khởi hành đang mở bán', ok: hasOpenDot },
  ];

  return {
    ready: items.every((i) => i.ok),
    missing: items.filter((i) => !i.ok),
    items,
  };
}

export function saveTour(payload, { publish = false } = {}) {
  const state = getState();
  if (state.session.role !== 'STAFF') {
    return {
      ok: false,
      error: state.session.role === 'GUEST'
        ? 'Vui lòng đăng nhập để tiếp tục sử dụng dịch vụ.'
        : 'Tài khoản hiện tại không có quyền thực hiện thao tác này.',
    };
  }

  const maTour = String(payload.ma_tour || '').trim().toUpperCase();
  if (!maTour) return { ok: false, field: 'ma_tour', error: 'Vui lòng nhập mã tour.' };

  const dup = state.tour.find((t) => t.ma_tour.toUpperCase() === maTour && t.id !== payload.id);
  if (dup) {
    return { ok: false, field: 'ma_tour', error: `Mã tour "${maTour}" đã tồn tại trong hệ thống.` };
  }

  const soNgay = Number(payload.so_ngay) || 1;
  const soDem = Number(payload.so_dem);
  if (soNgay < 1 || Number.isNaN(soDem) || soDem < 0 || soDem > soNgay) {
    return { ok: false, field: 'so_dem', error: 'Số ngày phải >= 1 và số đêm không được lớn hơn số ngày.' };
  }

  // Kiểm tra các đợt khởi hành (BB04, BB05, S-3.1a)
  for (const dot of payload.dot_khoi_hanh || []) {
    if (!dot.ngay_di || !dot.ngay_ve || dot.ngay_ve < dot.ngay_di) {
      return { ok: false, error: `Đợt khởi hành ${dot.ngay_di || ''} có ngày về trước ngày đi.` };
    }
    const maxSeats = Number(dot.so_cho_toi_da) || 0;
    if (maxSeats <= 0) return { ok: false, error: 'Số chỗ tối đa của đợt khởi hành phải lớn hơn 0.' };
    if (dot.id) {
      const existing = state.dot_khoi_hanh.find((d) => d.id === dot.id);
      if (existing) {
        const booked = existing.so_cho_toi_da - existing.so_cho_con_trong;
        if (maxSeats < booked) {
          return {
            ok: false,
            code: 'S-3.1a',
            error: `Không thể giảm số chỗ tối đa xuống ${maxSeats}: đợt ${dot.ngay_di} hiện đã có ${booked} chỗ được đặt.`,
          };
        }
      }
    }
  }

  const checklist = evaluatePublishChecklist({ ...payload, ma_tour: maTour });
  let nextStatus = 'NHAP';
  let blockedPublish = false;
  if (publish) {
    if (checklist.ready) {
      nextStatus = 'DANG_HIEN_THI';
    } else {
      nextStatus = 'NHAP';
      blockedPublish = true;
    }
  } else {
    nextStatus = 'NHAP';
  }

  const isNew = !payload.id;
  const tourId = isNew ? uid('t') : payload.id;
  const existingTour = !isNew ? state.tour.find((t) => t.id === tourId) : null;

  const tourRecord = {
    id: tourId,
    ma_tour: maTour,
    ten: String(payload.ten || '').trim(),
    loai_tour: payload.loai_tour || 'Văn hóa',
    so_ngay: soNgay,
    so_dem: soDem,
    diem_khoi_hanh: String(payload.diem_khoi_hanh || 'Hà Nội').trim(),
    phuong_tien: payload.phuong_tien || 'Máy bay',
    diem_noi_bat: String(payload.diem_noi_bat || '').trim(),
    mo_ta_tong_quan: String(payload.mo_ta_tong_quan ?? existingTour?.mo_ta_tong_quan ?? '').trim(),
    luu_y: Array.isArray(payload.luu_y)
      ? payload.luu_y.map((s) => String(s).trim()).filter(Boolean)
      : (existingTour?.luu_y || []),
    dich_vu_bao_gom: (payload.dich_vu_bao_gom || []).map((s) => String(s).trim()).filter(Boolean),
    dich_vu_khong_bao_gom: (payload.dich_vu_khong_bao_gom || []).map((s) => String(s).trim()).filter(Boolean),
    phu_thu: (payload.phu_thu || []).filter((p) => p.ten?.trim()).map((p) => ({
      id: p.id || uid('pt'),
      ten: p.ten.trim(),
      gia: Number(p.gia) || 0,
    })),
    chinh_sach_huy: (payload.chinh_sach_huy || []).filter((c) => c.moc?.trim()).map((c) => ({
      moc: c.moc.trim(),
      phi: String(c.phi || '').trim(),
      ghi_chu: String(c.ghi_chu || '').trim(),
    })),
    trang_thai: nextStatus,
    thoi_diem_cap_nhat: new Date(getAppNowMsFromState(state)).toISOString(),
    diem_den_id: payload.diem_den_id || 'dd1',
    nhan_vien_id: existingTour?.nhan_vien_id || state.session.userId,
    base_review_stats: existingTour?.base_review_stats || null,
  };

  if (existingTour) {
    Object.assign(existingTour, tourRecord);
  } else {
    state.tour.unshift(tourRecord);
  }

  // Ghi lại lịch trình + liên kết điểm tham quan
  const oldDayIds = state.lich_trinh.filter((l) => l.tour_id === tourId).map((l) => l.id);
  state.lich_trinh = state.lich_trinh.filter((l) => l.tour_id !== tourId);
  state.lich_trinh_diem_tham_quan = state.lich_trinh_diem_tham_quan.filter(
    (lk) => !oldDayIds.includes(lk.lich_trinh_id),
  );
  (payload.lich_trinh || []).forEach((day, idx) => {
    const dayId = uid('l');
    state.lich_trinh.push({
      id: dayId,
      tour_id: tourId,
      ngay_thu: idx + 1,
      tieu_de: String(day.tieu_de || `Ngày ${idx + 1}`).trim(),
      hoat_dong: String(day.hoat_dong || '').trim(),
      bua_an: String(day.bua_an || '').trim(),
      noi_luu_tru: String(day.noi_luu_tru || '').trim(),
    });
    for (const pid of day.diem_tham_quan_ids || []) {
      state.lich_trinh_diem_tham_quan.push({ lich_trinh_id: dayId, diem_tham_quan_id: pid });
    }
  });

  // Ghi lại tư liệu
  state.tu_lieu = state.tu_lieu.filter((m) => m.tour_id !== tourId);
  (payload.tu_lieu || []).forEach((m) => {
    state.tu_lieu.push({
      id: uid('tl'),
      tour_id: tourId,
      loai: m.loai === 'VIDEO' ? 'VIDEO' : 'ANH',
      duong_dan: m.duong_dan,
      poster: m.poster || '',
      captions: m.captions || '',
      chu_thich: String(m.chu_thich || '').trim(),
      la_anh_bia: Boolean(m.la_anh_bia),
    });
  });

  // Ghi lại đợt khởi hành (giữ nguyên số chỗ đã đặt của đợt cũ để bảo vệ đơn đã tạo!)
  const incomingIds = new Set((payload.dot_khoi_hanh || []).map((d) => d.id).filter(Boolean));
  const removableOld = state.dot_khoi_hanh.filter((d) => d.tour_id === tourId && !incomingIds.has(d.id));
  const protectedIds = new Set();
  for (const oldDot of removableOld) {
    const hasOrder = state.don_dat_tour.some((o) => o.dot_khoi_hanh_id === oldDot.id);
    if (hasOrder) protectedIds.add(oldDot.id);
  }
  state.dot_khoi_hanh = state.dot_khoi_hanh.filter(
    (d) => d.tour_id !== tourId || incomingIds.has(d.id) || protectedIds.has(d.id),
  );

  for (const dot of payload.dot_khoi_hanh || []) {
    const existingDot = dot.id ? state.dot_khoi_hanh.find((d) => d.id === dot.id) : null;
    if (existingDot) {
      const booked = existingDot.so_cho_toi_da - existingDot.so_cho_con_trong;
      const newMax = Number(dot.so_cho_toi_da) || booked;
      existingDot.ngay_di = dot.ngay_di;
      existingDot.ngay_ve = dot.ngay_ve;
      existingDot.gia_nguoi_lon = Number(dot.gia_nguoi_lon) || 0;
      existingDot.gia_tre_em = Number(dot.gia_tre_em) || 0;
      existingDot.gia_em_be = Number(dot.gia_em_be) || 0;
      existingDot.so_cho_toi_da = newMax;
      existingDot.so_cho_con_trong = Math.max(0, newMax - booked);
      if (dot.trang_thai === 'DA_DONG') {
        existingDot.trang_thai = 'DA_DONG';
        existingDot.manual_closed = true;
        existingDot.manual_full = false;
      } else if (dot.trang_thai === 'HET_CHO' || existingDot.so_cho_con_trong === 0) {
        existingDot.trang_thai = 'HET_CHO';
        existingDot.manual_full = dot.trang_thai === 'HET_CHO';
        existingDot.manual_closed = false;
      } else {
        existingDot.trang_thai = 'MO_BAN';
        existingDot.manual_full = false;
        existingDot.manual_closed = false;
      }
    } else {
      const maxSeats = Number(dot.so_cho_toi_da) || 20;
      const isClosed = dot.trang_thai === 'DA_DONG';
      const isFull = dot.trang_thai === 'HET_CHO';
      state.dot_khoi_hanh.push({
        id: uid('d'),
        tour_id: tourId,
        ngay_di: dot.ngay_di,
        ngay_ve: dot.ngay_ve,
        gia_nguoi_lon: Number(dot.gia_nguoi_lon) || 0,
        gia_tre_em: Number(dot.gia_tre_em) || 0,
        gia_em_be: Number(dot.gia_em_be) || 0,
        so_cho_toi_da: maxSeats,
        so_cho_con_trong: maxSeats,
        trang_thai: isClosed ? 'DA_DONG' : isFull ? 'HET_CHO' : 'MO_BAN',
        manual_closed: isClosed,
        manual_full: isFull,
      });
    }
  }

  const saved = saveState(state);
  if (!saved.ok) return saved;
  return {
    ok: !blockedPublish,
    blockedPublish,
    checklist,
    tour: tourRecord,
    error: blockedPublish
      ? 'Tour còn thiếu nội dung bắt buộc nên đã được lưu ở trạng thái "Nháp".'
      : null,
  };
}

export function setTourStatus(tourId, newStatus) {
  const state = getState();
  const tour = state.tour.find((t) => t.id === tourId);
  if (!tour) return { ok: false, error: 'Không tìm thấy tour.' };
  if (newStatus === 'DANG_HIEN_THI') {
    const detail = getTourDetail(tourId, { includeHidden: true });
    if (detail.found) {
      const check = evaluatePublishChecklist({
        ...detail.tour,
        lich_trinh: detail.tour.lich_trinh.map((l) => ({
          ...l,
          diem_tham_quan_ids: l.diem_tham_quan.map((p) => p.id),
        })),
      });
      if (!check.ready) {
        return {
          ok: false,
          missing: check.missing,
          error: 'Tour chưa đủ điều kiện bắt buộc để công khai. Vui lòng mở trình biên soạn để bổ sung.',
        };
      }
    }
  }
  tour.trang_thai = newStatus;
  tour.thoi_diem_cap_nhat = new Date(getAppNowMsFromState(state)).toISOString();
  saveState(state);
  return { ok: true, tour };
}

export function deleteTour(tourId) {
  const state = getState();
  const tour = state.tour.find((t) => t.id === tourId);
  if (!tour) return { ok: false, error: 'Không tìm thấy tour.' };
  const dotIds = state.dot_khoi_hanh.filter((d) => d.tour_id === tourId).map((d) => d.id);
  const hasOrders = state.don_dat_tour.some((o) => dotIds.includes(o.dot_khoi_hanh_id));
  if (hasOrders) {
    return {
      ok: false,
      code: 'S-4.1a',
      error: `Tour "${tour.ma_tour} – ${tour.ten}" đã có đơn đặt nên không thể xóa vĩnh viễn. Bạn chỉ có thể chuyển sang trạng thái "Đã ẩn".`,
    };
  }
  const dayIds = state.lich_trinh.filter((l) => l.tour_id === tourId).map((l) => l.id);
  state.lich_trinh = state.lich_trinh.filter((l) => l.tour_id !== tourId);
  state.lich_trinh_diem_tham_quan = state.lich_trinh_diem_tham_quan.filter(
    (lk) => !dayIds.includes(lk.lich_trinh_id),
  );
  state.tu_lieu = state.tu_lieu.filter((m) => m.tour_id !== tourId);
  state.dot_khoi_hanh = state.dot_khoi_hanh.filter((d) => d.tour_id !== tourId);
  state.tour = state.tour.filter((t) => t.id !== tourId);
  saveState(state);
  return { ok: true };
}

export function getTourDeparturesForAdmin(tourId) {
  const state = getState();
  return state.dot_khoi_hanh
    .filter((d) => d.tour_id === tourId)
    .sort((a, b) => a.ngay_di.localeCompare(b.ngay_di))
    .map((d) => {
      const orderCount = state.don_dat_tour.filter((o) => o.dot_khoi_hanh_id === d.id).length;
      const bookedSeats = Math.max(0, (Number(d.so_cho_toi_da) || 0) - (Number(d.so_cho_con_trong) || 0));
      return { ...d, order_count: orderCount, booked_seats: bookedSeats };
    });
}

export function addDepartureToTour(tourId, payload = {}) {
  const state = getState();
  if (state.session.role !== 'STAFF') {
    return {
      ok: false,
      error: state.session.role === 'GUEST'
        ? 'Vui lòng đăng nhập để tiếp tục sử dụng dịch vụ.'
        : 'Tài khoản hiện tại không có quyền thực hiện thao tác này.',
    };
  }
  const tour = state.tour.find((t) => t.id === tourId);
  if (!tour) return { ok: false, error: 'Không tìm thấy tour để thêm đợt khởi hành.' };

  const ngayDi = String(payload.ngay_di || '').trim();
  const ngayVe = String(payload.ngay_ve || '').trim();
  if (!ngayDi || !ngayVe) {
    return { ok: false, error: 'Vui lòng nhập đầy đủ ngày khởi hành và ngày kết thúc.' };
  }
  if (ngayVe < ngayDi) {
    return { ok: false, error: 'Ngày kết thúc không được trước ngày khởi hành.' };
  }
  const dupDate = state.dot_khoi_hanh.some((d) => d.tour_id === tour.id && d.ngay_di === ngayDi);
  if (dupDate) {
    return { ok: false, error: `Tour "${tour.ma_tour}" đã có đợt khởi hành ngày ${ngayDi}.` };
  }

  const giaNguoiLon = Number(payload.gia_nguoi_lon);
  const giaTreEm = Number(payload.gia_tre_em);
  const giaEmBe = Number(payload.gia_em_be);
  if (!Number.isFinite(giaNguoiLon) || giaNguoiLon <= 0) {
    return { ok: false, error: 'Giá người lớn phải lớn hơn 0đ.' };
  }
  if (!Number.isFinite(giaTreEm) || giaTreEm < 0 || !Number.isFinite(giaEmBe) || giaEmBe < 0) {
    return { ok: false, error: 'Giá trẻ em và em bé không được âm.' };
  }

  const maxSeats = Number(payload.so_cho_toi_da);
  if (!Number.isFinite(maxSeats) || maxSeats < 1) {
    return { ok: false, error: 'Số chỗ tối đa phải lớn hơn 0.' };
  }

  const requestedStatus = payload.trang_thai || 'MO_BAN';
  const isClosed = requestedStatus === 'DA_DONG';
  const isFull = requestedStatus === 'HET_CHO';

  const newDot = {
    id: uid('d'),
    tour_id: tour.id,
    ngay_di: ngayDi,
    ngay_ve: ngayVe,
    gia_nguoi_lon: Math.round(giaNguoiLon),
    gia_tre_em: Math.round(giaTreEm),
    gia_em_be: Math.round(giaEmBe),
    so_cho_toi_da: Math.round(maxSeats),
    so_cho_con_trong: isFull ? 0 : Math.round(maxSeats),
    trang_thai: isClosed ? 'DA_DONG' : isFull ? 'HET_CHO' : 'MO_BAN',
    manual_closed: isClosed,
    manual_full: isFull,
  };

  state.dot_khoi_hanh.push(newDot);
  syncTimeDrivenStatesInternal(state);
  tour.thoi_diem_cap_nhat = new Date(getAppNowMsFromState(state)).toISOString();

  const saved = saveState(state);
  if (!saved.ok) return saved;
  return { ok: true, departure: newDot, tour };
}

export function deleteDepartureFromTour(dotId) {
  const state = getState();
  if (state.session.role !== 'STAFF') {
    return {
      ok: false,
      error: state.session.role === 'GUEST'
        ? 'Vui lòng đăng nhập để tiếp tục sử dụng dịch vụ.'
        : 'Tài khoản hiện tại không có quyền thực hiện thao tác này.',
    };
  }
  const dot = state.dot_khoi_hanh.find((d) => d.id === dotId);
  if (!dot) return { ok: false, error: 'Không tìm thấy đợt khởi hành.' };
  const hasOrders = state.don_dat_tour.some((o) => o.dot_khoi_hanh_id === dot.id);
  if (hasOrders) {
    return { ok: false, error: 'Đợt khởi hành này đã có đơn đặt nên không thể xóa.' };
  }
  const tour = state.tour.find((t) => t.id === dot.tour_id);
  state.dot_khoi_hanh = state.dot_khoi_hanh.filter((d) => d.id !== dot.id);
  if (tour) tour.thoi_diem_cap_nhat = new Date(getAppNowMsFromState(state)).toISOString();
  const saved = saveState(state);
  if (!saved.ok) return saved;
  return { ok: true, tourId: dot.tour_id };
}
