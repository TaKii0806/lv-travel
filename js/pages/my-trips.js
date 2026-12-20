import { mountShell } from '../components/shell.js';
import { getSession, getMyOrders, submitReview, getAppNowMs } from '../store/lv-store.js';
import { el, clear, icon, badge, bindDialogLightDismiss, compressImageFile } from '../utils/dom.js';
import { formatVND, formatDateVN, formatDateTimeVN, formatCountdown, assetUrl } from '../utils/format.js';
import { showToast } from '../components/toast.js';

mountShell();

const root = document.getElementById('trips-root');
const reviewDialog = document.getElementById('review-dialog');
const reviewForm = document.getElementById('review-form');
const reviewError = document.getElementById('review-error');
const reviewOrderInfo = document.getElementById('review-order-info');
const reviewComment = document.getElementById('review-comment');
const reviewCharCount = document.getElementById('review-char-count');
const photosInput = document.getElementById('review-photos-input');
const photosPreview = document.getElementById('review-photos-preview');

bindDialogLightDismiss(reviewDialog);

let activeStatus = 'ALL';
let currentReviewOrder = null;
let selectedPhotos = [];
let countdownIntervals = [];

function clearTimers() {
  for (const t of countdownIntervals) clearInterval(t);
  countdownIntervals = [];
}

function buildStarPicker(containerId, fieldName, defaultVal = 5) {
  const wrap = document.getElementById(containerId);
  clear(wrap);
  for (let s = 5; s >= 1; s -= 1) {
    const id = `${fieldName}-${s}`;
    wrap.append(
      el('input', { type: 'radio', id, name: fieldName, value: String(s), checked: s === defaultVal }),
      el('label', { for: id, title: `${s} sao`, 'aria-label': `${s} sao`, text: '★' }),
    );
  }
}

function renderPhotosPreview() {
  clear(photosPreview);
  selectedPhotos.forEach((dataUrl, idx) => {
    photosPreview.append(
      el('div', { style: { position: 'relative' } }, [
        el('img', {
          src: dataUrl,
          alt: `Ảnh đính kèm ${idx + 1}`,
          style: { 'inline-size': '5.5rem', 'aspect-ratio': '4 / 3', 'object-fit': 'cover', 'border-radius': '6px', border: '1px solid var(--border-default)' },
        }),
        el('button', {
          type: 'button',
          className: 'toast-close',
          'aria-label': `Xóa ảnh ${idx + 1}`,
          style: { position: 'absolute', 'inset-block-start': '2px', 'inset-inline-end': '2px', background: 'rgb(255 255 255 / 0.92)' },
          onClick: () => {
            selectedPhotos.splice(idx, 1);
            renderPhotosPreview();
          },
        }, icon('x', '0.8rem')),
      ]),
    );
  });
}

function openReviewModal(order) {
  currentReviewOrder = order;
  selectedPhotos = [];
  photosInput.value = '';
  renderPhotosPreview();
  reviewError.hidden = true;
  reviewComment.value = '';
  reviewCharCount.textContent = '0 / 20 ký tự tối thiểu';

  buildStarPicker('stars-overall', 'so_sao', 5);
  buildStarPicker('stars-hdv', 'diem_hdv', 5);
  buildStarPicker('stars-luu-tru', 'diem_luu_tru', 5);
  buildStarPicker('stars-an-uong', 'diem_an_uong', 5);
  buildStarPicker('stars-lich-trinh', 'diem_lich_trinh', 5);

  clear(reviewOrderInfo);
  reviewOrderInfo.append(
    icon('shield', '1.15em'),
    el('div', {}, [
      el('strong', { text: `${order.tour?.ma_tour || ''} — ${order.tour?.ten || ''}` }),
      el('div', { className: 'text-xs', text: `Mã đơn: ${order.ma_don} · Đợt ${formatDateVN(order.dot?.ngay_di)} – ${formatDateVN(order.dot?.ngay_ve)}` }),
    ]),
  );

  reviewDialog.showModal();
  reviewComment.focus();
}

function showReviewError(msg) {
  reviewError.hidden = false;
  clear(reviewError);
  reviewError.append(icon('alert', '1.15em'), el('span', { text: msg }));
}

reviewComment.addEventListener('input', () => {
  const len = reviewComment.value.trim().length;
  reviewCharCount.textContent = len >= 20
    ? `${len} ký tự (đạt yêu cầu ≥ 20)`
    : `${len} / 20 ký tự tối thiểu`;
  reviewCharCount.className = len >= 20 ? 'text-xs text-ok tabular-nums' : 'text-xs text-muted tabular-nums';
});

photosInput.addEventListener('change', async () => {
  reviewError.hidden = true;
  const files = [...(photosInput.files || [])];
  const allowed = ['image/jpeg', 'image/png', 'image/webp'];
  if (selectedPhotos.length + files.length > 5) {
    showReviewError('Chỉ được đính kèm tối đa 5 ảnh thực tế.');
    photosInput.value = '';
    return;
  }
  for (const file of files) {
    if (!allowed.includes(file.type)) {
      showReviewError(`Tệp "${file.name}" sai định dạng. Chỉ chấp nhận JPG, PNG, WebP.`);
      continue;
    }
    if (file.size > 5 * 1024 * 1024) {
      showReviewError(`Tệp "${file.name}" vượt quá dung lượng tối đa 5MB.`);
      continue;
    }
    try {
      const dataUrl = await compressImageFile(file);
      selectedPhotos.push(dataUrl);
      renderPhotosPreview();
    } catch {
      showReviewError(`Không thể xử lý tệp ảnh "${file.name}".`);
    }
  }
  photosInput.value = '';
});

document.getElementById('close-review-dialog').addEventListener('click', () => reviewDialog.close());
document.getElementById('cancel-review-btn').addEventListener('click', () => reviewDialog.close());

reviewForm.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!currentReviewOrder) return;
  const readVal = (name) => Number(reviewForm.querySelector(`input[name="${name}"]:checked`)?.value || 0);
  const res = submitReview({
    donId: currentReviewOrder.id,
    soSao: readVal('so_sao'),
    diemHdv: readVal('diem_hdv'),
    diemLuuTru: readVal('diem_luu_tru'),
    diemAnUong: readVal('diem_an_uong'),
    diemLichTrinh: readVal('diem_lich_trinh'),
    nhanXet: reviewComment.value,
    photos: selectedPhotos,
  });
  if (!res.ok) {
    showReviewError(res.error);
    return;
  }
  reviewDialog.close();
  showToast('Đã gửi đánh giá công khai với nhãn "Đã đi tour"!', 'ok');
  render();
});

function statusBadge(order) {
  if (order.trang_thai === 'CHO_THANH_TOAN') return badge('Chờ thanh toán', 'warn', 'clock');
  if (order.trang_thai === 'DA_THANH_TOAN') return badge('Đã thanh toán', 'ok', 'check');
  if (order.trang_thai === 'DANG_DIEN_RA') return badge('Đang diễn ra', 'info', 'plane');
  if (order.trang_thai === 'DA_HUY') return badge('Đã hủy', 'danger', 'x');
  if (order.trang_thai === 'HOAN_THANH') {
    return order.review
      ? badge('Hoàn thành — Đã đánh giá', 'verified', 'shield')
      : badge('Hoàn thành — Chưa đánh giá', 'info', 'star');
  }
  return badge(order.trang_thai, 'neutral');
}

function render() {
  clearTimers();
  clear(root);

  const session = getSession();
  if (session.role !== 'CUSTOMER') {
    const ret = encodeURIComponent(window.location.href);
    const isGuest = session.role === 'GUEST';
    root.append(
      el('div', { className: 'empty-state' }, [
        el('strong', {
          text: isGuest
            ? 'Vui lòng đăng nhập để tiếp tục sử dụng dịch vụ'
            : 'Tài khoản hiện tại không có quyền truy cập dịch vụ này',
        }),
        el('div', { className: 'flex flex-wrap gap-3', style: { 'justify-content': 'center' } },
          isGuest
            ? [
                el('a', { href: `auth.html?returnUrl=${ret}`, className: 'btn btn-primary', text: 'Đăng nhập' }),
                el('a', { href: `auth.html?tab=register&returnUrl=${ret}`, className: 'btn btn-outline', text: 'Đăng ký' }),
              ]
            : [
                el('a', { href: `auth.html?returnUrl=${ret}`, className: 'btn btn-primary', text: 'Chuyển tài khoản' }),
                el('a', { href: 'index.html', className: 'btn btn-outline', text: 'Về trang chủ' }),
              ],
        ),
      ]),
    );
    return;
  }

  const allOrders = getMyOrders();
  const tabs = [
    ['ALL', `Tất cả (${allOrders.length})`],
    ['CHO_THANH_TOAN', `Chờ thanh toán (${allOrders.filter((o) => o.trang_thai === 'CHO_THANH_TOAN').length})`],
    ['DA_THANH_TOAN', `Đã thanh toán (${allOrders.filter((o) => o.trang_thai === 'DA_THANH_TOAN').length})`],
    ['DANG_DIEN_RA', `Đang diễn ra (${allOrders.filter((o) => o.trang_thai === 'DANG_DIEN_RA').length})`],
    ['HOAN_THANH', `Hoàn thành (${allOrders.filter((o) => o.trang_thai === 'HOAN_THANH').length})`],
    ['DA_HUY', `Đã hủy (${allOrders.filter((o) => o.trang_thai === 'DA_HUY').length})`],
  ];

  const tablist = el('div', { className: 'tablist mb-6', role: 'tablist', 'aria-label': 'Lọc chuyến đi theo trạng thái' },
    tabs.map(([key, label]) =>
      el('button', {
        type: 'button',
        role: 'tab',
        'aria-selected': String(activeStatus === key),
        text: label,
        onClick: () => { activeStatus = key; render(); },
      }),
    ),
  );

  root.append(tablist);

  const filtered = activeStatus === 'ALL' ? allOrders : allOrders.filter((o) => o.trang_thai === activeStatus);
  if (filtered.length === 0) {
    root.append(
      el('div', { className: 'empty-state' }, [
        el('strong', { text: 'Chưa có đơn đặt tour nào trong mục này' }),
        el('p', { text: 'Hãy khám phá các hành trình đang mở bán để bắt đầu chuyến đi mới.' }),
        el('a', { href: 'tours.html', className: 'btn btn-primary btn-sm', text: 'Tìm tour ngay' }),
      ]),
    );
    return;
  }

  const list = el('div', { style: { display: 'grid', gap: 'var(--space-5)' } });

  for (const order of filtered) {
    const actionsCol = el('div', { style: { display: 'grid', gap: '0.5rem', 'justify-items': 'end' } });

    if (order.trang_thai === 'CHO_THANH_TOAN') {
      const cdSpan = el('span', { className: 'text-xs font-semibold tabular-nums text-danger' });
      const tick = () => {
        const cd = formatCountdown(order.han_thanh_toan, getAppNowMs());
        cdSpan.textContent = `Còn lại: ${cd.label}`;
        if (cd.expired) render();
      };
      tick();
      countdownIntervals.push(setInterval(tick, 1000));
      actionsCol.append(
        cdSpan,
        el('a', { href: `booking.html?orderId=${encodeURIComponent(order.id)}`, className: 'btn btn-accent btn-sm', text: 'Thanh toán ngay' }),
      );
    } else if (order.trang_thai === 'HOAN_THANH' && !order.review) {
      actionsCol.append(
        el('button', {
          type: 'button',
          className: 'btn btn-primary btn-sm',
          text: 'Viết đánh giá',
          onClick: () => openReviewModal(order),
        }),
      );
    } else if (order.trang_thai === 'DANG_DIEN_RA') {
      actionsCol.append(
        el('span', { className: 'text-xs text-muted', text: 'Chuyến đi đang diễn ra — mở đánh giá sau khi kết thúc' }),
        el('button', { type: 'button', className: 'btn btn-secondary btn-sm', disabled: true, text: 'Chưa thể đánh giá' }),
      );
    } else if (order.trang_thai === 'DA_THANH_TOAN') {
      actionsCol.append(
        el('span', { className: 'text-xs text-muted', text: 'Đánh giá mở sau khi hoàn thành' }),
        el('button', { type: 'button', className: 'btn btn-secondary btn-sm', disabled: true, text: 'Chưa thể đánh giá' }),
      );
    } else if (order.trang_thai === 'DA_HUY' && order.tour) {
      actionsCol.append(
        el('a', { href: `tour-detail.html?ma=${encodeURIComponent(order.tour.ma_tour)}`, className: 'btn btn-outline btn-sm', text: 'Đặt lại tour' }),
      );
    }

    const card = el('article', { className: 'trip-card' }, [
      el('div', { className: 'trip-card-head' }, [
        el('div', {}, [
          el('span', { className: 'text-xs text-muted tabular-nums', text: `Mã đơn: ${order.ma_don} · Đặt lúc ${formatDateTimeVN(order.ngay_dat)}` }),
          el('h2', { style: { 'font-size': '1.1rem', 'margin-block-start': '0.15rem' } }, [
            order.tour
              ? el('a', { href: `tour-detail.html?ma=${encodeURIComponent(order.tour.ma_tour)}`, style: { 'text-decoration': 'none' }, text: `${order.tour.ma_tour} — ${order.tour.ten}` })
              : 'Tour',
          ]),
        ]),
        statusBadge(order),
      ]),
      el('div', { className: 'trip-card-body' }, [
        el('img', {
          src: assetUrl(order.cover_url),
          alt: order.tour?.ten || '',
          className: 'trip-thumb',
          width: '240',
          height: '150',
          loading: 'lazy',
        }),
        el('div', { className: 'text-sm', style: { display: 'grid', gap: '0.25rem' } }, [
          el('p', { className: 'tabular-nums' }, ['Khởi hành: ', el('strong', { text: `${formatDateVN(order.dot?.ngay_di)} – ${formatDateVN(order.dot?.ngay_ve)}` })]),
          el('p', { className: 'tabular-nums' }, ['Hành khách: ', el('strong', { text: `${order.so_nguoi_lon} NL, ${order.so_tre_em} TE, ${order.so_em_be} EB` })]),
          el('p', { className: 'tabular-nums' }, ['Tổng tiền đã chốt: ', el('strong', { className: 'text-accent', text: formatVND(order.tong_tien) }), el('span', { className: 'text-xs text-muted', text: ' (không đổi khi tour cập nhật giá)' })]),
          order.trang_thai === 'DA_HUY'
            ? el('p', { className: 'text-xs text-danger', text: 'Lý do hủy: Quá hạn thanh toán 24 giờ — số chỗ đã được hoàn lại.' })
            : null,
        ]),
        actionsCol,
      ]),
    ]);

    // Show submitted review + company reply or moderation notice
    if (order.review) {
      const r = order.review;
      const revBox = el('div', {
        className: 'card card-pad',
        style: { background: r.trang_thai === 'DA_AN' ? 'var(--status-danger-bg)' : 'var(--surface-page)', display: 'grid', gap: '0.5rem' },
      }, [
        el('div', { className: 'flex flex-wrap items-center justify-between gap-2' }, [
          el('strong', { className: 'text-sm', text: `Đánh giá của bạn: ${r.so_sao}/5 sao` }),
          r.trang_thai === 'DA_AN'
            ? badge('Đã bị ẩn do vi phạm', 'danger', 'alert')
            : badge('Đã đi tour · Công khai', 'verified', 'shield'),
        ]),
        el('p', { className: 'text-sm', text: r.nhan_xet }),
        r.trang_thai === 'DA_AN'
          ? el('p', { className: 'text-xs text-danger font-semibold', text: `Lý do ẩn: ${r.ly_do_an}` })
          : null,
        r.phan_hoi
          ? el('div', { className: 'company-reply' }, [
              el('strong', { className: 'text-xs text-primary', text: 'Phản hồi từ LV Travel' }),
              el('span', { text: r.phan_hoi }),
            ])
          : null,
      ]);
      card.append(revBox);
    }

    list.append(card);
  }

  root.append(list);
}

render();
window.addEventListener('lv:state-change', render);
