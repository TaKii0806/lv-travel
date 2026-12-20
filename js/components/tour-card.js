import { el, icon, badge } from '../utils/dom.js';
import { formatVND, formatDateVN, assetUrl } from '../utils/format.js';

export function renderTourCard(tour, { eager = false } = {}) {
  const dot = tour.nearest_departure || tour.departures?.[0] || null;
  const priceText = dot ? formatVND(dot.gia_nguoi_lon) : 'Liên hệ';
  const dateText = dot ? formatDateVN(dot.ngay_di) : 'Đang cập nhật';

  let seatBadge;
  if (!dot) {
    seatBadge = badge('Chưa mở đợt', 'neutral', 'calendar');
  } else if (dot.trang_thai === 'HET_CHO' || dot.so_cho_con_trong <= 0) {
    seatBadge = badge('Hết chỗ', 'danger', 'x');
  } else if (dot.so_cho_con_trong <= 5) {
    seatBadge = badge(`Sắp hết: còn ${dot.so_cho_con_trong} chỗ`, 'warn', 'clock');
  } else {
    seatBadge = badge(`Còn ${dot.so_cho_con_trong} chỗ`, 'ok', 'check');
  }

  const ratingEl =
    tour.rating_count > 0 && tour.rating_avg !== null
      ? el('span', { className: 'rating-inline' }, [
          el('span', { className: 'rating-star', 'aria-hidden': 'true' }, icon('star', '0.95em')),
          el('span', { className: 'tabular-nums', text: `${tour.rating_avg.toFixed(1)}` }),
          el('span', { className: 'text-muted', text: `(${tour.rating_count} đánh giá)` }),
        ])
      : el('span', { className: 'rating-inline text-muted', text: 'Chưa có đánh giá' });

  const detailHref = `tour-detail.html?ma=${encodeURIComponent(tour.ma_tour)}`;

  const imgAttrs = {
    src: assetUrl(tour.cover_url),
    alt: `${tour.ten} — ${tour.diem_den?.ten || ''}`,
    width: '960',
    height: '600',
  };
  if (eager) imgAttrs.fetchpriority = 'high';
  else imgAttrs.loading = 'lazy';

  return el('article', { className: 'tour-card-wrap' }, [
    el('div', { className: 'tour-card' }, [
      el('div', { className: 'tour-card-media' }, [
        el('a', { href: detailHref, tabindex: '-1', 'aria-hidden': 'true' }, [
          el('img', imgAttrs),
        ]),
        el('div', { className: 'tour-card-badges' }, [
          badge(tour.loai_tour, 'neutral'),
          badge(tour.phuong_tien, 'neutral', tour.phuong_tien === 'Máy bay' ? 'plane' : null),
        ]),
      ]),
      el('div', { className: 'tour-card-body' }, [
        el('div', { className: 'tour-card-meta' }, [
          el('span', { className: 'flex items-center gap-2' }, [
            icon('map', '0.95em'),
            tour.diem_den?.ten || '',
          ]),
          el('span', { text: `${tour.so_ngay} ngày ${tour.so_dem} đêm` }),
        ]),
        el('h3', { className: 'tour-card-title' }, [
          el('a', { href: detailHref, text: tour.ten }),
        ]),
        ratingEl,
        el('div', { className: 'tour-card-departure' }, [
          el('span', { className: 'tabular-nums text-muted' }, [
            'Khởi hành: ',
            el('strong', { style: { color: 'var(--text-primary)' }, text: dateText }),
          ]),
          seatBadge,
        ]),
      ]),
      el('div', { className: 'tour-card-footer' }, [
        el('div', {}, [
          el('span', { className: 'tour-price-label', text: 'Giá trọn gói / người lớn' }),
          el('strong', { className: 'tour-price-value', text: priceText }),
        ]),
        el('a', { href: detailHref, className: 'btn btn-primary btn-sm', text: 'Xem chi tiết' }),
      ]),
    ]),
  ]);
}
