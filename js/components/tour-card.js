import { el, icon, badge } from '../utils/dom.js';
import { formatVND, formatDateVN, assetUrl } from '../utils/format.js';

function formatShortDM(isoDate) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(isoDate || ''));
  return m ? `${m[3]}/${m[2]}` : formatDateVN(isoDate);
}

export function renderTourCard(tour, { eager = false } = {}) {
  const departures = (tour.departures || []).slice().sort((a, b) => a.ngay_di.localeCompare(b.ngay_di));
  const hasDateFilter = Boolean(tour.preferred_date);
  const dot = tour.nearest_departure || departures.find((d) => d.trang_thai === 'MO_BAN' && d.so_cho_con_trong > 0) || departures[0] || null;
  const openCount = Number.isFinite(tour.open_departures_count)
    ? tour.open_departures_count
    : departures.filter((d) => d.trang_thai === 'MO_BAN' && d.so_cho_con_trong > 0).length;
  const displayPrice = hasDateFilter
    ? (dot ? dot.gia_nguoi_lon : null)
    : (tour.min_price ?? dot?.gia_nguoi_lon ?? null);
  const priceText = displayPrice !== null ? formatVND(displayPrice) : 'Liên hệ';
  const priceLabel = hasDateFilter ? 'Giá trọn gói / người lớn' : 'Giá từ / người lớn';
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

  let scheduleBlock;
  if (hasDateFilter) {
    const otherCount = Math.max(0, departures.length - (dot ? 1 : 0));
    scheduleBlock = el('div', { className: 'tour-card-departure' }, [
      el('span', { className: 'tabular-nums text-muted' }, [
        'Khởi hành: ',
        el('strong', { style: { color: 'var(--text-primary)' }, text: dateText }),
        otherCount > 0 ? el('span', { className: 'text-xs text-muted', text: ` (+${otherCount} đợt khác)` }) : null,
      ]),
      seatBadge,
    ]);
  } else {
    const openDots = departures.filter((d) => d.trang_thai === 'MO_BAN' && d.so_cho_con_trong > 0);
    const pillPool = openDots.length ? openDots : departures;
    const shownPills = pillPool.slice(0, 3);
    const remainCount = Math.max(0, pillPool.length - shownPills.length);

    const statusBadge =
      openCount > 0
        ? badge(`${openCount} đợt mở bán`, 'ok', 'calendar')
        : departures.length > 0
          ? badge('Tạm hết chỗ', 'danger', 'x')
          : badge('Chưa mở đợt', 'neutral', 'calendar');

    scheduleBlock = el('div', { className: 'tour-card-dates' }, [
      el('div', { className: 'flex flex-wrap items-center justify-between gap-2' }, [
        el('span', { className: 'text-xs text-muted font-semibold', text: 'Lịch khởi hành' }),
        statusBadge,
      ]),
      shownPills.length > 0
        ? el('div', { className: 'tour-date-pills' }, [
            ...shownPills.map((d) => {
              const isFull = d.trang_thai === 'HET_CHO' || d.so_cho_con_trong <= 0;
              return el('a', {
                href: `${detailHref}&dotId=${encodeURIComponent(d.id)}#departures`,
                className: `date-pill tabular-nums${isFull ? ' is-full' : ''}`,
                title: `Khởi hành ${formatDateVN(d.ngay_di)} — ${isFull ? 'Hết chỗ' : `Còn ${d.so_cho_con_trong} chỗ`}`,
                text: formatShortDM(d.ngay_di),
              });
            }),
            remainCount > 0
              ? el('a', {
                  href: `${detailHref}#departures`,
                  className: 'date-pill date-pill-more tabular-nums',
                  text: `+${remainCount} đợt`,
                })
              : null,
          ])
        : el('span', { className: 'text-xs text-muted', text: 'Đang cập nhật lịch mới' }),
    ]);
  }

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
        scheduleBlock,
      ]),
      el('div', { className: 'tour-card-footer' }, [
        el('div', {}, [
          el('span', { className: 'tour-price-label', text: priceLabel }),
          el('strong', { className: 'tour-price-value', text: priceText }),
        ]),
        el('a', {
          href: detailHref,
          className: 'btn btn-primary btn-sm',
          text: hasDateFilter ? 'Xem chi tiết' : 'Xem lịch & chi tiết',
        }),
      ]),
    ]),
  ]);
}
