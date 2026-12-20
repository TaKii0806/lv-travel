import { mountShell } from '../components/shell.js';
import {
  getSession,
  getDepartureById,
  getTourDetail,
  createBooking,
  payOrder,
  getOrderDetail,
  getAppNowMs,
} from '../store/lv-store.js';
import { el, clear, icon, badge } from '../utils/dom.js';
import { formatVND, formatDateVN, formatDateTimeVN, formatCountdown, assetUrl, calcAgeAtDate, isValidEmail, isValidPhoneVN } from '../utils/format.js';
import { showToast } from '../components/toast.js';

mountShell();

const root = document.getElementById('booking-root');
const params = new URLSearchParams(window.location.search);
let dotId = params.get('dotId') || '';
const resumeOrderId = params.get('orderId') || '';

let state = {
  step: resumeOrderId ? 4 : 1,
  soNL: 2,
  soTE: 1,
  soEB: 0,
  contactEmail: '',
  contactPhone: '',
  passengers: [],
  selectedSurchargeIds: new Set(),
  agreeTerms: false,
  errorMsg: '',
  createdOrderId: resumeOrderId || null,
  paymentMethod: 'Chuyển khoản',
};

let countdownTimer = null;

function stopCountdown() {
  if (countdownTimer) {
    clearInterval(countdownTimer);
    countdownTimer = null;
  }
}

function syncPassengerSlots(customer) {
  const desired = [];
  for (let i = 0; i < state.soNL; i += 1) desired.push({ loai: 'NL', label: `Người lớn ${i + 1} (≥ 12 tuổi)` });
  for (let i = 0; i < state.soTE; i += 1) desired.push({ loai: 'TE', label: `Trẻ em ${i + 1} (2–11 tuổi)` });
  for (let i = 0; i < state.soEB; i += 1) desired.push({ loai: 'EB', label: `Em bé ${i + 1} (< 2 tuổi)` });

  const next = [];
  for (let i = 0; i < desired.length; i += 1) {
    const existing = state.passengers[i];
    if (existing && existing.loai === desired[i].loai) {
      next.push({ ...existing, label: desired[i].label });
    } else if (i === 0 && desired[i].loai === 'NL' && customer) {
      next.push({
        loai: 'NL',
        label: desired[i].label,
        ho_ten: customer.ho_ten || '',
        ngay_sinh: '',
        so_giay_to: '',
      });
    } else {
      next.push({
        loai: desired[i].loai,
        label: desired[i].label,
        ho_ten: '',
        ngay_sinh: '',
        so_giay_to: '',
      });
    }
  }
  state.passengers = next;
}

function renderAuthGate(session) {
  clear(root);
  const ret = encodeURIComponent(window.location.href);
  const isGuest = session.role === 'GUEST';
  const heading = isGuest
    ? 'Vui lòng đăng nhập để tiếp tục sử dụng dịch vụ'
    : 'Tài khoản hiện tại không có quyền truy cập dịch vụ này';
  const actions = isGuest
    ? [
        el('a', { href: `auth.html?returnUrl=${ret}`, className: 'btn btn-primary btn-lg', text: 'Đăng nhập' }),
        el('a', { href: `auth.html?tab=register&returnUrl=${ret}`, className: 'btn btn-outline btn-lg', text: 'Đăng ký' }),
        el('a', { href: 'tours.html', className: 'btn btn-ghost btn-lg', text: 'Quay lại' }),
      ]
    : [
        el('a', { href: `auth.html?returnUrl=${ret}`, className: 'btn btn-primary btn-lg', text: 'Chuyển tài khoản' }),
        el('a', { href: 'index.html', className: 'btn btn-outline btn-lg', text: 'Về trang chủ' }),
      ];
  root.append(
    el('div', { className: 'card card-pad', style: { 'max-inline-size': '38rem', 'margin-inline': 'auto', 'text-align': 'center', display: 'grid', gap: 'var(--space-4)' } }, [
      el('div', { style: { display: 'grid', 'place-items': 'center', color: 'var(--color-primary)' } }, icon('shield', '2.5rem')),
      el('h2', { text: heading }),
      el('div', { className: 'flex flex-wrap gap-3', style: { 'justify-content': 'center' } }, actions),
    ]),
  );
}

function buildProgress() {
  const steps = [
    [1, 'Số lượng khách'],
    [2, 'Hành khách & phụ thu'],
    [3, 'Rà soát chi phí'],
    [4, 'Thanh toán'],
  ];
  return el('nav', { 'aria-label': 'Tiến trình đặt tour' }, [
    el('ol', { className: 'progress-steps' },
      steps.map(([num, title]) => {
        const cls = state.step === num ? '' : state.step > num ? 'is-done' : '';
        return el('li', {
          className: `progress-step ${cls}`,
          'aria-current': state.step === num ? 'step' : null,
        }, [
          el('span', { className: 'progress-step-num' }, state.step > num ? icon('check', '0.9em') : String(num)),
          el('span', { text: title }),
        ]);
      }),
    ),
  ]);
}

function buildSummaryCard(tour, dot, coverUrl) {
  const surcharges = (tour.phu_thu || []).filter((p) => state.selectedSurchargeIds.has(p.id));
  const nlTotal = state.soNL * dot.gia_nguoi_lon;
  const teTotal = state.soTE * dot.gia_tre_em;
  const ebTotal = state.soEB * dot.gia_em_be;
  const surTotal = surcharges.reduce((acc, s) => acc + s.gia, 0);
  const grandTotal = nlTotal + teTotal + ebTotal + surTotal;

  const rows = [
    el('tr', {}, [
      el('td', { text: `Người lớn × ${state.soNL}` }),
      el('td', { text: formatVND(nlTotal) }),
    ]),
  ];
  if (state.soTE > 0) {
    rows.push(el('tr', {}, [el('td', { text: `Trẻ em × ${state.soTE}` }), el('td', { text: formatVND(teTotal) })]));
  }
  if (state.soEB > 0) {
    rows.push(el('tr', {}, [el('td', { text: `Em bé × ${state.soEB}` }), el('td', { text: formatVND(ebTotal) })]));
  }
  for (const s of surcharges) {
    rows.push(el('tr', {}, [el('td', { text: `Phụ thu: ${s.ten}` }), el('td', { text: formatVND(s.gia) })]));
  }
  rows.push(el('tr', { className: 'total-row' }, [el('td', { text: 'Tổng cộng' }), el('td', { text: formatVND(grandTotal) })]));

  return el('aside', { className: 'summary-card is-sticky', 'aria-label': 'Tóm tắt chi phí minh bạch' }, [
    el('div', { className: 'flex gap-3 items-center' }, [
      el('img', {
        src: assetUrl(coverUrl),
        alt: tour.ten,
        width: '96',
        height: '60',
        style: { 'inline-size': '5.5rem', 'aspect-ratio': '16 / 10', 'object-fit': 'cover', 'border-radius': '8px', flex: 'none' },
      }),
      el('div', {}, [
        el('span', { className: 'badge badge-info', text: tour.ma_tour }),
        el('h2', { style: { 'font-size': '0.98rem', 'margin-block-start': '0.25rem' }, text: tour.ten }),
      ]),
    ]),
    el('div', { className: 'text-xs text-muted', style: { display: 'grid', gap: '0.25rem', 'padding-block': '0.5rem', 'border-block': '1px solid var(--border-default)' } }, [
      el('span', { className: 'tabular-nums', text: `Khởi hành: ${formatDateVN(dot.ngay_di)} – ${formatDateVN(dot.ngay_ve)}` }),
      el('span', { text: `Số chỗ còn trống: ${dot.so_cho_con_trong}/${dot.so_cho_toi_da} chỗ` }),
    ]),
    el('table', { className: 'cost-table' }, [el('tbody', {}, rows)]),
    el('p', { className: 'text-xs text-muted', text: 'Tổng tiền chỉ gồm đúng các khoản đã công bố trên trang chi tiết tour. Không phát sinh phụ phí ẩn.' }),
  ]);
}

function renderStep4Order(orderId) {
  stopCountdown();
  clear(root);
  const order = getOrderDetail(orderId);
  if (!order) {
    root.append(
      el('div', { className: 'empty-state' }, [
        el('strong', { text: 'Không tìm thấy đơn đặt tour hoặc bạn không có quyền xem đơn này.' }),
        el('div', { className: 'flex flex-wrap gap-3', style: { 'justify-content': 'center' } }, [
          el('a', { href: 'my-trips.html', className: 'btn btn-primary', text: 'Về Chuyến đi của tôi' }),
          el('a', { href: 'tours.html', className: 'btn btn-outline', text: 'Tìm tour' }),
        ]),
      ]),
    );
    return;
  }

  const isPending = order.trang_thai === 'CHO_THANH_TOAN';
  const isPaid = order.trang_thai === 'DA_THANH_TOAN';
  const isOngoing = order.trang_thai === 'DANG_DIEN_RA';
  const isCompleted = order.trang_thai === 'HOAN_THANH';
  const isCancelled = order.trang_thai === 'DA_HUY';

  const statusBadge = isPaid
    ? badge('Đã thanh toán', 'ok', 'check')
    : isOngoing
      ? badge('Đang diễn ra', 'info', 'plane')
      : isCancelled
        ? badge('Đã hủy (Quá hạn 24h)', 'danger', 'x')
        : isCompleted
          ? badge('Hoàn thành', 'verified', 'shield')
          : badge('Chờ thanh toán (giữ chỗ 24h)', 'warn', 'clock');

  const countdownEl = el('strong', { className: 'tabular-nums', text: '--:--:--' });
  const updateTimer = () => {
    const cd = formatCountdown(order.han_thanh_toan, getAppNowMs());
    countdownEl.textContent = cd.label;
    if (cd.expired && order.trang_thai === 'CHO_THANH_TOAN') {
      stopCountdown();
      renderStep4Order(order.id);
    }
  };
  if (isPending) {
    updateTimer();
    countdownTimer = setInterval(updateTimer, 1000);
  }

  const mainCard = el('div', { className: 'card card-pad', style: { display: 'grid', gap: 'var(--space-4)' } }, [
    el('div', { className: 'flex flex-wrap items-center justify-between gap-2' }, [
      el('div', {}, [
        el('span', { className: 'text-xs text-muted', text: 'Mã đơn đặt tour' }),
        el('h2', { className: 'tabular-nums', text: order.ma_don }),
      ]),
      statusBadge,
    ]),
    isPending
      ? el('div', { className: 'banner banner-warn' }, [
          icon('clock', '1.2em'),
          el('div', {}, [
            el('strong', { text: 'Đang giữ chỗ trong 24 giờ! ' }),
            `Số chỗ đã được trừ tạm thời. Hạn thanh toán: ${formatDateTimeVN(order.han_thanh_toan)} · Còn lại: `,
            countdownEl,
          ]),
        ])
      : isPaid
        ? el('div', { className: 'banner banner-ok' }, [
            icon('check', '1.2em'),
            el('div', {}, [
              el('strong', { text: 'Thanh toán đã được xác nhận! ' }),
              `Hình thức: ${order.payment?.hinh_thuc || 'Chuyển khoản'} · Số tiền: ${formatVND(order.tong_tien)}. Chỗ đã được giữ chính thức.`,
            ]),
          ])
        : isOngoing
          ? el('div', { className: 'banner banner-info' }, [
              icon('plane', '1.2em'),
              el('span', { text: 'Chuyến đi của bạn đang diễn ra. Chúc quý khách có hành trình trọn vẹn!' }),
            ])
          : isCompleted
            ? el('div', { className: 'banner banner-ok' }, [
                icon('shield', '1.2em'),
                el('span', { text: 'Chuyến đi đã hoàn thành. Bạn có thể gửi đánh giá tại mục Chuyến đi của tôi.' }),
              ])
            : isCancelled
              ? el('div', { className: 'banner banner-danger' }, [
                  icon('x', '1.2em'),
                  el('span', { text: 'Đơn đã tự động hủy do quá hạn thanh toán 24 giờ. Số chỗ đã được hoàn lại cho đợt khởi hành.' }),
                ])
              : null,
    el('div', { className: 'text-sm', style: { display: 'grid', gap: '0.35rem' } }, [
      el('p', {}, [el('strong', { text: 'Tour: ' }), `${order.tour?.ma_tour || ''} — ${order.tour?.ten || ''}`]),
      el('p', { className: 'tabular-nums' }, [el('strong', { text: 'Đợt khởi hành: ' }), `${formatDateVN(order.dot?.ngay_di)} – ${formatDateVN(order.dot?.ngay_ve)}`]),
      el('p', { className: 'tabular-nums' }, [el('strong', { text: 'Số khách: ' }), `${order.so_nguoi_lon} Người lớn, ${order.so_tre_em} Trẻ em, ${order.so_em_be} Em bé`]),
      el('p', { className: 'tabular-nums' }, [el('strong', { text: 'Tổng tiền đã chốt: ' }), el('strong', { className: 'text-accent', text: formatVND(order.tong_tien) })]),
    ]),
  ]);

  if (isPending) {
    const bankDetail = el('div', { className: 'bank-box' }, [
      el('strong', { text: 'Thông tin chuyển khoản ngân hàng' }),
      el('p', {}, ['Ngân hàng: ', el('strong', { text: 'Vietcombank — CN Hà Nội' })]),
      el('p', { className: 'tabular-nums' }, ['Số tài khoản: ', el('strong', { text: '1026 8888 9999' })]),
      el('p', {}, ['Chủ tài khoản: ', el('strong', { text: 'CONG TY TNHH DU LICH LV TRAVEL' })]),
      el('p', { className: 'tabular-nums' }, ['Số tiền: ', el('strong', { className: 'text-accent', text: formatVND(order.tong_tien) })]),
      el('div', { className: 'flex flex-wrap items-center gap-2' }, [
        el('span', {}, ['Nội dung chuyển khoản: ', el('strong', { className: 'tabular-nums text-primary', text: order.ma_don })]),
        el('button', {
          type: 'button',
          className: 'btn btn-secondary btn-sm',
          onClick: () => {
            navigator.clipboard?.writeText(order.ma_don).catch(() => {});
            showToast(`Đã sao chép mã đơn ${order.ma_don}`, 'ok');
          },
        }, [icon('copy', '0.95em'), 'Sao chép mã đơn']),
      ]),
    ]);

    const officeDetail = el('div', { className: 'bank-box' }, [
      el('strong', { text: 'Thanh toán trực tiếp tại văn phòng LV Travel' }),
      el('p', { text: 'Địa chỉ: Số 1 Đại Cồ Việt, Hai Bà Trưng, Hà Nội' }),
      el('p', { text: 'Giờ làm việc: 08:00 – 18:00 (Thứ 2 – Chủ nhật)' }),
      el('p', {}, ['Vui lòng đọc mã đơn ', el('strong', { className: 'tabular-nums text-primary', text: order.ma_don }), ' trước khi hết hạn giữ chỗ.']),
    ]);

    const payInfoBox = el('div', {}, [state.paymentMethod === 'Chuyển khoản' ? bankDetail : officeDetail]);

    mainCard.append(
      el('fieldset', { style: { border: '0', display: 'grid', gap: 'var(--space-3)' } }, [
        el('legend', { className: 'font-bold mb-2', text: 'Chọn hình thức thanh toán' }),
        el('label', { className: 'radio-card' }, [
          el('input', {
            type: 'radio',
            name: 'payMethod',
            value: 'Chuyển khoản',
            checked: state.paymentMethod === 'Chuyển khoản',
            onChange: () => { state.paymentMethod = 'Chuyển khoản'; renderStep4Order(order.id); },
          }),
          el('div', {}, [
            el('strong', { text: 'Chuyển khoản ngân hàng' }),
            el('p', { className: 'text-xs text-muted', text: 'Cung cấp STK và nội dung chuyển khoản là mã đơn.' }),
          ]),
        ]),
        el('label', { className: 'radio-card' }, [
          el('input', {
            type: 'radio',
            name: 'payMethod',
            value: 'Thanh toán tại văn phòng',
            checked: state.paymentMethod === 'Thanh toán tại văn phòng',
            onChange: () => { state.paymentMethod = 'Thanh toán tại văn phòng'; renderStep4Order(order.id); },
          }),
          el('div', {}, [
            el('strong', { text: 'Thanh toán tại văn phòng' }),
            el('p', { className: 'text-xs text-muted', text: 'Thanh toán tiền mặt/POS tại quầy trong vòng 24 giờ.' }),
          ]),
        ]),
      ]),
      payInfoBox,
      el('div', { className: 'flex flex-wrap gap-3' }, [
        el('button', {
          type: 'button',
          className: 'btn btn-accent btn-lg',
          text: `Tôi đã hoàn tất thanh toán (${formatVND(order.tong_tien)})`,
          onClick: () => {
            const res = payOrder(order.id, state.paymentMethod);
            if (!res.ok) { showToast(res.error, 'danger'); return; }
            showToast(`Thanh toán thành công đơn ${order.ma_don}!`, 'ok');
            renderStep4Order(order.id);
          },
        }),
        el('a', { href: 'my-trips.html', className: 'btn btn-outline btn-lg', text: 'Thanh toán sau (về Chuyến đi của tôi)' }),
      ]),
    );
  } else {
    mainCard.append(
      el('div', { className: 'flex flex-wrap gap-3' }, [
        el('a', { href: 'my-trips.html', className: 'btn btn-primary', text: 'Xem Chuyến đi của tôi' }),
        el('a', { href: 'tours.html', className: 'btn btn-outline', text: 'Tiếp tục tìm tour' }),
      ]),
    );
  }

  root.append(buildProgress(), mainCard);
}

function render() {
  stopCountdown();
  const session = getSession();
  if (session.role !== 'CUSTOMER') {
    renderAuthGate(session);
    return;
  }

  if (state.step === 4 && state.createdOrderId) {
    renderStep4Order(state.createdOrderId);
    return;
  }

  if (!dotId) dotId = 'd1';
  const found = getDepartureById(dotId);
  if (!found) {
    clear(root);
    root.append(
      el('div', { className: 'banner banner-warn', text: 'Không tìm thấy đợt khởi hành. Vui lòng chọn lại từ trang chi tiết tour.' }),
      el('a', { href: 'tours.html', className: 'btn btn-primary mt-4', text: 'Về danh sách tour' }),
    );
    return;
  }

  const { dot, tour, cover_url } = found;
  if (dot.trang_thai === 'DA_DONG') {
    clear(root);
    root.append(
      buildProgress(),
      el('div', { className: 'empty-state' }, [
        el('strong', { text: 'Đợt khởi hành này đã đóng đăng ký hoặc đã khởi hành.' }),
        el('p', { text: `Tour "${tour.ma_tour} – ${tour.ten}" (đợt ${formatDateVN(dot.ngay_di)} – ${formatDateVN(dot.ngay_ve)}) hiện không thể đặt mới.` }),
        el('div', { className: 'flex flex-wrap gap-3', style: { 'justify-content': 'center' } }, [
          el('a', { href: `tour-detail.html?ma=${encodeURIComponent(tour.ma_tour)}#departures`, className: 'btn btn-primary', text: 'Chọn đợt khởi hành khác' }),
          el('a', { href: 'tours.html', className: 'btn btn-outline', text: 'Tìm tour khác' }),
        ]),
      ]),
    );
    return;
  }
  const tourFull = getTourDetail(tour.id).tour;
  const allDots = (tourFull?.dot_khoi_hanh || []).filter((d) => d.trang_thai === 'MO_BAN' && d.so_cho_con_trong > 0);

  if (!state.contactEmail) state.contactEmail = session.user.email || '';
  if (!state.contactPhone) state.contactPhone = session.user.so_dien_thoai || '';
  syncPassengerSlots(session.user);

  const totalGuests = state.soNL + state.soTE + state.soEB;
  const exceedsSeats = totalGuests > dot.so_cho_con_trong || dot.trang_thai !== 'MO_BAN';

  clear(root);
  root.append(buildProgress());

  const errorBanner = state.errorMsg
    ? el('div', { className: 'banner banner-danger mb-4', role: 'alert' }, [icon('alert', '1.15em'), el('span', { text: state.errorMsg })])
    : null;

  const leftCol = el('div', { className: 'card card-pad', style: { display: 'grid', gap: 'var(--space-5)' } });
  if (errorBanner) leftCol.appendChild(errorBanner);

  // STEP 1: Guests & departure
  if (state.step === 1) {
    const stepper = (key, title, desc, price, minVal = 0) =>
      el('div', { className: 'stepper-row' }, [
        el('div', {}, [
          el('strong', { text: title }),
          el('p', { className: 'text-xs text-muted', text: `${desc} · ${formatVND(price)}/khách` }),
        ]),
        el('div', { className: 'stepper-ctrl' }, [
          el('button', {
            type: 'button',
            className: 'stepper-btn',
            'aria-label': `Giảm số ${title}`,
            disabled: state[key] <= minVal,
            onClick: () => { state[key] = Math.max(minVal, state[key] - 1); state.errorMsg = ''; render(); },
          }, '−'),
          el('span', { className: 'stepper-val', text: String(state[key]) }),
          el('button', {
            type: 'button',
            className: 'stepper-btn',
            'aria-label': `Tăng số ${title}`,
            onClick: () => { state[key] += 1; state.errorMsg = ''; render(); },
          }, '+'),
        ]),
      ]);

    const dotSelect = el('select', {
      id: 'booking-dot-select',
      onChange: (e) => {
        dotId = e.target.value;
        state.errorMsg = '';
        render();
      },
    }, (tourFull?.dot_khoi_hanh || []).filter((d) => d.trang_thai !== 'DA_DONG').map((d) =>
      el('option', {
        value: d.id,
        selected: d.id === dot.id,
        text: `${formatDateVN(d.ngay_di)} – ${formatDateVN(d.ngay_ve)} (${d.so_cho_con_trong > 0 && d.trang_thai === 'MO_BAN' ? `còn ${d.so_cho_con_trong} chỗ` : 'Hết chỗ'})`,
      }),
    ));

    leftCol.append(
      el('h2', { tabindex: '-1', id: 'step-heading', text: 'Bước 1: Chọn đợt khởi hành & số lượng khách' }),
      el('div', { className: 'field' }, [
        el('label', { for: 'booking-dot-select', text: 'Đợt khởi hành' }),
        dotSelect,
      ]),
      el('div', { style: { display: 'grid', gap: 'var(--space-3)' } }, [
        stepper('soNL', 'Người lớn', 'Từ 12 tuổi trở lên (tối thiểu 1 người lớn)', dot.gia_nguoi_lon, 1),
        stepper('soTE', 'Trẻ em', 'Từ 2 đến 11 tuổi', dot.gia_tre_em, 0),
        stepper('soEB', 'Em bé', 'Dưới 2 tuổi', dot.gia_em_be, 0),
      ]),
      exceedsSeats
        ? el('div', { className: 'banner banner-danger', role: 'alert' }, [
            icon('alert', '1.2em'),
            el('div', {}, [
              el('strong', { text: 'Không đủ chỗ trống: ' }),
              `Bạn đang chọn ${totalGuests} khách nhưng đợt này chỉ còn ${dot.so_cho_con_trong} chỗ. Hãy giảm số lượng hoặc chọn đợt khởi hành khác.`,
            ]),
          ])
        : el('div', { className: 'banner banner-ok' }, [
            icon('check', '1.15em'),
            el('span', { text: `Tổng ${totalGuests} khách — Đợt còn ${dot.so_cho_con_trong} chỗ, đủ điều kiện đặt chỗ.` }),
          ]),
      el('div', { className: 'flex justify-between gap-3' }, [
        el('a', { href: `tour-detail.html?ma=${encodeURIComponent(tour.ma_tour)}`, className: 'btn btn-secondary', text: '← Về chi tiết tour' }),
        el('button', {
          type: 'button',
          className: 'btn btn-primary btn-lg',
          text: 'Tiếp tục: Nhập thông tin hành khách →',
          onClick: () => {
            if (exceedsSeats) {
              state.errorMsg = `Số khách (${totalGuests}) vượt quá số chỗ còn trống (${dot.so_cho_con_trong} chỗ).`;
              render();
              return;
            }
            if (state.soNL < 1) {
              state.errorMsg = 'Cần ít nhất 1 người lớn.';
              render();
              return;
            }
            state.errorMsg = '';
            state.step = 2;
            render();
            document.getElementById('step-heading')?.focus();
          },
        }),
      ]),
    );
  }

  // STEP 2: Contact, passengers (BB07), surcharges
  if (state.step === 2) {
    const contactBox = el('fieldset', { className: 'field-group-box', style: { display: 'grid', gap: 'var(--space-4)' } }, [
      el('legend', { text: 'Thông tin người liên hệ' }),
      el('div', { className: 'form-grid-2' }, [
        el('div', { className: 'field' }, [
          el('label', { for: 'contact-email', text: 'Email nhận xác nhận' }),
          el('input', {
            type: 'email', id: 'contact-email', value: state.contactEmail, required: true,
            onInput: (e) => { state.contactEmail = e.target.value; },
          }),
        ]),
        el('div', { className: 'field' }, [
          el('label', { for: 'contact-phone', text: 'Số điện thoại liên hệ' }),
          el('input', {
            type: 'text', inputmode: 'numeric', id: 'contact-phone', value: state.contactPhone, required: true,
            onInput: (e) => { state.contactPhone = e.target.value; },
          }),
        ]),
      ]),
    ]);

    const passengerFields = state.passengers.map((p, idx) =>
      el('fieldset', { className: 'field-group-box', style: { display: 'grid', gap: 'var(--space-3)' } }, [
        el('legend', { text: `Hành khách ${idx + 1} — ${p.label}` }),
        el('div', { className: 'form-grid-3' }, [
          el('div', { className: 'field' }, [
            el('label', { for: `p-name-${idx}`, text: 'Họ và tên *' }),
            el('input', {
              type: 'text', id: `p-name-${idx}`, value: p.ho_ten, required: true,
              placeholder: 'vd: Trần Văn Nam',
              onInput: (e) => { state.passengers[idx].ho_ten = e.target.value; },
            }),
          ]),
          el('div', { className: 'field' }, [
            el('label', { for: `p-dob-${idx}`, text: 'Ngày sinh *' }),
            el('input', {
              type: 'date', id: `p-dob-${idx}`, value: p.ngay_sinh, required: true,
              onChange: (e) => { state.passengers[idx].ngay_sinh = e.target.value; },
            }),
          ]),
          el('div', { className: 'field' }, [
            el('label', { for: `p-id-${idx}`, text: 'CCCD / Giấy khai sinh *' }),
            el('input', {
              type: 'text', id: `p-id-${idx}`, value: p.so_giay_to, required: true,
              placeholder: p.loai === 'NL' ? 'vd: 001088012345' : 'vd: GKS 0123/2017',
              onInput: (e) => { state.passengers[idx].so_giay_to = e.target.value; },
            }),
          ]),
        ]),
      ]),
    );

    const surchargeBox = (tour.phu_thu || []).length > 0
      ? el('fieldset', { className: 'field-group-box', style: { display: 'grid', gap: 'var(--space-2)' } }, [
          el('legend', { text: 'Phụ thu tùy chọn (nếu có)' }),
          ...tour.phu_thu.map((pt) =>
            el('label', { className: 'check-label', style: { 'justify-content': 'space-between' } }, [
              el('span', { className: 'flex items-center gap-2' }, [
                el('input', {
                  type: 'checkbox',
                  checked: state.selectedSurchargeIds.has(pt.id),
                  onChange: (e) => {
                    if (e.target.checked) state.selectedSurchargeIds.add(pt.id);
                    else state.selectedSurchargeIds.delete(pt.id);
                    render();
                  },
                }),
                pt.ten,
              ]),
              el('strong', { className: 'tabular-nums text-primary', text: `+${formatVND(pt.gia)}` }),
            ]),
          ),
        ])
      : null;

    leftCol.append(...[
      el('h2', { tabindex: '-1', id: 'step-heading', text: `Bước 2: Thông tin ${totalGuests} hành khách & phụ thu` }),
      contactBox,
      ...passengerFields,
      surchargeBox,
      el('div', { className: 'flex flex-wrap justify-between gap-3' }, [
        el('button', { type: 'button', className: 'btn btn-secondary', text: '← Quay lại Bước 1', onClick: () => { state.step = 1; state.errorMsg = ''; render(); } }),
        el('button', {
          type: 'button',
          className: 'btn btn-primary btn-lg',
          text: 'Tiếp tục: Rà soát chi phí →',
          onClick: () => {
            if (!isValidEmail(state.contactEmail)) {
              state.errorMsg = 'Email liên hệ không đúng định dạng (vd: ten@example.com).';
              render();
              return;
            }
            if (!isValidPhoneVN(state.contactPhone)) {
              state.errorMsg = 'Số điện thoại liên hệ không hợp lệ (cần gồm 9–11 chữ số).';
              render();
              return;
            }
            for (let i = 0; i < state.passengers.length; i += 1) {
              const p = state.passengers[i];
              if (!p.ho_ten.trim() || !p.ngay_sinh || !p.so_giay_to.trim()) {
                state.errorMsg = `Hành khách ${i + 1} (${p.label}) đang thiếu thông tin bắt buộc.`;
                render();
                return;
              }
              const age = calcAgeAtDate(p.ngay_sinh, dot.ngay_di);
              if (p.loai === 'NL' && age < 12) {
                state.errorMsg = `"${p.ho_ten}" (${age} tuổi) chưa đủ 12 tuổi cho nhóm Người lớn.`;
                render();
                return;
              }
              if (p.loai === 'TE' && (age < 2 || age >= 12)) {
                state.errorMsg = `"${p.ho_ten}" (${age} tuổi) không thuộc nhóm Trẻ em 2–11 tuổi.`;
                render();
                return;
              }
              if (p.loai === 'EB' && age >= 2) {
                state.errorMsg = `"${p.ho_ten}" (${age} tuổi) phải dưới 2 tuổi cho nhóm Em bé.`;
                render();
                return;
              }
            }
            state.errorMsg = '';
            state.step = 3;
            render();
            document.getElementById('step-heading')?.focus();
          },
        }),
      ]),
    ].filter(Boolean));
  }

  // STEP 3: Review total cost & terms
  if (state.step === 3) {
    const surcharges = (tour.phu_thu || []).filter((p) => state.selectedSurchargeIds.has(p.id));
    const grandTotal =
      state.soNL * dot.gia_nguoi_lon +
      state.soTE * dot.gia_tre_em +
      state.soEB * dot.gia_em_be +
      surcharges.reduce((a, s) => a + s.gia, 0);

    const paxList = el('ul', { className: 'check-list' },
      state.passengers.map((p) =>
        el('li', {}, [
          icon('users', '1em'),
          el('span', { text: `${p.ho_ten} (${p.label}) · NS: ${formatDateVN(p.ngay_sinh)} · GT: ${p.so_giay_to}` }),
        ]),
      ),
    );

    const costRows = [
      el('tr', {}, [el('td', { text: `Người lớn: ${formatVND(dot.gia_nguoi_lon)} × ${state.soNL}` }), el('td', { text: formatVND(state.soNL * dot.gia_nguoi_lon) })]),
    ];
    if (state.soTE > 0) costRows.push(el('tr', {}, [el('td', { text: `Trẻ em: ${formatVND(dot.gia_tre_em)} × ${state.soTE}` }), el('td', { text: formatVND(state.soTE * dot.gia_tre_em) })]));
    if (state.soEB > 0) costRows.push(el('tr', {}, [el('td', { text: `Em bé: ${formatVND(dot.gia_em_be)} × ${state.soEB}` }), el('td', { text: formatVND(state.soEB * dot.gia_em_be) })]));
    for (const s of surcharges) {
      costRows.push(el('tr', {}, [el('td', { text: `Phụ thu: ${s.ten}` }), el('td', { text: formatVND(s.gia) })]));
    }
    costRows.push(el('tr', { className: 'total-row' }, [el('td', { text: 'Tổng cộng phải trả' }), el('td', { text: formatVND(grandTotal) })]));

    leftCol.append(
      el('h2', { tabindex: '-1', id: 'step-heading', text: 'Bước 3: Xác nhận bảng tổng chi phí & điều khoản' }),
      el('div', { className: 'card card-pad', style: { background: 'var(--surface-page)' } }, [
        el('h3', { text: 'Bảng tổng chi phí chi tiết (giá được chốt khi tạo đơn)' }),
        el('table', { className: 'cost-table mt-3' }, [el('tbody', {}, costRows)]),
      ]),
      el('div', { className: 'card card-pad' }, [
        el('h3', { text: 'Danh sách hành khách' }),
        paxList,
      ]),
      el('div', { className: 'card card-pad' }, [
        el('h3', { text: 'Tóm tắt chính sách hủy' }),
        el('ul', { className: 'check-list' },
          (tour.chinh_sach_huy || []).map((c) => el('li', {}, [icon('shield', '1em'), `${c.moc}: phí hủy ${c.phi}`])),
        ),
      ]),
      el('label', { className: 'check-label' }, [
        el('input', {
          type: 'checkbox',
          checked: state.agreeTerms,
          onChange: (e) => { state.agreeTerms = e.target.checked; },
        }),
        'Tôi đã kiểm tra thông tin hành khách, bảng tổng chi phí và đồng ý với điều khoản & chính sách hủy của LV Travel.',
      ]),
      el('div', { className: 'flex flex-wrap justify-between gap-3' }, [
        el('button', { type: 'button', className: 'btn btn-secondary', text: '← Quay lại Bước 2', onClick: () => { state.step = 2; state.errorMsg = ''; render(); } }),
        el('button', {
          type: 'button',
          className: 'btn btn-accent btn-lg',
          text: `Xác nhận đặt tour — ${formatVND(grandTotal)}`,
          onClick: () => {
            if (!state.agreeTerms) {
              state.errorMsg = 'Vui lòng đánh dấu đồng ý với điều khoản và chính sách hủy trước khi xác nhận.';
              render();
              return;
            }
            const res = createBooking({
              dotId: dot.id,
              soNguoiLon: state.soNL,
              soTreEm: state.soTE,
              soEmBe: state.soEB,
              contact: { email: state.contactEmail, so_dien_thoai: state.contactPhone },
              passengers: state.passengers,
              selectedSurcharges: surcharges.map((s) => ({ ten: s.ten, gia: s.gia, so_luong: 1 })),
            });
            if (!res.ok) {
              state.errorMsg = res.error;
              if (res.code === '8a' || res.code === '3a') state.step = 1;
              showToast(res.error, 'danger');
              render();
              return;
            }
            state.createdOrderId = res.order.id;
            state.step = 4;
            state.errorMsg = '';
            showToast(`Đã tạo đơn ${res.order.ma_don} và giữ chỗ 24 giờ!`, 'ok');
            render();
          },
        }),
      ]),
    );
  }

  root.append(el('div', { className: 'booking-grid' }, [leftCol, buildSummaryCard(tour, dot, cover_url)]));
}

render();

window.addEventListener('lv:demo-fill-booking', () => {
  const session = getSession();
  if (session.role !== 'CUSTOMER') {
    showToast('Vui lòng đăng nhập trước khi sử dụng tiện ích này.', 'warn');
    return;
  }
  if (state.step === 1) state.step = 2;
  if (state.step !== 2) return;
  syncPassengerSlots(session.user);
  const sample = [
    { ho_ten: 'Nguyễn Thị Lan', ngay_sinh: '1990-09-03', so_giay_to: '001190067890' },
    { ho_ten: 'Trần Văn Nam', ngay_sinh: '1988-05-12', so_giay_to: '001088012345' },
    { ho_ten: 'Trần Minh Khang', ngay_sinh: '2017-06-21', so_giay_to: 'GKS 0123/2017' },
  ];
  state.passengers.forEach((p, i) => {
    if (sample[i]) Object.assign(p, sample[i]);
  });
  state.errorMsg = '';
  render();
  showToast('Đã điền nhanh thông tin hành khách mẫu.', 'info');
});

window.addEventListener('lv:clock-change', () => {
  if (state.step === 4 && state.createdOrderId) {
    renderStep4Order(state.createdOrderId);
  } else {
    render();
  }
});

window.addEventListener('lv:state-change', () => {
  if (state.step === 4 && state.createdOrderId) {
    renderStep4Order(state.createdOrderId);
  }
});
