import { el, icon, badge, clear } from '../utils/dom.js';
import { formatVND, formatDateVN, formatDateTimeVN, assetUrl } from '../utils/format.js';
import { galleryImagePath, renderMediaCarousel, openMediaLightbox } from './carousel.js';
import { createRouteMap } from './route-map.js';

function formatShortDM(isoDate) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(isoDate || ''));
  return m ? `${m[3]}/${m[2]}` : formatDateVN(isoDate);
}

function formatMonthLabel(ym) {
  const m = /^(\d{4})-(\d{2})$/.exec(String(ym || ''));
  return m ? `Tháng ${Number(m[2])}/${m[1]}` : ym;
}

function renderDayActivities(text) {
  const lines = String(text || '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) {
    return el('p', { className: 'text-muted', text: 'Đang cập nhật hoạt động chi tiết.' });
  }
  const slotRe = /^(Sáng|Trưa|Chiều|Tối|Đêm)(?:\s*\(([^)]+)\))?\s*:\s*(.+)$/i;
  const hasStructured = lines.some((l) => slotRe.test(l));
  if (!hasStructured) {
    return el('div', { className: 'prose' }, lines.map((l) => el('p', { text: l })));
  }

  return el('ul', { className: 'itinerary-timeline' },
    lines.map((line) => {
      const m = slotRe.exec(line);
      if (!m) {
        return el('li', { className: 'itinerary-slot is-plain' }, [el('p', { text: line })]);
      }
      const [, period, timeRange, desc] = m;
      const periodKey = period.toLowerCase();
      return el('li', { className: 'itinerary-slot' }, [
        el('div', { className: 'itinerary-slot-meta' }, [
          el('span', { className: `itinerary-slot-badge slot-${periodKey === 'sáng' ? 'sang' : periodKey === 'trưa' ? 'trua' : periodKey === 'chiều' ? 'chieu' : 'toi'}`, text: period }),
          timeRange ? el('span', { className: 'itinerary-slot-time tabular-nums', text: timeRange }) : null,
        ]),
        el('p', { className: 'itinerary-slot-desc', text: desc }),
      ]);
    }),
  );
}

/**
 * Shared tour detail renderer used BOTH in `tour-detail.html` (UC02)
 * AND inside the Admin Tour Editor Preview Modal (UC05 S-1.5).
 */
export function renderTourDetailView(container, tour, { preview = false, selectedDotId: initialDotId = '' } = {}) {
  clear(container);

  const root = el('div', { className: 'tour-detail-view' });

  // Bản xem trước cũng dùng ảnh bìa được chọn, kể cả khi ảnh chưa đứng đầu danh sách.
  const photos = (tour.tu_lieu || []).filter((item) => item.loai === 'ANH' && item.duong_dan);
  const cover = photos.find((photo) => photo.la_anh_bia) || photos[0];
  const backdrop = cover?.duong_dan || tour.tu_lieu?.find((item) => item.poster)?.poster;
  if (backdrop) {
    container.append(el('div', { className: 'tour-backdrop', 'aria-hidden': 'true' },
      el('img', { src: assetUrl(galleryImagePath(backdrop)), alt: '', decoding: 'async' }),
    ));
  }

  if (preview) {
    root.append(
      el('div', { className: 'banner banner-warn mb-6', role: 'status' }, [
        icon('eye', '1.2em'),
        el('div', {}, [
          el('strong', { text: 'Chế độ xem trước: ' }),
          'Đây là giao diện chính xác khách hàng sẽ nhìn thấy. Tour chưa công khai sẽ chưa hiển thị trên kết quả tìm kiếm.',
        ]),
      ]),
    );
  }

  const departures = (tour.dot_khoi_hanh || []).slice().sort((a, b) => a.ngay_di.localeCompare(b.ngay_di));
  const openDepartures = departures.filter((d) => d.trang_thai === 'MO_BAN' && d.so_cho_con_trong > 0);
  const urlDotId = !preview ? (new URLSearchParams(window.location.search).get('dotId') || '') : '';
  const candidateId = initialDotId || urlDotId;
  const defaultDot =
    departures.find((d) => d.id === candidateId) ||
    openDepartures[0] ||
    departures[0] ||
    null;

  let selectedDotId = defaultDot?.id || null;
  let activeMonth = 'all';
  let onlyAvailable = false;

  const stats = tour.review_stats || { count: 0, avg: null, distribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 }, criteria: null };

  const stay = tour.lich_trinh?.find((day) => day.noi_luu_tru)?.noi_luu_tru;
  const fact = (symbol, label, value) => el('div', {}, [
    el('dt', {}, [el('span', { className: 'fact-icon' }, icon(symbol, '1.5rem')), label]),
    el('dd', { text: value || 'Đang cập nhật' }),
  ]);
  const rating = stats.count > 0 && stats.avg !== null
    ? [icon('star', '1.15rem'), el('strong', { text: stats.avg.toFixed(1).replace('.', ',') }),
        el('span', { text: `(${stats.count} đánh giá)` })]
    : [icon('star', '1.15rem'), 'Chưa có đánh giá'];

  const headBlock = el('div', { className: 'tour-heading' }, [
    el('h1', { text: tour.ten || 'Chưa đặt tên tour' }),
    el('div', { className: 'tour-meta' }, [
      el(preview ? 'span' : 'a', { className: 'tour-rating', href: preview ? null : '#reviews' }, rating),
      el('span', {}, [icon('map', '1.12rem'), tour.diem_den?.ten || tour.loai_tour]),
      el('span', {}, [icon('ticket', '1.12rem'), 'Mã tour ', el('strong', { text: tour.ma_tour })]),
    ]),
    el('dl', { className: 'tour-facts' }, [
      fact('clock', 'Thời gian', `${tour.so_ngay} ngày ${tour.so_dem} đêm`),
      fact('map', 'Khởi hành', tour.diem_khoi_hanh),
      fact(tour.phuong_tien === 'Máy bay' ? 'plane' : 'ticket', 'Phương tiện', tour.phuong_tien),
      fact('hotel', 'Lưu trú', stay?.match(/^.+?\d+\s*sao/i)?.[0] || stay),
    ]),
  ]);
  const carouselEl = renderMediaCarousel(tour.tu_lieu, { tourTitle: tour.ten });
  const summaryPriceEl = el('strong', { className: 'detail-price-big' });
  const mobilePrice = el('strong', { className: 'mobile-price' });
  const summarySubPriceEl = el('div', { className: 'summary-subprice' });
  const summaryDotMetaEl = el('div', { className: 'summary-status' });
  const summaryDate = el('span');
  const summaryChipsWrap = el('div', { className: 'summary-date-section' });
  const summaryBtnWrap = el('div', { className: 'summary-action' });
  const dateLabel = [icon('calendar', '1.25rem'), summaryDate];
  const datePicker = openDepartures.length
    ? el('details', { className: 'summary-dates' }, [
        el('summary', {}, [...dateLabel, icon('chevron-down', '1.2rem')]),
        summaryChipsWrap,
      ])
    : el('div', { className: 'summary-dates-static' }, dateLabel);

  const displayPrice = (amount) => formatVND(amount).replace(/đ$/, ' ₫');
  const updateSummaryCard = () => {
    const dot = departures.find((d) => d.id === selectedDotId) || defaultDot;
    summaryPriceEl.textContent = dot ? displayPrice(dot.gia_nguoi_lon) : 'Đang cập nhật';
    mobilePrice.textContent = summaryPriceEl.textContent;
    summaryDate.textContent = dot ? `${formatDateVN(dot.ngay_di)} – ${formatDateVN(dot.ngay_ve)}` : 'Chưa có ngày đi';
    if (dot) {
      summarySubPriceEl.replaceChildren(
        el('span', {}, [el('small', { text: 'Trẻ em' }), displayPrice(dot.gia_tre_em)]),
        el('span', {}, [el('small', { text: 'Em bé' }), displayPrice(dot.gia_em_be)]),
      );
    } else {
      summarySubPriceEl.textContent = '';
    }

    clear(summaryDotMetaEl);
    if (dot) {
      const isClosed = dot.trang_thai === 'DA_DONG';
      const isFull = dot.trang_thai === 'HET_CHO' || dot.so_cho_con_trong <= 0;
      const stBadge = isClosed
        ? badge('Đã đóng', 'neutral', 'clock')
        : isFull
          ? badge('Hết chỗ', 'danger', 'x')
          : badge(`Còn ${dot.so_cho_con_trong} chỗ`, dot.so_cho_con_trong <= 5 ? 'warn' : 'ok');
      stBadge.title = `${dot.so_cho_con_trong}/${dot.so_cho_toi_da} chỗ`;
      summaryDotMetaEl.append(stBadge);
      summaryDotMetaEl.hidden = false;
    } else {
      summaryDotMetaEl.hidden = true;
    }

    clear(summaryChipsWrap);
    if (openDepartures.length > 0) {
      summaryChipsWrap.append(
        el('div', { className: 'flex items-center justify-between gap-2 text-xs text-muted mb-2' }, [
          el('span', { text: 'Chọn nhanh ngày khởi hành:' }),
          el('span', { className: 'tabular-nums font-semibold text-primary', text: `${openDepartures.length} đợt mở bán` }),
        ]),
        el('div', { className: 'summary-date-chips' },
          openDepartures.slice(0, 4).map((d) =>
            el('button', {
              type: 'button',
              className: `summary-date-chip tabular-nums${d.id === selectedDotId ? ' is-selected' : ''}`,
              'aria-pressed': String(d.id === selectedDotId),
              onClick: () => selectDeparture(d.id),
              text: formatShortDM(d.ngay_di),
            }),
          ),
        ),
      );
      summaryChipsWrap.hidden = false;
    } else {
      summaryChipsWrap.hidden = true;
    }

    clear(summaryBtnWrap);
    if (preview) {
      summaryBtnWrap.append(
        el('button', { type: 'button', className: 'btn btn-accent btn-lg w-full', disabled: true, text: 'Đặt ngay (Tắt ở chế độ xem trước)' }),
      );
    } else if (dot && dot.trang_thai === 'MO_BAN' && dot.so_cho_con_trong > 0) {
      summaryBtnWrap.append(
        el('a', {
          href: `booking.html?dotId=${encodeURIComponent(dot.id)}`,
          className: 'btn btn-accent btn-lg w-full',
          text: 'Đặt ngay',
          'aria-label': `Đặt ngay đợt ${formatShortDM(dot.ngay_di)}`,
        }),
      );
    } else {
      summaryBtnWrap.append(
        el('button', {
          type: 'button',
          className: 'btn btn-secondary btn-lg w-full',
          disabled: true,
          text: dot?.trang_thai === 'DA_DONG' ? 'Đợt này đã đóng đăng ký' : 'Hiện chưa còn chỗ mở bán',
        }),
      );
    }
  };

  const summaryCard = el('aside', {
    id: 'tour-price', className: `summary-card ${preview ? '' : 'is-sticky'}`,
    'aria-label': 'Tóm tắt giá và đặt tour',
  }, [
    el('div', { className: 'summary-heading' }, [
      el('span', { text: 'Giá trọn gói' }), summaryDotMetaEl,
    ]),
    el('div', { className: 'summary-price' }, [summaryPriceEl, ' / người lớn']),
    el('div', { className: 'summary-label', text: 'Ngày khởi hành' }),
    datePicker,
    summarySubPriceEl,
    summaryBtnWrap,
    el('div', { className: 'summary-tax' }, [icon('shield', '1.15rem'), 'Đã bao gồm thuế và phí bắt buộc']),
    !preview
      ? el('a', {
          href: '#departures', className: 'summary-link',
          text: departures.length > 1 ? `Xem tất cả ${departures.length} đợt khởi hành` : 'Xem bảng giá & đợt khởi hành',
        })
      : null,
  ]);

  const mobileBar = preview ? null : el('div', { className: 'tour-mobile-bar' }, [
    el('div', {}, [el('span', { text: 'Giá trọn gói' }), mobilePrice]),
    el('a', { className: 'btn btn-primary', href: '#tour-price', text: 'Chọn ngày đi' }),
  ]);

  // Overview, Highlights & Notes
  const highlightLines = String(tour.diem_noi_bat || '')
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);
  const noteLines = Array.isArray(tour.luu_y) ? tour.luu_y.map((s) => String(s).trim()).filter(Boolean) : [];

  const highlights = el('section', { id: 'highlights' }, [
    headBlock,
    el('h2', { text: 'Điểm nổi bật' }),
    highlightLines.length > 0
      ? el('ul', { className: 'check-list tour-highlights' },
          highlightLines.map((line) =>
            el('li', {}, [el('span', { className: 'highlight-icon' }, icon('check', '0.8rem')), el('span', { text: line })]),
          ),
        )
      : el('p', { className: 'text-muted', text: 'Đang cập nhật mô tả nổi bật.' }),
    el('details', { className: 'tour-overview' }, [
      el('summary', {}, ['Thông tin chuyến đi', icon('chevron-down', '1rem')]),
      el('div', { className: 'flex flex-wrap items-center gap-2' }, [
        tour.loai_tour ? badge(tour.loai_tour, 'info') : null,
        tour.thoi_diem_cap_nhat
          ? el('span', { className: 'text-xs text-muted', text: `Cập nhật lần cuối: ${formatDateTimeVN(tour.thoi_diem_cap_nhat)}` })
          : null,
      ]),
      tour.mo_ta_tong_quan ? el('p', { className: 'mt-3', text: tour.mo_ta_tong_quan }) : null,
      el('ul', { className: 'check-list' }, [
        el('li', {}, [icon('shield', '1.1em'), 'Không phụ phí ẩn — đúng bảng giá công bố']),
        el('li', {}, [icon('calendar', '1.1em'), 'Lịch trình chi tiết từng ngày & tọa độ bản đồ']),
        el('li', {}, [icon('clock', '1.1em'), 'Giữ chỗ 24 giờ sau khi xác nhận đặt tour']),
        el('li', {}, [icon('check', '1.1em'), 'Đánh giá xác thực từ khách "Đã đi tour"']),
      ]),
    ]),
    noteLines.length > 0
      ? el('details', { className: 'tour-overview' }, [
          el('summary', {}, ['Lưu ý quan trọng trước chuyến đi', icon('chevron-down', '1rem')]),
          el('ul', { className: 'tour-notes-list' }, noteLines.map((line) => el('li', { text: line }))),
        ])
      : null,
  ]);

  // Itinerary accordion + synced route map
  const detailElements = new Map();
  const routeMap = createRouteMap(tour.lich_trinh || [], {
    onSelectDay: (ngayThu) => {
      const target = detailElements.get(ngayThu);
      if (target) {
        target.open = true;
        target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    },
  });

  const accordion = el('div', { className: 'accordion', id: 'itinerary-accordion' });
  const toggleAllBtn = el('button', {
    type: 'button',
    className: 'btn btn-secondary btn-sm',
    'aria-expanded': 'false',
    text: 'Mở rộng tất cả',
  });

  (tour.lich_trinh || []).forEach((day, idx) => {
    const poiChips = (day.diem_tham_quan || []).length
      ? el('div', { className: 'flex flex-wrap gap-2 mt-2' },
          day.diem_tham_quan.map((poi) =>
            el('button', {
              type: 'button',
              className: 'poi-chip',
              onClick: () => routeMap.focusPoi(poi.id),
            }, [icon('map', '0.9em'), poi.ten]),
          ),
        )
      : null;

    const det = el('details', { open: idx === 0 }, [
      el('summary', {}, [
        el('span', { className: 'badge badge-info tabular-nums', text: `Ngày ${day.ngay_thu}` }),
        el('span', { text: day.tieu_de || '' }),
      ]),
      el('div', { className: 'accordion-body' }, [
        renderDayActivities(day.hoat_dong),
        el('div', { className: 'flex flex-wrap gap-4 text-xs text-muted pt-1' }, [
          el('span', { className: 'flex items-center gap-2' }, [icon('utensils', '1em'), `Bữa ăn: ${day.bua_an || 'Tự túc'}`]),
          el('span', { className: 'flex items-center gap-2' }, [icon('bed', '1em'), `Lưu trú: ${day.noi_luu_tru || 'Không'}`]),
        ]),
        poiChips,
      ]),
    ]);
    det.addEventListener('toggle', () => {
      const allOpen = [...detailElements.values()].every((d) => d.open);
      toggleAllBtn.setAttribute('aria-expanded', String(allOpen));
      toggleAllBtn.textContent = allOpen ? 'Thu gọn tất cả' : 'Mở rộng tất cả';
    });
    detailElements.set(day.ngay_thu, det);
    accordion.appendChild(det);
  });

  toggleAllBtn.addEventListener('click', () => {
    const expand = toggleAllBtn.getAttribute('aria-expanded') !== 'true';
    detailElements.forEach((d) => { d.open = expand; });
    toggleAllBtn.setAttribute('aria-expanded', String(expand));
    toggleAllBtn.textContent = expand ? 'Thu gọn tất cả' : 'Mở rộng tất cả';
  });

  const itinerarySection = el('section', { id: 'itinerary', className: 'section-tight' }, [
    el('div', { className: 'section-head' }, [
      el('h2', { text: 'Lịch trình chi tiết' }),
      (tour.lich_trinh || []).length > 0 ? toggleAllBtn : null,
    ]),
    el('div', { className: 'itinerary-map-grid' }, [accordion, routeMap.element]),
  ]);

  // Departures & transparent pricing table (month tabs + open-only filter + synced selection)
  const months = [...new Set(departures.map((d) => String(d.ngay_di || '').slice(0, 7)).filter(Boolean))];
  const monthTabButtons = [];
  const tbody = el('tbody');

  const drawDepartureRows = () => {
    clear(tbody);
    const filtered = departures.filter((d) => {
      if (activeMonth !== 'all' && !String(d.ngay_di).startsWith(activeMonth)) return false;
      if (onlyAvailable && !(d.trang_thai === 'MO_BAN' && d.so_cho_con_trong > 0)) return false;
      return true;
    });

    if (departures.length === 0) {
      tbody.appendChild(
        el('tr', {}, [
          el('td', { colspan: '7', className: 'text-muted', text: 'Chưa có đợt khởi hành nào được thiết lập.' }),
        ]),
      );
      return;
    }

    if (filtered.length === 0) {
      tbody.appendChild(
        el('tr', {}, [
          el('td', { colspan: '7', className: 'text-muted', text: 'Không có đợt khởi hành khớp bộ lọc hiện tại. Vui lòng chọn tháng khác hoặc bỏ lọc "Chỉ hiện đợt còn chỗ".' }),
        ]),
      );
      return;
    }

    for (const d of filtered) {
      const pct = d.so_cho_toi_da > 0 ? Math.round(((d.so_cho_toi_da - d.so_cho_con_trong) / d.so_cho_toi_da) * 100) : 100;
      const meterClass = d.so_cho_con_trong === 0 ? 'full' : d.so_cho_con_trong <= 5 ? 'low' : '';
      const isClosed = d.trang_thai === 'DA_DONG';
      const isFull = d.trang_thai === 'HET_CHO' || d.so_cho_con_trong <= 0;
      const isSelected = d.id === selectedDotId;
      const stBadge = isClosed
        ? badge('Đã đóng', 'neutral', 'clock')
        : isFull
          ? badge('Hết chỗ', 'danger', 'x')
          : badge('Mở bán', 'ok', 'check');

      const actionCell = preview
        ? el('span', { className: 'text-xs text-muted', text: 'Xem trước' })
        : isClosed || isFull
          ? el('button', { type: 'button', className: 'btn btn-secondary btn-sm', disabled: true, text: isClosed ? 'Đã khởi hành' : 'Hết chỗ' })
          : el('a', {
              href: `booking.html?dotId=${encodeURIComponent(d.id)}`,
              className: 'btn btn-accent btn-sm',
              text: 'Chọn đặt',
              onClick: (e) => e.stopPropagation(),
            });

      const tr = el('tr', {
        className: isSelected ? 'is-selected' : '',
        'data-dot-id': d.id,
        style: { cursor: 'pointer' },
        onClick: () => selectDeparture(d.id),
      }, [
        el('th', { scope: 'row', className: 'tabular-nums' }, [
          el('div', { className: 'flex items-center gap-2' }, [
            el('span', { text: `${formatDateVN(d.ngay_di)} – ${formatDateVN(d.ngay_ve)}` }),
            isSelected ? el('span', { className: 'badge badge-info', text: 'Đang chọn' }) : null,
          ]),
        ]),
        el('td', { 'data-label': 'Người lớn', className: 'tabular-nums font-semibold', text: formatVND(d.gia_nguoi_lon) }),
        el('td', { 'data-label': 'Trẻ em', className: 'tabular-nums', text: formatVND(d.gia_tre_em) }),
        el('td', { 'data-label': 'Em bé', className: 'tabular-nums', text: formatVND(d.gia_em_be) }),
        el('td', { 'data-label': 'Số chỗ trống' }, [
          el('div', { style: { display: 'grid', gap: '0.25rem', 'min-inline-size': '5.5rem' } }, [
            el('span', { className: 'tabular-nums text-xs font-semibold', text: `${d.so_cho_con_trong}/${d.so_cho_toi_da} chỗ` }),
            el('div', { className: 'capacity-meter', 'aria-hidden': 'true' }, [
              el('span', { className: meterClass, style: { 'inline-size': `${Math.min(100, pct)}%` } }),
            ]),
          ]),
        ]),
        el('td', { 'data-label': 'Trạng thái' }, stBadge),
        el('td', { 'data-label': 'Đặt chỗ' }, actionCell),
      ]);
      tbody.appendChild(tr);
    }
  };

  function selectDeparture(dotId) {
    if (!dotId) return;
    selectedDotId = dotId;
    updateSummaryCard();
    drawDepartureRows();
  }

  const selectMonthTab = (monthKey, { focus = false } = {}) => {
    activeMonth = monthKey;
    monthTabButtons.forEach((btn) => {
      const selected = btn.dataset.month === monthKey;
      btn.setAttribute('aria-selected', String(selected));
      btn.setAttribute('tabindex', selected ? '0' : '-1');
      if (selected && focus) {
        btn.focus();
        btn.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      } else if (selected) {
        btn.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      }
    });
    drawDepartureRows();
  };

  let departureControls = null;
  if (departures.length > 0) {
    const tabEntries = [
      { key: 'all', label: `Tất cả (${departures.length})` },
      ...months.map((ym) => ({
        key: ym,
        label: `${formatMonthLabel(ym)} (${departures.filter((d) => String(d.ngay_di).startsWith(ym)).length})`,
      })),
    ];

    const tablist = el('div', {
      className: 'tablist departure-month-tabs',
      role: 'tablist',
      'aria-label': 'Lọc đợt khởi hành theo tháng',
    });

    tabEntries.forEach((entry, idx) => {
      const btn = el('button', {
        type: 'button',
        role: 'tab',
        'data-month': entry.key,
        'aria-selected': String(idx === 0),
        tabindex: idx === 0 ? '0' : '-1',
        text: entry.label,
        onClick: () => selectMonthTab(entry.key),
      });
      monthTabButtons.push(btn);
      tablist.appendChild(btn);
    });

    tablist.addEventListener('keydown', (e) => {
      const currentIdx = monthTabButtons.findIndex((b) => b.dataset.month === activeMonth);
      if (currentIdx === -1) return;
      let nextIdx = -1;
      if (e.key === 'ArrowRight') nextIdx = (currentIdx + 1) % monthTabButtons.length;
      else if (e.key === 'ArrowLeft') nextIdx = (currentIdx - 1 + monthTabButtons.length) % monthTabButtons.length;
      else if (e.key === 'Home') nextIdx = 0;
      else if (e.key === 'End') nextIdx = monthTabButtons.length - 1;
      if (nextIdx >= 0) {
        e.preventDefault();
        selectMonthTab(monthTabButtons[nextIdx].dataset.month, { focus: true });
      }
    });

    const availCheckbox = el('input', {
      type: 'checkbox',
      onChange: (e) => {
        onlyAvailable = e.target.checked;
        drawDepartureRows();
      },
    });

    departureControls = el('div', { className: 'departure-controls mb-3' }, [
      tablist,
      el('label', { className: 'check-label', style: { 'white-space': 'nowrap' } }, [
        availCheckbox,
        'Chỉ hiện đợt còn chỗ',
      ]),
    ]);
  }

  updateSummaryCard();
  drawDepartureRows();

  const departuresSection = el('section', { id: 'departures', className: 'section-tight' }, [
    el('h2', { text: 'Giá tour và lịch khởi hành' }),
    el('p', { className: 'text-sm text-muted mt-2 mb-4', text: 'Giá đã gồm thuế và phí bắt buộc theo từng đối tượng (Người lớn từ 12 tuổi, Trẻ em 2–11 tuổi, Em bé dưới 2 tuổi). Chạm vào một dòng để xem nhanh ở thẻ tóm tắt giá.' }),
    departureControls,
    el('div', { tabindex: '0', role: 'region', 'aria-labelledby': 'dep-table-cap', className: 'table-wrapper' }, [
      el('table', { className: 'data-table' }, [
        el('caption', { id: 'dep-table-cap', text: `Lịch khởi hành tour ${tour.ma_tour} (${departures.length} đợt)` }),
        el('thead', {}, [
          el('tr', {}, [
            el('th', { scope: 'col', text: 'Ngày đi – Ngày về' }),
            el('th', { scope: 'col', text: 'Người lớn' }),
            el('th', { scope: 'col', text: 'Trẻ em' }),
            el('th', { scope: 'col', text: 'Em bé' }),
            el('th', { scope: 'col', text: 'Chỗ trống' }),
            el('th', { scope: 'col', text: 'Trạng thái' }),
            el('th', { scope: 'col', text: 'Thao tác' }),
          ]),
        ]),
        tbody,
      ]),
    ]),
  ]);

  // Transparency: Included / Excluded / Surcharges / Cancellation policy
  const transparencySection = el('section', { id: 'transparency', className: 'section-tight' }, [
    el('h2', { text: 'Dịch vụ và chính sách hủy' }),
    el('div', { className: 'inclusion-grid mt-4' }, [
      el('div', { className: 'inclusion-card included' }, [
        el('h3', { className: 'flex items-center gap-2 text-ok' }, [icon('check', '1.1em'), 'Dịch vụ bao gồm']),
        el('ul', { className: 'check-list' },
          (tour.dich_vu_bao_gom || []).map((item) =>
            el('li', {}, [el('span', { className: 'text-ok' }, icon('check', '1em')), el('span', { text: item })]),
          ),
        ),
      ]),
      el('div', { className: 'inclusion-card excluded' }, [
        el('h3', { className: 'flex items-center gap-2 text-danger' }, [icon('x', '1.1em'), 'Dịch vụ không bao gồm']),
        el('ul', { className: 'check-list' },
          (tour.dich_vu_khong_bao_gom || []).map((item) =>
            el('li', {}, [el('span', { className: 'text-danger' }, icon('x', '1em')), el('span', { text: item })]),
          ),
        ),
      ]),
    ]),
    (tour.phu_thu || []).length > 0
      ? el('div', { className: 'card card-pad mt-4' }, [
          el('h3', { text: 'Các khoản phụ thu tùy chọn' }),
          el('ul', { className: 'check-list' },
            tour.phu_thu.map((pt) =>
              el('li', { style: { 'justify-content': 'space-between', 'flex-wrap': 'wrap' } }, [
                el('span', { text: pt.ten }),
                el('strong', { className: 'tabular-nums text-primary', text: `+${formatVND(pt.gia)}` }),
              ]),
            ),
          ),
        ])
      : null,
    el('div', { className: 'card card-pad mt-4' }, [
      el('h3', { text: 'Chính sách hủy theo từng mốc thời gian' }),
      el('div', { className: 'policy-steps' },
        (tour.chinh_sach_huy || []).map((c) =>
          el('div', { className: 'policy-step' }, [
            el('span', { className: 'text-xs text-muted', text: c.moc }),
            el('strong', { text: `Phí hủy ${c.phi}` }),
            c.ghi_chu ? el('span', { className: 'text-xs text-muted', text: c.ghi_chu }) : null,
          ]),
        ),
      ),
      el('p', {
        className: 'text-xs text-muted mt-3',
        text: 'Lưu ý: Website không hỗ trợ hủy đơn/hoàn tiền trực tuyến. Khi cần hủy hoặc đổi tour, quý khách liên hệ hotline 1900 6868 hoặc văn phòng LV Travel theo chính sách công bố ở trên.',
      }),
    ]),
  ]);

  // Verified Reviews Section (UC02 S-1 & 6a)
  const reviewsSection = el('section', { id: 'reviews', className: 'section-tight' });
  const reviewListEl = el('div', { className: 'mt-4', style: { display: 'grid', gap: 'var(--space-4)' } });

  let filterStar = 'all';
  let filterWithPhotos = false;

  const drawReviewList = () => {
    clear(reviewListEl);
    let items = (tour.reviews || []).slice();
    if (filterStar !== 'all') items = items.filter((r) => Number(r.so_sao) === Number(filterStar));
    if (filterWithPhotos) items = items.filter((r) => (r.photos || []).length > 0);

    if (items.length === 0) {
      reviewListEl.append(
        el('div', { className: 'empty-state' }, [
          el('strong', { text: stats.count === 0 ? 'Chưa có đánh giá' : 'Không có đánh giá chi tiết khớp bộ lọc' }),
          el('p', {
            text: stats.count === 0
              ? 'Tour này chưa có đánh giá nào từ khách hàng đã hoàn thành chuyến đi.'
              : 'Thử chọn "Tất cả số sao" hoặc bỏ lọc "Chỉ đánh giá có ảnh" để xem các đánh giá khác.',
          }),
        ]),
      );
      return;
    }

    for (const r of items) {
      reviewListEl.append(
        el('article', { className: 'review-card' }, [
          el('div', { className: 'flex flex-wrap items-center justify-between gap-2' }, [
            el('div', { className: 'flex flex-wrap items-center gap-2' }, [
              el('strong', { text: r.ten_khach }),
              badge('Đã đi tour', 'verified', 'shield'),
            ]),
            el('span', { className: 'text-xs text-muted tabular-nums', text: formatDateVN(r.ngay_gui) }),
          ]),
          el('div', { className: 'flex flex-wrap items-center gap-3 text-xs' }, [
            el('span', { className: 'badge badge-warn tabular-nums' }, [icon('star', '0.9em'), `${r.so_sao}/5`]),
            el('span', { className: 'text-muted', text: `HDV: ${r.diem_huong_dan_vien}/5 · Lưu trú: ${r.diem_luu_tru}/5 · Ăn uống: ${r.diem_an_uong}/5 · Lịch trình: ${r.diem_lich_trinh}/5` }),
          ]),
          el('p', { className: 'text-sm', text: r.nhan_xet }),
          (r.photos || []).length > 0
            ? el('div', { className: 'review-photos' },
                r.photos.map((pSrc, pIdx) =>
                  el('button', {
                    type: 'button',
                    className: 'review-photo-btn',
                    'aria-label': `Phóng to ảnh đánh giá ${pIdx + 1} của ${r.ten_khach}`,
                    onClick: () => openMediaLightbox(pSrc, `Ảnh thực tế từ ${r.ten_khach}`),
                  }, el('img', { src: assetUrl(pSrc), alt: '', width: '240', height: '180', loading: 'lazy' })),
                ),
              )
            : null,
          r.phan_hoi
            ? el('div', { className: 'company-reply' }, [
                el('strong', { className: 'text-xs text-primary', text: 'Phản hồi từ LV Travel' }),
                el('span', { text: r.phan_hoi }),
              ])
            : null,
        ]),
      );
    }
  };

  reviewsSection.append(
    el('h2', { text: 'Đánh giá của khách hàng' }),
  );

  if (stats.count === 0) {
    reviewsSection.append(
      el('div', { className: 'empty-state mt-4' }, [
        el('strong', { text: 'Chưa có đánh giá' }),
        el('p', { text: 'Tour này chưa có đánh giá nào. Điểm đánh giá sẽ tự động cập nhật sau khi những hành khách đầu tiên hoàn thành chuyến đi.' }),
      ]),
    );
  } else {
    const distRows = [5, 4, 3, 2, 1].map((star) => {
      const cnt = stats.distribution[star] || 0;
      const pct = stats.count > 0 ? Math.round((cnt / stats.count) * 100) : 0;
      return el('div', { className: 'bar-row' }, [
        el('span', { text: `${star} sao` }),
        el('div', { className: 'bar-track' }, el('div', { className: 'bar-fill gold', style: { 'inline-size': `${pct}%` } })),
        el('span', { style: { 'text-align': 'end' }, text: String(cnt) }),
      ]);
    });

    const crit = stats.criteria || { hdv: 0, luu_tru: 0, an_uong: 0, lich_trinh: 0 };
    const critRows = [
      ['HDV', crit.hdv],
      ['Lưu trú', crit.luu_tru],
      ['Ăn uống', crit.an_uong],
      ['Lịch trình', crit.lich_trinh],
    ].map(([label, val]) =>
      el('div', { className: 'bar-row' }, [
        el('span', { text: label }),
        el('div', { className: 'bar-track' }, el('div', { className: 'bar-fill', style: { 'inline-size': `${Math.round((val / 5) * 100)}%` } })),
        el('span', { style: { 'text-align': 'end' }, text: val.toFixed(1) }),
      ]),
    );

    reviewsSection.append(
      el('div', { className: 'review-overview mt-4' }, [
        el('div', { className: 'review-score-box' }, [
          el('strong', { className: 'review-score-big', text: stats.avg.toFixed(1).replace('.', ',') }),
          el('span', { className: 'text-xs font-semibold', text: `Trên 5.0 · ${stats.count} đánh giá` }),
          el('span', { className: 'text-xs text-muted', text: 'Tính trên toàn bộ đánh giá công khai' }),
        ]),
        el('div', { style: { display: 'grid', gap: '0.45rem' } }, distRows),
        el('div', { style: { display: 'grid', gap: '0.45rem' } }, critRows),
      ]),
      el('div', { className: 'flex flex-wrap items-center gap-3 mt-4' }, [
        el('label', { className: 'text-sm font-semibold', for: 'rev-star-filter', text: 'Lọc số sao:' }),
        el('select', {
          id: 'rev-star-filter',
          style: { 'inline-size': 'auto', 'min-block-size': '40px' },
          onChange: (e) => {
            filterStar = e.target.value;
            drawReviewList();
          },
        }, [
          el('option', { value: 'all', text: 'Tất cả số sao' }),
          el('option', { value: '5', text: '5 sao' }),
          el('option', { value: '4', text: '4 sao' }),
          el('option', { value: '3', text: '3 sao' }),
          el('option', { value: '2', text: '2 sao' }),
          el('option', { value: '1', text: '1 sao' }),
        ]),
        el('label', { className: 'check-label' }, [
          el('input', {
            type: 'checkbox',
            onChange: (e) => {
              filterWithPhotos = e.target.checked;
              drawReviewList();
            },
          }),
          'Chỉ đánh giá có ảnh thực tế',
        ]),
      ]),
      reviewListEl,
    );
    drawReviewList();
  }

  const main = el('div', { className: 'tour-contents' }, [
    highlights, itinerarySection, departuresSection, transparencySection, reviewsSection,
  ]);
  root.append(carouselEl, el('div', { className: 'detail-columns' }, [main, summaryCard]));
  if (mobileBar) root.append(mobileBar);
  container.appendChild(root);
}
