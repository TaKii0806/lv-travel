import { mountShell, renderAdminSidebar } from '../components/shell.js';
import { getSession, getAllToursForAdmin, setTourStatus, deleteTour } from '../store/lv-store.js';
import { el, clear, icon, badge, bindDialogLightDismiss } from '../utils/dom.js';
import { formatDateTimeVN, assetUrl, normalizeVi } from '../utils/format.js';
import { showToast } from '../components/toast.js';

mountShell();
renderAdminSidebar(document.getElementById('admin-sidebar'), 'tours');

const root = document.getElementById('admin-tours-root');
const blockDialog = document.getElementById('delete-block-dialog');
const blockMsg = document.getElementById('delete-block-message');
const hideInsteadBtn = document.getElementById('hide-instead-btn');
bindDialogLightDismiss(blockDialog);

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
      el('a', { href: 'tour-editor.html', className: 'btn btn-accent btn-lg', text: '+ Thêm tour mới' }),
    ]),
    kpiMount,
    el('div', { className: 'flex flex-wrap items-center gap-3' }, [searchInput, statusSelect]),
    tableMount,
  );
  renderTableAndKpi();
}

render();
window.addEventListener('lv:state-change', render);
