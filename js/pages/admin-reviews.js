import { mountShell, renderAdminSidebar } from '../components/shell.js';
import { getSession, getAllReviewsForAdmin, replyReview, hideReview } from '../store/lv-store.js';
import { el, clear, icon, badge, bindDialogLightDismiss } from '../utils/dom.js';
import { formatDateTimeVN, assetUrl } from '../utils/format.js';
import { showToast } from '../components/toast.js';

mountShell();
renderAdminSidebar(document.getElementById('admin-sidebar'), 'reviews');

const root = document.getElementById('reviews-admin-root');
const hideDialog = document.getElementById('hide-review-dialog');
const hideForm = document.getElementById('hide-review-form');
const hideReason = document.getElementById('hide-reason');
const hideError = document.getElementById('hide-error');
bindDialogLightDismiss(hideDialog);

let filterMode = 'ALL';
let filterStar = 'ALL';
let hidingId = null;

document.getElementById('close-hide-dialog').addEventListener('click', () => hideDialog.close());
document.getElementById('cancel-hide-btn').addEventListener('click', () => hideDialog.close());

hideForm.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!hidingId) return;
  const res = hideReview(hidingId, hideReason.value);
  if (!res.ok) {
    hideError.hidden = false;
    clear(hideError);
    hideError.append(icon('alert', '1.1em'), el('span', { text: res.error }));
    hideReason.focus();
    return;
  }
  hideDialog.close();
  showToast('Đã ẩn đánh giá vi phạm, lưu lý do và tính lại điểm trung bình tour.', 'warn');
  render();
});

function render() {
  renderAdminSidebar(document.getElementById('admin-sidebar'), 'reviews');
  clear(root);

  const session = getSession();
  if (session.role !== 'STAFF') {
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
            ? [el('a', { href: `../auth.html?returnUrl=${ret}`, className: 'btn btn-primary', text: 'Đăng nhập' })]
            : [
                el('a', { href: `../auth.html?returnUrl=${ret}`, className: 'btn btn-primary', text: 'Chuyển tài khoản' }),
                el('a', { href: '../index.html', className: 'btn btn-outline', text: 'Về trang chủ' }),
              ],
        ),
      ]),
    );
    return;
  }

  const all = getAllReviewsForAdmin();
  const pendingCount = all.filter((r) => r.trang_thai === 'CONG_KHAI' && !r.phan_hoi).length;

  root.append(...[
    el('div', { className: 'section-head', style: { 'margin-block-end': '0' } }, [
      el('div', {}, [
        el('h1', { text: 'Đánh giá & Phản hồi khách hàng' }),
        el('p', { className: 'text-sm text-muted mt-2', text: 'Nhân viên chỉ được phản hồi công khai hoặc ẩn đánh giá vi phạm (có lý do bắt buộc). Nội dung đánh giá gốc của khách luôn bất biến.' }),
      ]),
    ]),
    pendingCount > 0
      ? el('div', { className: 'banner banner-info', role: 'status' }, [
          icon('alert', '1.15em'),
          el('span', { text: `Có ${pendingCount} đánh giá công khai mới chưa được phản hồi.` }),
        ])
      : null,
    el('div', { className: 'flex flex-wrap items-center gap-3' }, [
      el('select', {
        'aria-label': 'Lọc trạng thái đánh giá',
        style: { 'inline-size': 'auto', 'min-block-size': '42px' },
        onChange: (e) => { filterMode = e.target.value; render(); },
      }, [
        el('option', { value: 'ALL', selected: filterMode === 'ALL', text: `Tất cả (${all.length})` }),
        el('option', { value: 'UNREPLIED', selected: filterMode === 'UNREPLIED', text: `Chưa phản hồi (${pendingCount})` }),
        el('option', { value: 'CONG_KHAI', selected: filterMode === 'CONG_KHAI', text: 'Đang công khai' }),
        el('option', { value: 'DA_AN', selected: filterMode === 'DA_AN', text: 'Đã ẩn (vi phạm)' }),
      ]),
      el('select', {
        'aria-label': 'Lọc theo số sao',
        style: { 'inline-size': 'auto', 'min-block-size': '42px' },
        onChange: (e) => { filterStar = e.target.value; render(); },
      }, [
        el('option', { value: 'ALL', selected: filterStar === 'ALL', text: 'Mọi số sao' }),
        ...[5, 4, 3, 2, 1].map((s) => el('option', { value: String(s), selected: filterStar === String(s), text: `${s} sao` })),
      ]),
    ]),
  ].filter(Boolean));

  let items = all;
  if (filterMode === 'UNREPLIED') items = items.filter((r) => r.trang_thai === 'CONG_KHAI' && !r.phan_hoi);
  else if (filterMode === 'CONG_KHAI' || filterMode === 'DA_AN') items = items.filter((r) => r.trang_thai === filterMode);
  if (filterStar !== 'ALL') items = items.filter((r) => Number(r.so_sao) === Number(filterStar));

  if (items.length === 0) {
    root.append(el('div', { className: 'empty-state' }, [el('strong', { text: 'Không có đánh giá phù hợp bộ lọc' })]));
    return;
  }

  for (const r of items) {
    const replyBox = el('form', {
      className: 'reply-form',
      onSubmit: (e) => {
        e.preventDefault();
        const ta = replyBox.querySelector('textarea');
        const res = replyReview(r.id, ta.value);
        if (!res.ok) { showToast(res.error, 'danger'); return; }
        showToast('Đã đăng phản hồi công khai dưới đánh giá của khách.', 'ok');
        render();
      },
    });
    replyBox.hidden = true;
    replyBox.append(
      el('textarea', { rows: '3', required: true, placeholder: 'Viết phản hồi công khai thay mặt LV Travel...', text: r.phan_hoi || '' }),
      el('div', { className: 'flex gap-2' }, [
        el('button', { type: 'submit', className: 'btn btn-primary btn-sm', text: 'Lưu phản hồi công khai' }),
        el('button', { type: 'button', className: 'btn btn-secondary btn-sm', text: 'Hủy', onClick: () => { replyBox.hidden = true; } }),
      ]),
    );

    const card = el('article', { className: 'review-card' }, [
      el('div', { className: 'flex flex-wrap items-center justify-between gap-2' }, [
        el('div', { className: 'flex flex-wrap items-center gap-2' }, [
          el('strong', { text: r.ten_khach }),
          badge('Đã đi tour', 'verified', 'shield'),
          r.trang_thai === 'DA_AN'
            ? badge('Đã ẩn', 'danger', 'x')
            : badge('Công khai', 'ok', 'check'),
          r.tour ? badge(r.tour.ma_tour, 'info') : null,
        ]),
        el('span', { className: 'text-xs text-muted tabular-nums', text: formatDateTimeVN(r.ngay_gui) }),
      ]),
      el('p', { className: 'text-xs text-muted' }, [
        `Tour: ${r.tour?.ten || '—'} · Mã đơn: ${r.order?.ma_don || r.ma_don_tham_chieu || '—'} · `,
        el('strong', { text: `${r.so_sao}/5 sao` }),
        ` (HDV ${r.diem_huong_dan_vien}, Lưu trú ${r.diem_luu_tru}, Ăn uống ${r.diem_an_uong}, Lịch trình ${r.diem_lich_trinh})`,
      ]),
      el('p', { className: 'text-sm', text: r.nhan_xet }),
      (r.photos || []).length > 0
        ? el('div', { className: 'review-photos' },
            r.photos.map((src) =>
              el('img', {
                src: assetUrl(src),
                alt: 'Ảnh thực tế đánh giá',
                style: { 'inline-size': '5.5rem', 'aspect-ratio': '4 / 3', 'object-fit': 'cover', 'border-radius': '6px', border: '1px solid var(--border-default)' },
              }),
            ),
          )
        : null,
      r.phan_hoi
        ? el('div', { className: 'company-reply' }, [
            el('strong', { className: 'text-xs text-primary', text: `Phản hồi công khai (${r.replier?.ho_ten || 'LV Travel'})` }),
            el('span', { text: r.phan_hoi }),
          ])
        : null,
      r.trang_thai === 'DA_AN'
        ? el('div', { className: 'banner banner-danger' }, [
            icon('alert', '1.1em'),
            el('span', { text: `Lý do ẩn (${r.hider?.ho_ten || 'Quản trị viên'}): ${r.ly_do_an}` }),
          ])
        : null,
      el('div', { className: 'flex flex-wrap gap-2' }, [
        r.trang_thai === 'CONG_KHAI'
          ? el('button', {
              type: 'button',
              className: 'btn btn-outline btn-sm',
              text: r.phan_hoi ? 'Cập nhật phản hồi' : 'Phản hồi công khai',
              onClick: () => { replyBox.hidden = !replyBox.hidden; replyBox.querySelector('textarea')?.focus(); },
            })
          : null,
        r.trang_thai === 'CONG_KHAI'
          ? el('button', {
              type: 'button',
              className: 'btn btn-danger-outline btn-sm',
              text: 'Ẩn đánh giá vi phạm',
              onClick: () => {
                hidingId = r.id;
                hideReason.value = '';
                hideError.hidden = true;
                hideDialog.showModal();
                hideReason.focus();
              },
            })
          : null,
        r.tour
          ? el('a', { href: `../tour-detail.html?ma=${encodeURIComponent(r.tour.ma_tour)}#reviews`, className: 'btn btn-ghost btn-sm', text: 'Xem trên trang tour' })
          : null,
      ]),
      replyBox,
    ]);
    root.append(card);
  }
}

render();
window.addEventListener('lv:state-change', render);
