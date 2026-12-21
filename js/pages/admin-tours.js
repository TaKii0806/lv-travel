import { mountShell, renderAdminSidebar } from '../components/shell.js';
import {
  getSession,
  getAllToursForAdmin,
  setTourStatus,
  deleteTour,
  getTourDeparturesForAdmin,
  addDepartureToTour,
  deleteDepartureFromTour,
  getAppDateIso,
} from '../store/lv-store.js';
import { el, clear, icon, badge, bindDialogLightDismiss } from '../utils/dom.js';
import { formatDateVN, formatDateTimeVN, formatVND, addDaysIso, assetUrl, normalizeVi } from '../utils/format.js';
import { showToast } from '../components/toast.js';

mountShell();
renderAdminSidebar(document.getElementById('admin-sidebar'), 'tours');

const root = document.getElementById('admin-tours-root');
const blockDialog = document.getElementById('delete-block-dialog');
const blockMsg = document.getElementById('delete-block-message');
const hideInsteadBtn = document.getElementById('hide-instead-btn');
bindDialogLightDismiss(blockDialog);

const addDepDialog = document.getElementById('add-departure-dialog');
const addDepForm = document.getElementById('add-departure-form');
const addDepError = document.getElementById('add-dep-error');
const depTourSelect = document.getElementById('dep-tour-select');
const depExistingList = document.getElementById('dep-existing-list');
const depExistingTitle = document.getElementById('dep-existing-title');
const depStartInput = document.getElementById('dep-start-date');
const depEndInput = document.getElementById('dep-end-date');
const depMaxSeatsInput = document.getElementById('dep-max-seats');
const depAdultInput = document.getElementById('dep-price-adult');
const depChildInput = document.getElementById('dep-price-child');
const depInfantInput = document.getElementById('dep-price-infant');
const depStatusSelect = document.getElementById('dep-status');
bindDialogLightDismiss(addDepDialog);

function showDepError(msg) {
  if (!msg) {
    addDepError.hidden = true;
    addDepError.textContent = '';
    return;
  }
  addDepError.hidden = false;
  addDepError.textContent = msg;
}

function renderDepExistingAndSuggest(tourId, { updateDefaults = true } = {}) {
  const allTours = getAllToursForAdmin();
  const tour = allTours.find((t) => t.id === tourId) || null;
  const deps = tour ? getTourDeparturesForAdmin(tour.id) : [];

  depExistingTitle.textContent = tour
    ? `Các đợt khởi hành hiện có của ${tour.ma_tour} (${deps.length} đợt)`
    : 'Các đợt khởi hành hiện có';

  clear(depExistingList);
  if (deps.length === 0) {
    depExistingList.append(el('p', { className: 'text-xs text-muted', text: 'Tour này chưa có đợt khởi hành nào.' }));
  } else {
    for (const d of deps) {
      const stBadge = d.trang_thai === 'DA_DONG'
        ? badge('Đã đóng', 'neutral')
        : d.trang_thai === 'HET_CHO' || d.so_cho_con_trong <= 0
          ? badge('Hết chỗ', 'danger')
          : badge(`Còn ${d.so_cho_con_trong}/${d.so_cho_toi_da}`, 'ok');

      const canDelete = d.order_count === 0;
      depExistingList.append(
        el('div', { className: 'existing-dep-item' }, [
          el('div', { className: 'flex flex-wrap items-center gap-2' }, [
            el('strong', { className: 'tabular-nums', text: `${formatDateVN(d.ngay_di)} – ${formatDateVN(d.ngay_ve)}` }),
            el('span', { className: 'tabular-nums text-muted', text: formatVND(d.gia_nguoi_lon) }),
            stBadge,
          ]),
          canDelete
            ? el('button', {
                type: 'button',
                className: 'btn btn-ghost btn-sm text-danger',
                style: { 'min-block-size': '28px', padding: '0 0.45rem' },
                'aria-label': `Xóa đợt ${formatDateVN(d.ngay_di)}`,
                onClick: () => {
                  const res = deleteDepartureFromTour(d.id);
                  if (!res.ok) {
                    showDepError(res.error);
                    return;
                  }
                  showToast(`Đã xóa đợt khởi hành ${formatDateVN(d.ngay_di)}.`, 'ok');
                  renderDepExistingAndSuggest(tour.id, { updateDefaults: false });
                  renderTableAndKpi();
                },
              }, icon('trash', '0.9em'))
            : el('span', { className: 'text-xs text-muted', text: `${d.order_count} đơn` }),
        ]),
      );
    }
  }

  if (tour && updateDefaults) {
    const todayIso = getAppDateIso();
    const latest = deps[deps.length - 1] || null;
    const baseDate = latest && latest.ngay_di > todayIso ? latest.ngay_di : todayIso;
    const suggestedStart = addDaysIso(baseDate, 7);
    const suggestedEnd = addDaysIso(suggestedStart, Math.max(0, (tour.so_ngay || 1) - 1));
    depStartInput.value = suggestedStart;
    depEndInput.value = suggestedEnd;
    depMaxSeatsInput.value = String(latest?.so_cho_toi_da || 25);
    depAdultInput.value = String(latest?.gia_nguoi_lon || 3990000);
    depChildInput.value = String(latest?.gia_tre_em ?? Math.round((latest?.gia_nguoi_lon || 3990000) * 0.75));
    depInfantInput.value = String(latest?.gia_em_be ?? 800000);
    depStatusSelect.value = 'MO_BAN';
  }
}

function openAddDepartureDialog(preselectedTourId = '') {
  const allTours = getAllToursForAdmin();
  if (allTours.length === 0) {
    showToast('Chưa có tour nào. Vui lòng thêm tour mới trước.', 'warn');
    return;
  }
  showDepError('');
  clear(depTourSelect);
  for (const t of allTours) {
    depTourSelect.append(
      el('option', {
        value: t.id,
        text: `${t.ma_tour} – ${t.ten} (${t.so_ngay}N${t.so_dem}Đ)`,
      }),
    );
  }
  const targetId = allTours.some((t) => t.id === preselectedTourId) ? preselectedTourId : allTours[0].id;
  depTourSelect.value = targetId;
  renderDepExistingAndSuggest(targetId, { updateDefaults: true });
  addDepDialog.showModal();
}

document.getElementById('close-add-dep').addEventListener('click', () => addDepDialog.close());
document.getElementById('cancel-add-dep').addEventListener('click', () => addDepDialog.close());
depTourSelect.addEventListener('change', () => {
  showDepError('');
  renderDepExistingAndSuggest(depTourSelect.value, { updateDefaults: true });
});
depStartInput.addEventListener('change', () => {
  const tour = getAllToursForAdmin().find((t) => t.id === depTourSelect.value);
  if (depStartInput.value && tour) {
    depEndInput.value = addDaysIso(depStartInput.value, Math.max(0, (tour.so_ngay || 1) - 1));
  }
});
addDepForm.addEventListener('submit', (e) => {
  e.preventDefault();
  showDepError('');
  const tourId = depTourSelect.value;
  const res = addDepartureToTour(tourId, {
    ngay_di: depStartInput.value,
    ngay_ve: depEndInput.value,
    so_cho_toi_da: depMaxSeatsInput.value,
    gia_nguoi_lon: depAdultInput.value,
    gia_tre_em: depChildInput.value,
    gia_em_be: depInfantInput.value,
    trang_thai: depStatusSelect.value,
  });
  if (!res.ok) {
    showDepError(res.error);
    return;
  }
  showToast(`Đã thêm đợt khởi hành ${formatDateVN(res.departure.ngay_di)} cho tour ${res.tour.ma_tour}.`, 'ok');
  renderDepExistingAndSuggest(tourId, { updateDefaults: true });
  renderTableAndKpi();
  addDepDialog.close();
});

let statusFilter = 'ALL';
let searchText = '';
let blockedTourId = null;

document.getElementById('close-delete-block').addEventListener('click', () => blockDialog.close());
document.getElementById('cancel-delete-block').addEventListener('click', () => blockDialog.close());
hideInsteadBtn.addEventListener('click', () => {
  if (!blockedTourId) return;
  const res = setTourStatus(blockedTourId, 'DA_AN');
  blockDialog.close();
  if (res.ok) {
    showToast(`Đã chuyển tour ${res.tour.ma_tour} sang trạng thái "Đã ẩn".`, 'ok');
    render();
  } else {
    showToast(res.error, 'danger');
  }
});

function statusPill(st) {
  if (st === 'DANG_HIEN_THI') return badge('Đang hiển thị', 'ok', 'check');
  if (st === 'NHAP') return badge('Nháp', 'warn', 'edit');
  return badge('Đã ẩn', 'danger', 'x');
}

let tableMount = null;
let kpiMount = null;
let currentShellRole = null;

function renderTableAndKpi() {
  const all = getAllToursForAdmin();
  const countPub = all.filter((t) => t.trang_thai === 'DANG_HIEN_THI').length;
  const countDraft = all.filter((t) => t.trang_thai === 'NHAP').length;
  const countHidden = all.filter((t) => t.trang_thai === 'DA_AN').length;

  if (kpiMount) {
    clear(kpiMount);
    kpiMount.append(
      el('div', { className: 'kpi-card' }, [el('span', { text: 'Tổng số tour' }), el('strong', { text: String(all.length) })]),
      el('div', { className: 'kpi-card' }, [el('span', { text: 'Đang hiển thị' }), el('strong', { className: 'text-ok', text: String(countPub) })]),
      el('div', { className: 'kpi-card' }, [el('span', { text: 'Bản nháp' }), el('strong', { style: { color: 'var(--status-warn-fg)' }, text: String(countDraft) })]),
      el('div', { className: 'kpi-card' }, [el('span', { text: 'Đã ẩn' }), el('strong', { className: 'text-danger', text: String(countHidden) })]),
    );
  }

  if (!tableMount) return;
  const q = normalizeVi(searchText);
  const filtered = all.filter((t) => {
    if (statusFilter !== 'ALL' && t.trang_thai !== statusFilter) return false;
    if (q) {
      const hay = normalizeVi(`${t.ma_tour} ${t.ten} ${t.diem_den?.ten || ''} ${t.diem_den?.tinh_thanh || ''}`);
      return hay.includes(q);
    }
    return true;
  });

  const tbody = el('tbody');
  if (filtered.length === 0) {
    tbody.append(el('tr', {}, el('td', { colspan: '7', className: 'text-muted', text: 'Không có tour nào khớp bộ lọc.' })));
  } else {
    for (const t of filtered) {
      const isHidden = t.trang_thai === 'DA_AN';
      const isDraft = t.trang_thai === 'NHAP';
      tbody.append(
        el('tr', {}, [
          el('th', { scope: 'row' }, [
            el('div', { className: 'flex items-center gap-3' }, [
              el('img', {
                src: assetUrl(t.cover_url),
                alt: '',
                width: '72',
                height: '45',
                style: { 'inline-size': '4.25rem', 'aspect-ratio': '16 / 10', 'object-fit': 'cover', 'border-radius': '6px', flex: 'none' },
              }),
              el('div', {}, [
                el('span', { className: 'badge badge-info', text: t.ma_tour }),
                el('div', { className: 'font-semibold mt-2', style: { 'margin-block-start': '0.2rem' }, text: t.ten }),
              ]),
            ]),
          ]),
          el('td', { 'data-label': 'Điểm đến', text: t.diem_den?.ten || '—' }),
          el('td', { 'data-label': 'Thời lượng', className: 'tabular-nums', text: `${t.so_ngay}N${t.so_dem}Đ` }),
          el('td', { 'data-label': 'Đợt mở bán', className: 'tabular-nums', text: `${t.open_departures}/${t.total_departures} đợt` }),
          el('td', { 'data-label': 'Trạng thái' }, statusPill(t.trang_thai)),
          el('td', { 'data-label': 'Cập nhật', className: 'text-xs text-muted tabular-nums', text: formatDateTimeVN(t.thoi_diem_cap_nhat) }),
          el('td', { 'data-label': 'Thao tác' }, [
            el('div', { className: 'flex flex-wrap gap-2' }, [
              el('a', { href: `tour-editor.html?id=${encodeURIComponent(t.id)}`, className: 'btn btn-outline btn-sm', text: 'Sửa' }),
              el('button', {
                type: 'button',
                className: 'btn btn-secondary btn-sm',
                title: `Thêm đợt khởi hành mới cho ${t.ma_tour}`,
                text: '+ Đợt',
                onClick: () => openAddDepartureDialog(t.id),
              }),
              el('a', { href: `../tour-detail.html?ma=${encodeURIComponent(t.ma_tour)}`, className: 'btn btn-ghost btn-sm', text: 'Xem' }),
              el('button', {
                type: 'button',
                className: 'btn btn-secondary btn-sm',
                text: isHidden || isDraft ? 'Hiển thị' : 'Ẩn',
                onClick: () => {
                  const target = isHidden || isDraft ? 'DANG_HIEN_THI' : 'DA_AN';
                  const res = setTourStatus(t.id, target);
                  if (!res.ok) {
                    showToast(res.error, 'warn', 6500);
                  } else {
                    showToast(`Đã cập nhật "${t.ma_tour}" sang "${target === 'DANG_HIEN_THI' ? 'Đang hiển thị' : 'Đã ẩn'}".`, 'ok');
                    renderTableAndKpi();
                  }
                },
              }),
              el('button', {
                type: 'button',
                className: 'btn btn-danger-outline btn-sm',
                'aria-label': `Xóa tour ${t.ma_tour}`,
                onClick: () => {
                  const res = deleteTour(t.id);
                  if (!res.ok && res.code === 'S-4.1a') {
                    blockedTourId = t.id;
                    blockMsg.textContent = res.error;
                    blockDialog.showModal();
                  } else if (!res.ok) {
                    showToast(res.error, 'danger');
                  } else {
                    showToast(`Đã xóa tour ${t.ma_tour}.`, 'ok');
                    renderTableAndKpi();
                  }
                },
              }, icon('trash', '1em')),
            ]),
          ]),
        ]),
      );
    }
  }

  clear(tableMount);
  tableMount.append(
    el('div', { tabindex: '0', role: 'region', 'aria-labelledby': 'admin-tours-cap', className: 'table-wrapper' }, [
      el('table', { className: 'data-table' }, [
        el('caption', { id: 'admin-tours-cap', text: `Danh sách tour (${filtered.length})` }),
        el('thead', {}, [
          el('tr', {}, [
            el('th', { scope: 'col', text: 'Tour' }),
            el('th', { scope: 'col', text: 'Điểm đến' }),
            el('th', { scope: 'col', text: 'Thời lượng' }),
            el('th', { scope: 'col', text: 'Đợt mở bán' }),
            el('th', { scope: 'col', text: 'Trạng thái' }),
            el('th', { scope: 'col', text: 'Cập nhật cuối' }),
            el('th', { scope: 'col', text: 'Thao tác' }),
          ]),
        ]),
        tbody,
      ]),
    ]),
  );
}

function render() {
  renderAdminSidebar(document.getElementById('admin-sidebar'), 'tours');
  const session = getSession();

  if (session.role !== 'STAFF') {
    currentShellRole = session.role;
    kpiMount = null;
    tableMount = null;
    clear(root);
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

  if (currentShellRole === 'STAFF' && tableMount && root.contains(tableMount)) {
    renderTableAndKpi();
    return;
  }

  currentShellRole = 'STAFF';
  clear(root);
  kpiMount = el('div', { className: 'kpi-row' });
  tableMount = el('div', { id: 'admin-tours-table-mount' });

  const searchInput = el('input', {
    id: 'admin-search-input',
    type: 'search',
    'aria-label': 'Tìm tour theo mã, tên hoặc điểm đến',
    placeholder: 'Tìm mã tour, tên tour, điểm đến...',
    value: searchText,
    style: { 'inline-size': 'min(100%, 22rem)', 'min-block-size': '44px' },
    onInput: (e) => {
      searchText = e.target.value;
      renderTableAndKpi();
    },
  });

  const statusSelect = el('select', {
    id: 'admin-status-select',
    'aria-label': 'Lọc theo trạng thái tour',
    style: { 'inline-size': 'auto', 'min-block-size': '44px' },
    onChange: (e) => {
      statusFilter = e.target.value;
      renderTableAndKpi();
    },
  }, [
    el('option', { value: 'ALL', selected: statusFilter === 'ALL', text: 'Tất cả trạng thái' }),
    el('option', { value: 'DANG_HIEN_THI', selected: statusFilter === 'DANG_HIEN_THI', text: 'Đang hiển thị' }),
    el('option', { value: 'NHAP', selected: statusFilter === 'NHAP', text: 'Nháp' }),
    el('option', { value: 'DA_AN', selected: statusFilter === 'DA_AN', text: 'Đã ẩn' }),
  ]);

  root.append(
    el('div', { className: 'section-head', style: { 'margin-block-end': '0' } }, [
      el('div', {}, [
        el('h1', { text: 'Quản lý nội dung tour' }),
        el('p', { className: 'text-sm text-muted mt-2', text: 'Thêm mới, cập nhật lịch trình, hình ảnh/video, bảng giá, đợt khởi hành và ẩn/hiện tour.' }),
      ]),
      el('div', { className: 'admin-header-actions' }, [
        el('button', {
          type: 'button',
          className: 'btn btn-outline btn-lg',
          text: '+ Thêm đợt khởi hành',
          onClick: () => openAddDepartureDialog(),
        }),
        el('a', { href: 'tour-editor.html', className: 'btn btn-accent btn-lg', text: '+ Thêm tour mới' }),
      ]),
    ]),
    kpiMount,
    el('div', { className: 'flex flex-wrap items-center gap-3' }, [searchInput, statusSelect]),
    tableMount,
  );
  renderTableAndKpi();
}

render();

const urlParams = new URLSearchParams(window.location.search);
if (urlParams.get('action') === 'add-departure' && getSession().role === 'STAFF') {
  const preTourId = urlParams.get('tourId') || '';
  const cleanUrl = new URL(window.location.href);
  cleanUrl.searchParams.delete('action');
  cleanUrl.searchParams.delete('tourId');
  window.history.replaceState({}, '', cleanUrl.toString());
  openAddDepartureDialog(preTourId);
}

window.addEventListener('lv:state-change', render);
