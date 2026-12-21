import { mountShell, renderAdminSidebar } from '../components/shell.js';
import {
  getSession,
  getDestinations,
  getAllPois,
  getTourDetail,
  getAllToursForAdmin,
  saveTour,
  evaluatePublishChecklist,
  addDestination,
  addPoi,
  getAppNow,
  getAppDateIso,
} from '../store/lv-store.js';
import { DN04_TEMPLATE, LOCAL_MEDIA_LIBRARY } from '../store/seed-data.js';
import { renderTourDetailView } from '../components/tour-detail-view.js';
import { createRouteMap } from '../components/route-map.js';
import { el, clear, icon, badge, bindDialogLightDismiss, compressImageFile } from '../utils/dom.js';
import { addDaysIso, assetUrl } from '../utils/format.js';
import { showToast } from '../components/toast.js';

mountShell();
renderAdminSidebar(document.getElementById('admin-sidebar'), 'editor');

const root = document.getElementById('editor-root');
const previewDialog = document.getElementById('preview-tour-dialog');
const previewBody = document.getElementById('preview-dialog-body');
bindDialogLightDismiss(previewDialog);
document.getElementById('close-preview-dialog').addEventListener('click', () => previewDialog.close());

const params = new URLSearchParams(window.location.search);
const editId = params.get('id') || '';

let draft = {
  id: null,
  ma_tour: '',
  ten: '',
  diem_den_id: 'dd1',
  loai_tour: 'Biển đảo',
  so_ngay: 3,
  so_dem: 2,
  diem_khoi_hanh: 'Hà Nội',
  phuong_tien: 'Máy bay',
  diem_noi_bat: '',
  mo_ta_tong_quan: '',
  luu_y: [],
  dich_vu_bao_gom: [],
  dich_vu_khong_bao_gom: [],
  phu_thu: [],
  chinh_sach_huy: [
    { moc: 'Trước 15 ngày khởi hành', phi: '10%', ghi_chu: 'Phí giữ chỗ' },
    { moc: 'Từ 7 đến 14 ngày trước khởi hành', phi: '50%', ghi_chu: 'Chốt dịch vụ' },
    { moc: 'Dưới 7 ngày trước khởi hành', phi: '100%', ghi_chu: 'Không hoàn tiền' },
  ],
  trang_thai: 'NHAP',
  lich_trinh: [
    { ngay_thu: 1, tieu_de: '', hoat_dong: '', bua_an: 'Trưa, tối', noi_luu_tru: '', diem_tham_quan_ids: [] },
  ],
  tu_lieu: [],
  dot_khoi_hanh: [],
};

let alertMsg = '';
let alertVariant = 'info';
let showAddDestForm = false;
let showAddPoiForm = false;
let newPoiDayIdx = 0;

if (editId) {
  const existing = getTourDetail(editId, { includeHidden: true });
  if (existing.found) {
    const t = existing.tour;
    draft = {
      id: t.id,
      ma_tour: t.ma_tour,
      ten: t.ten,
      diem_den_id: t.diem_den_id,
      loai_tour: t.loai_tour,
      so_ngay: t.so_ngay,
      so_dem: t.so_dem,
      diem_khoi_hanh: t.diem_khoi_hanh,
      phuong_tien: t.phuong_tien,
      diem_noi_bat: t.diem_noi_bat || '',
      mo_ta_tong_quan: t.mo_ta_tong_quan || '',
      luu_y: Array.isArray(t.luu_y) ? t.luu_y.slice() : [],
      dich_vu_bao_gom: (t.dich_vu_bao_gom || []).slice(),
      dich_vu_khong_bao_gom: (t.dich_vu_khong_bao_gom || []).slice(),
      phu_thu: (t.phu_thu || []).map((p) => ({ ...p })),
      chinh_sach_huy: (t.chinh_sach_huy || []).map((c) => ({ ...c })),
      trang_thai: t.trang_thai,
      lich_trinh: (t.lich_trinh || []).map((l) => ({
        ngay_thu: l.ngay_thu,
        tieu_de: l.tieu_de,
        hoat_dong: l.hoat_dong,
        bua_an: l.bua_an || '',
        noi_luu_tru: l.noi_luu_tru || '',
        diem_tham_quan_ids: (l.diem_tham_quan || []).map((p) => p.id),
      })),
      tu_lieu: (t.tu_lieu || []).map((m) => ({ ...m })),
      dot_khoi_hanh: (t.dot_khoi_hanh || []).map((d) => ({ ...d })),
    };
  }
}

let checklistMount = null;

function updateChecklist() {
  if (!checklistMount) return;
  const check = evaluatePublishChecklist(draft);
  clear(checklistMount);
  checklistMount.append(
    el('h2', { style: { 'font-size': '1rem' }, text: 'Điều kiện công khai tour' }),
    el('p', {
      className: 'text-xs text-muted',
      text: check.ready
        ? 'Đã đủ 7/7 mục bắt buộc. Sẵn sàng công khai lên website!'
        : `Còn thiếu ${check.missing.length} mục. Nếu bấm Công khai, hệ thống sẽ giữ tour ở trạng thái "Nháp".`,
    }),
    el('ul', { style: { display: 'grid', gap: '0.55rem' } },
      check.items.map((item) =>
        el('li', { className: `checklist-item ${item.ok ? 'is-ok' : 'is-missing'}` }, [
          icon(item.ok ? 'check' : 'x', '1em'),
          el('span', { text: item.label }),
        ]),
      ),
    ),
  );
}

function openPreview() {
  const allPois = getAllPois();
  const dest = getDestinations().find((d) => d.id === draft.diem_den_id);
  const previewTour = {
    ...draft,
    diem_den: dest,
    thoi_diem_cap_nhat: getAppNow().toISOString(),
    lich_trinh: draft.lich_trinh.map((l, idx) => ({
      ...l,
      ngay_thu: idx + 1,
      diem_tham_quan: (l.diem_tham_quan_ids || [])
        .map((pid) => allPois.find((p) => p.id === pid))
        .filter(Boolean),
    })),
    review_stats: { count: 0, avg: null, distribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 }, criteria: null },
    reviews: [],
  };
  renderTourDetailView(previewBody, previewTour, { preview: true });
  previewDialog.showModal();
}

function handleSave(publish) {
  alertMsg = '';
  const res = saveTour(draft, { publish });
  if (res.blockedPublish) {
    draft.id = res.tour.id;
    draft.trang_thai = 'NHAP';
    const url = new URL(window.location.href);
    url.searchParams.set('id', draft.id);
    window.history.replaceState({}, '', url.toString());
    alertVariant = 'warn';
    const missingText = res.checklist.missing.map((m) => m.label).join('; ');
    alertMsg = `${res.error} Các mục còn thiếu: ${missingText}.`;
    showToast('Thiếu nội dung bắt buộc — đã lưu ở trạng thái "Nháp".', 'warn', 6500);
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }
  if (!res.ok) {
    alertVariant = 'danger';
    alertMsg = res.error;
    showToast(res.error, 'danger', 6500);
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }
  draft.id = res.tour.id;
  draft.trang_thai = res.tour.trang_thai;
  alertVariant = 'ok';
  alertMsg = publish
    ? `Đã công khai tour ${res.tour.ma_tour} thành công! Khách hàng đã có thể tìm thấy tour trên trang công khai.`
    : `Đã lưu bản nháp tour ${res.tour.ma_tour}.`;
  showToast(alertMsg, 'ok');
  render();
  if (draft.id) {
    const url = new URL(window.location.href);
    url.searchParams.set('id', draft.id);
    window.history.replaceState({}, '', url.toString());
  }
}

function render() {
  renderAdminSidebar(document.getElementById('admin-sidebar'), 'editor');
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

  const destinations = getDestinations();
  const allPois = getAllPois();

  // Sticky top action bar
  const stBadge = draft.trang_thai === 'DANG_HIEN_THI'
    ? badge('Đang hiển thị', 'ok', 'check')
    : draft.trang_thai === 'DA_AN'
      ? badge('Đã ẩn', 'danger', 'x')
      : badge('Nháp', 'warn', 'edit');

  const actionBar = el('div', { className: 'editor-action-bar' }, [
    el('div', { className: 'flex flex-wrap items-center gap-2' }, [
      el('a', { href: 'tours.html', className: 'btn btn-ghost btn-sm', text: '← Danh sách' }),
      el('strong', { text: draft.id ? `Sửa tour ${draft.ma_tour}` : 'Thêm tour mới' }),
      stBadge,
    ]),
    el('div', { className: 'flex flex-wrap gap-2' }, [
      el('button', { type: 'button', className: 'btn btn-secondary btn-sm', onClick: () => handleSave(false) }, 'Lưu nháp'),
      el('button', { type: 'button', className: 'btn btn-outline btn-sm', onClick: openPreview }, [icon('eye', '1em'), 'Xem trước']),
      el('button', { type: 'button', className: 'btn btn-accent btn-sm', onClick: () => handleSave(true) }, draft.trang_thai === 'DANG_HIEN_THI' ? 'Cập nhật công khai' : 'Công khai tour'),
    ]),
  ]);

  const alertEl = alertMsg
    ? el('div', { className: `banner banner-${alertVariant}`, role: alertVariant === 'danger' ? 'alert' : 'status' }, [
        icon(alertVariant === 'ok' ? 'check' : 'alert', '1.15em'),
        el('div', {}, [
          el('span', { text: alertMsg }),
          alertVariant === 'ok' && draft.trang_thai === 'DANG_HIEN_THI'
            ? el('a', {
                href: `../tour-detail.html?ma=${encodeURIComponent(draft.ma_tour)}`,
                className: 'font-semibold',
                style: { 'margin-inline-start': '0.5rem', 'text-decoration': 'underline' },
                text: 'Mở trang công khai →',
              })
            : null,
        ]),
      ])
    : null;

  // SECTION 1: General Info
  const secBasic = el('section', { className: 'card card-pad', style: { display: 'grid', gap: 'var(--space-4)' } }, [
    el('h2', { style: { 'font-size': '1.15rem' }, text: '1. Thông tin chung' }),
    el('div', { className: 'form-grid-3' }, [
      el('div', { className: 'field' }, [
        el('label', { for: 'ed-code', text: 'Mã tour *' }),
        el('input', {
          type: 'text', id: 'ed-code', value: draft.ma_tour, placeholder: 'vd: DN04',
          onInput: (e) => { draft.ma_tour = e.target.value.toUpperCase(); updateChecklist(); },
        }),
      ]),
      el('div', { className: 'field' }, [
        el('div', { className: 'flex items-center justify-between gap-2', style: { 'flex-wrap': 'nowrap' } }, [
          el('label', { for: 'ed-dest', text: 'Điểm đến *', style: { 'white-space': 'nowrap' } }),
          el('button', {
            type: 'button',
            className: 'btn btn-ghost btn-sm',
            style: { 'min-block-size': '24px', padding: '0 0.35rem', 'font-size': '0.75rem', 'white-space': 'nowrap', 'flex-shrink': '0' },
            text: showAddDestForm ? 'Đóng' : '+ Thêm mới',
            onClick: () => { showAddDestForm = !showAddDestForm; render(); },
          }),
        ]),
        el('select', {
          id: 'ed-dest',
          onChange: (e) => { draft.diem_den_id = e.target.value; render(); },
        }, destinations.map((d) => el('option', { value: d.id, selected: draft.diem_den_id === d.id, text: `${d.ten} (${d.tinh_thanh})` }))),
      ]),
      el('div', { className: 'field' }, [
        el('label', { for: 'ed-type', text: 'Loại tour *' }),
        el('select', {
          id: 'ed-type',
          onChange: (e) => { draft.loai_tour = e.target.value; updateChecklist(); },
        }, ['Biển', 'Biển đảo', 'Núi', 'Văn hóa'].map((lt) => el('option', { value: lt, selected: draft.loai_tour === lt, text: lt }))),
      ]),
    ]),
    showAddDestForm
      ? el('div', { className: 'field-group-box', style: { display: 'grid', gap: 'var(--space-3)', background: 'var(--surface-page)' } }, [
          el('strong', { className: 'text-sm', text: 'Thêm địa điểm mới' }),
          el('div', { className: 'form-grid-2' }, [
            el('div', { className: 'field' }, [
              el('label', { for: 'new-dest-name', text: 'Tên địa điểm *' }),
              el('input', { type: 'text', id: 'new-dest-name', placeholder: 'vd: Đà Lạt, Ninh Bình, Quy Nhơn...' }),
            ]),
            el('div', { className: 'field' }, [
              el('label', { for: 'new-dest-province', text: 'Tỉnh / Thành phố *' }),
              el('input', { type: 'text', id: 'new-dest-province', placeholder: 'vd: Lâm Đồng, Ninh Bình...' }),
            ]),
          ]),
          el('div', { className: 'flex flex-wrap gap-2' }, [
            el('button', {
              type: 'button',
              className: 'btn btn-primary btn-sm',
              text: 'Lưu địa điểm',
              onClick: () => {
                const ten = document.getElementById('new-dest-name')?.value || '';
                const tinh = document.getElementById('new-dest-province')?.value || '';
                const res = addDestination({ ten, tinh_thanh: tinh });
                if (!res.ok) {
                  showToast(res.error, 'danger');
                  return;
                }
                draft.diem_den_id = res.destination.id;
                showAddDestForm = false;
                showToast(`Đã thêm địa điểm "${res.destination.ten} (${res.destination.tinh_thanh})".`, 'ok');
                render();
              },
            }),
            el('button', {
              type: 'button',
              className: 'btn btn-secondary btn-sm',
              text: 'Hủy',
              onClick: () => { showAddDestForm = false; render(); },
            }),
          ]),
        ])
      : null,
    el('div', { className: 'field' }, [
      el('label', { for: 'ed-name', text: 'Tên tour *' }),
      el('input', {
        type: 'text', id: 'ed-name', value: draft.ten, placeholder: 'vd: Đà Nẵng – Cù Lao Chàm – Hội An',
        onInput: (e) => { draft.ten = e.target.value; updateChecklist(); },
      }),
    ]),
    el('div', { className: 'form-grid-3' }, [
      el('div', { className: 'field' }, [
        el('label', { for: 'ed-days', text: 'Số ngày *' }),
        el('input', {
          type: 'number', id: 'ed-days', min: '1', value: String(draft.so_ngay),
          onInput: (e) => { draft.so_ngay = Number(e.target.value) || 1; updateChecklist(); },
        }),
      ]),
      el('div', { className: 'field' }, [
        el('label', { for: 'ed-nights', text: 'Số đêm (≤ số ngày) *' }),
        el('input', {
          type: 'number', id: 'ed-nights', min: '0', value: String(draft.so_dem),
          onInput: (e) => { draft.so_dem = Number(e.target.value); updateChecklist(); },
        }),
      ]),
      el('div', { className: 'field' }, [
        el('label', { for: 'ed-origin', text: 'Điểm khởi hành *' }),
        el('input', {
          type: 'text', id: 'ed-origin', value: draft.diem_khoi_hanh,
          onInput: (e) => { draft.diem_khoi_hanh = e.target.value; updateChecklist(); },
        }),
      ]),
    ]),
    el('div', { className: 'form-grid-2' }, [
      el('div', { className: 'field' }, [
        el('label', { for: 'ed-vehicle', text: 'Phương tiện di chuyển *' }),
        el('select', {
          id: 'ed-vehicle',
          onChange: (e) => { draft.phuong_tien = e.target.value; updateChecklist(); },
        }, ['Máy bay', 'Ô tô', 'Xe giường nằm'].map((v) => el('option', { value: v, selected: draft.phuong_tien === v, text: v }))),
      ]),
      el('div', { className: 'field' }, [
        el('label', { for: 'ed-highlights', text: 'Điểm nổi bật (mỗi dòng 1 ý)' }),
        el('textarea', {
          id: 'ed-highlights', rows: '2', text: draft.diem_noi_bat,
          placeholder: 'Mỗi dòng là một điểm nhấn của hành trình...',
          onInput: (e) => { draft.diem_noi_bat = e.target.value; },
        }),
      ]),
    ]),
    el('div', { className: 'field' }, [
      el('label', { for: 'ed-overview', text: 'Mô tả tổng quan chương trình' }),
      el('textarea', {
        id: 'ed-overview', rows: '3', text: draft.mo_ta_tong_quan,
        placeholder: 'Giới thiệu ngắn gọn về trải nghiệm, nhịp di chuyển và đối tượng phù hợp của tour...',
        onInput: (e) => { draft.mo_ta_tong_quan = e.target.value; },
      }),
    ]),
  ]);

  // SECTION 2: Itinerary & Mini Map
  const miniMapObj = createRouteMap(
    draft.lich_trinh.map((l, i) => ({
      ngay_thu: i + 1,
      diem_tham_quan: (l.diem_tham_quan_ids || []).map((pid) => allPois.find((p) => p.id === pid)).filter(Boolean),
    })),
    { mini: true },
  );

  const dayCards = draft.lich_trinh.map((day, idx) =>
    el('fieldset', { className: 'field-group-box', style: { display: 'grid', gap: 'var(--space-3)' } }, [
      el('legend', { text: `Ngày ${idx + 1}` }),
      el('div', { className: 'flex justify-between items-center gap-2' }, [
        el('span', { className: 'text-xs text-muted', text: 'Điền tiêu đề, hoạt động, bữa ăn, nơi lưu trú và chọn điểm tham quan trên bản đồ.' }),
        draft.lich_trinh.length > 1
          ? el('button', {
              type: 'button',
              className: 'btn btn-ghost btn-sm text-danger',
              text: 'Xóa ngày',
              onClick: () => { draft.lich_trinh.splice(idx, 1); render(); },
            })
          : null,
      ]),
      el('div', { className: 'field' }, [
        el('label', { for: `day-title-${idx}`, text: 'Tiêu đề ngày *' }),
        el('input', {
          type: 'text', id: `day-title-${idx}`, value: day.tieu_de,
          placeholder: 'vd: Khám phá biển đảo Cù Lao Chàm',
          onInput: (e) => { day.tieu_de = e.target.value; updateChecklist(); },
        }),
      ]),
      el('div', { className: 'field' }, [
        el('label', { for: `day-act-${idx}`, text: 'Hoạt động chi tiết *' }),
        el('textarea', {
          id: `day-act-${idx}`, rows: '2', text: day.hoat_dong,
          onInput: (e) => { day.hoat_dong = e.target.value; updateChecklist(); },
        }),
      ]),
      el('div', { className: 'form-grid-2' }, [
        el('div', { className: 'field' }, [
          el('label', { for: `day-meal-${idx}`, text: 'Bữa ăn' }),
          el('input', { type: 'text', id: `day-meal-${idx}`, value: day.bua_an, placeholder: 'Sáng, trưa, tối', onInput: (e) => { day.bua_an = e.target.value; } }),
        ]),
        el('div', { className: 'field' }, [
          el('label', { for: `day-hotel-${idx}`, text: 'Nơi lưu trú' }),
          el('input', { type: 'text', id: `day-hotel-${idx}`, value: day.noi_luu_tru, placeholder: 'Khách sạn 4 sao...', onInput: (e) => { day.noi_luu_tru = e.target.value; } }),
        ]),
      ]),
      el('div', {}, [
        el('div', { className: 'flex flex-wrap items-center justify-between gap-2' }, [
          el('span', { className: 'field-label', text: 'Điểm tham quan (tọa độ bản đồ)' }),
          el('button', {
            type: 'button',
            className: 'btn btn-ghost btn-sm',
            style: { 'min-block-size': '28px', padding: '0 0.45rem', 'font-size': '0.78rem' },
            text: '+ Thêm điểm tham quan',
            onClick: () => {
              newPoiDayIdx = idx;
              showAddPoiForm = true;
              render();
            },
          }),
        ]),
        (() => {
          const filteredPois = allPois.filter(
            (p) => p.diem_den_id === draft.diem_den_id || (day.diem_tham_quan_ids || []).includes(p.id),
          );
          if (filteredPois.length === 0) {
            return el('p', {
              className: 'text-xs text-muted mt-2',
              text: 'Địa điểm này chưa có điểm tham quan nào. Bấm "+ Thêm điểm tham quan" để tạo mới và hiển thị trên bản đồ.',
            });
          }
          return el('div', { className: 'flex flex-wrap gap-2 mt-2' },
            filteredPois.map((poi) =>
              el('label', { className: 'poi-chip', style: { cursor: 'pointer' } }, [
                el('input', {
                  type: 'checkbox',
                  checked: (day.diem_tham_quan_ids || []).includes(poi.id),
                  onChange: (e) => {
                    const arr = new Set(day.diem_tham_quan_ids || []);
                    if (e.target.checked) arr.add(poi.id);
                    else arr.delete(poi.id);
                    day.diem_tham_quan_ids = [...arr];
                    render();
                  },
                }),
                poi.ten,
              ]),
            ),
          );
        })(),
      ]),
    ]),
  );

  const addPoiBox = showAddPoiForm
    ? el('div', { className: 'field-group-box', style: { display: 'grid', gap: 'var(--space-3)', background: 'var(--surface-page)' } }, [
        el('strong', { className: 'text-sm', text: 'Thêm điểm tham quan mới' }),
        el('div', { className: 'form-grid-2' }, [
          el('div', { className: 'field' }, [
            el('label', { for: 'new-poi-name', text: 'Tên điểm tham quan *' }),
            el('input', { type: 'text', id: 'new-poi-name', placeholder: 'vd: Hồ Xuân Hương, Tràng An...' }),
          ]),
          el('div', { className: 'field' }, [
            el('label', { for: 'new-poi-day', text: 'Gắn vào ngày' }),
            el('select', { id: 'new-poi-day' },
              draft.lich_trinh.map((_, i) =>
                el('option', { value: String(i), selected: i === Math.min(newPoiDayIdx, draft.lich_trinh.length - 1), text: `Ngày ${i + 1}` }),
              ),
            ),
          ]),
        ]),
        el('div', { className: 'form-grid-2' }, [
          el('div', { className: 'field' }, [
            el('label', { for: 'new-poi-lat', text: 'Vĩ độ (tùy chọn)' }),
            el('input', { type: 'text', inputmode: 'decimal', id: 'new-poi-lat', placeholder: 'Để trống sẽ tự định vị theo địa điểm' }),
          ]),
          el('div', { className: 'field' }, [
            el('label', { for: 'new-poi-lng', text: 'Kinh độ (tùy chọn)' }),
            el('input', { type: 'text', inputmode: 'decimal', id: 'new-poi-lng', placeholder: 'vd: 108.4583' }),
          ]),
        ]),
        el('div', { className: 'flex flex-wrap gap-2' }, [
          el('button', {
            type: 'button',
            className: 'btn btn-primary btn-sm',
            text: 'Lưu điểm tham quan',
            onClick: () => {
              const ten = document.getElementById('new-poi-name')?.value || '';
              const targetIdx = Number(document.getElementById('new-poi-day')?.value || 0);
              const viDo = document.getElementById('new-poi-lat')?.value?.trim() || '';
              const kinhDo = document.getElementById('new-poi-lng')?.value?.trim() || '';
              const res = addPoi({ ten, diem_den_id: draft.diem_den_id, vi_do: viDo, kinh_do: kinhDo });
              if (!res.ok) {
                showToast(res.error, 'danger');
                return;
              }
              const targetDay = draft.lich_trinh[targetIdx];
              if (targetDay) {
                const set = new Set(targetDay.diem_tham_quan_ids || []);
                set.add(res.poi.id);
                targetDay.diem_tham_quan_ids = [...set];
              }
              showAddPoiForm = false;
              showToast(`Đã thêm điểm tham quan "${res.poi.ten}".`, 'ok');
              render();
            },
          }),
          el('button', {
            type: 'button',
            className: 'btn btn-secondary btn-sm',
            text: 'Hủy',
            onClick: () => { showAddPoiForm = false; render(); },
          }),
        ]),
      ])
    : null;

  const secItinerary = el('section', { className: 'card card-pad', style: { display: 'grid', gap: 'var(--space-4)' } }, [
    el('div', { className: 'flex flex-wrap justify-between items-center gap-2' }, [
      el('h2', { style: { 'font-size': '1.15rem' }, text: '2. Lịch trình từng ngày & bản đồ' }),
      el('div', { className: 'flex flex-wrap gap-2' }, [
        el('button', {
          type: 'button',
          className: 'btn btn-secondary btn-sm',
          text: '+ Thêm điểm tham quan',
          onClick: () => {
            newPoiDayIdx = 0;
            showAddPoiForm = !showAddPoiForm;
            render();
          },
        }),
        el('button', {
          type: 'button',
          className: 'btn btn-outline btn-sm',
          text: '+ Thêm ngày lịch trình',
          onClick: () => {
            draft.lich_trinh.push({ ngay_thu: draft.lich_trinh.length + 1, tieu_de: '', hoat_dong: '', bua_an: 'Sáng, trưa, tối', noi_luu_tru: '', diem_tham_quan_ids: [] });
            render();
          },
        }),
      ]),
    ]),
    addPoiBox,
    ...dayCards,
    miniMapObj.element,
  ].filter(Boolean));

  // SECTION 3: Media Gallery (upload + local picker + S-1.2a validation)
  const mediaErrorEl = el('div', { className: 'banner banner-danger', role: 'alert', hidden: true });
  const fileInput = el('input', {
    type: 'file',
    id: 'ed-media-upload',
    accept: 'image/jpeg,image/png,image/webp,video/mp4,video/webm',
    multiple: true,
    onChange: async (e) => {
      mediaErrorEl.hidden = true;
      const files = [...(e.target.files || [])];
      const allowedImg = ['image/jpeg', 'image/png', 'image/webp'];
      const allowedVid = ['video/mp4', 'video/webm'];
      for (const file of files) {
        const isImg = allowedImg.includes(file.type);
        const isVid = allowedVid.includes(file.type);
        if (!isImg && !isVid) {
          mediaErrorEl.hidden = false;
          clear(mediaErrorEl);
          mediaErrorEl.append(icon('alert', '1.1em'), `Tệp "${file.name}" sai định dạng. Chỉ hỗ trợ JPG/PNG/WebP hoặc MP4/WebM.`);
          continue;
        }
        const limitMb = isVid ? 20 : 5;
        if (file.size > limitMb * 1024 * 1024) {
          mediaErrorEl.hidden = false;
          clear(mediaErrorEl);
          mediaErrorEl.append(icon('alert', '1.1em'), `Tệp "${file.name}" quá dung lượng tối đa ${limitMb}MB.`);
          continue;
        }
        if (isImg) {
          try {
            const dataUrl = await compressImageFile(file);
            const isFirstImg = !draft.tu_lieu.some((m) => m.loai === 'ANH' && m.la_anh_bia);
            draft.tu_lieu.push({
              loai: 'ANH',
              duong_dan: dataUrl,
              chu_thich: file.name.replace(/\.[^.]+$/, ''),
              la_anh_bia: isFirstImg,
            });
            render();
          } catch {
            mediaErrorEl.hidden = false;
            clear(mediaErrorEl);
            mediaErrorEl.append(icon('alert', '1.1em'), `Không thể xử lý tệp ảnh "${file.name}".`);
          }
        } else {
          const reader = new FileReader();
          reader.onload = () => {
            draft.tu_lieu.push({
              loai: 'VIDEO',
              duong_dan: String(reader.result),
              chu_thich: file.name.replace(/\.[^.]+$/, ''),
              la_anh_bia: false,
            });
            render();
          };
          reader.readAsDataURL(file);
        }
      }
      e.target.value = '';
    },
  });

  const mediaTiles = draft.tu_lieu.map((m, idx) =>
    el('div', { className: `media-tile ${m.la_anh_bia ? 'is-cover' : ''}` }, [
      m.loai === 'VIDEO'
        ? el('video', { src: assetUrl(m.duong_dan), muted: true, controls: true, width: '320', height: '200' })
        : el('img', { src: assetUrl(m.duong_dan), alt: m.chu_thich || '', width: '320', height: '200' }),
      el('div', { className: 'media-tile-body' }, [
        el('input', {
          type: 'text',
          value: m.chu_thich || '',
          placeholder: 'Chú thích...',
          style: { 'min-block-size': '34px', 'font-size': '0.8rem', padding: '0.25rem 0.45rem' },
          onInput: (e) => { m.chu_thich = e.target.value; },
        }),
        el('div', { className: 'flex flex-wrap gap-1 justify-between items-center' }, [
          m.loai === 'ANH'
            ? el('button', {
                type: 'button',
                className: `btn btn-sm ${m.la_anh_bia ? 'btn-primary' : 'btn-secondary'}`,
                style: { 'min-block-size': '30px', 'padding-inline': '0.45rem' },
                text: m.la_anh_bia ? 'Ảnh bìa' : 'Đặt bìa',
                onClick: () => {
                  draft.tu_lieu.forEach((x) => { x.la_anh_bia = false; });
                  m.la_anh_bia = true;
                  render();
                },
              })
            : badge('Video', 'info'),
          el('button', {
            type: 'button',
            className: 'btn btn-ghost btn-sm text-danger',
            style: { 'min-block-size': '30px', 'padding-inline': '0.45rem' },
            'aria-label': 'Xóa tư liệu',
            onClick: () => { draft.tu_lieu.splice(idx, 1); render(); },
          }, icon('trash', '0.95em')),
        ]),
      ]),
    ]),
  );

  const sampleMediaPicker = el('select', {
    'aria-label': 'Chọn tư liệu từ kho mẫu local',
    style: { 'inline-size': '100%', 'max-inline-size': '22rem', 'min-block-size': '40px' },
    onChange: (e) => {
      const idx = Number(e.target.value);
      if (Number.isNaN(idx) || idx < 0) return;
      const pick = LOCAL_MEDIA_LIBRARY[idx];
      if (!pick) return;
      const isFirstImg = pick.loai === 'ANH' && !draft.tu_lieu.some((m) => m.loai === 'ANH' && m.la_anh_bia);
      draft.tu_lieu.push({ ...pick, la_anh_bia: isFirstImg });
      e.target.value = '-1';
      render();
    },
  }, [
    el('option', { value: '-1', text: '+ Thêm nhanh từ kho ảnh/video local' }),
    ...LOCAL_MEDIA_LIBRARY.map((m, i) => el('option', { value: String(i), text: `[${m.loai}] ${m.chu_thich}` })),
  ]);

  const secMedia = el('section', { className: 'card card-pad', style: { display: 'grid', gap: 'var(--space-4)' } }, [
    el('h2', { style: { 'font-size': '1.15rem' }, text: '3. Thư viện ảnh & video (tối thiểu 3 ảnh)' }),
    mediaErrorEl,
    el('div', { className: 'flex flex-wrap items-center gap-3' }, [
      el('div', { className: 'field', style: { flex: '1 1 16rem' } }, [
        el('label', { for: 'ed-media-upload', className: 'text-xs', text: 'Tải tệp từ máy (JPG/PNG/WebP ≤ 5MB, MP4/WebM ≤ 20MB)' }),
        fileInput,
      ]),
      sampleMediaPicker,
    ]),
    draft.tu_lieu.length > 0
      ? el('div', { className: 'media-grid' }, mediaTiles)
      : el('p', { className: 'text-sm text-muted', text: 'Chưa có ảnh/video nào. Hãy tải lên hoặc chọn từ kho mẫu local.' }),
  ]);

  // SECTION 4: Services, Surcharges, Policy
  const secTerms = el('section', { className: 'card card-pad', style: { display: 'grid', gap: 'var(--space-4)' } }, [
    el('h2', { style: { 'font-size': '1.15rem' }, text: '4. Dịch vụ, phụ thu & chính sách hủy' }),
    el('div', { className: 'form-grid-2' }, [
      el('div', { className: 'field' }, [
        el('label', { for: 'ed-inc', text: 'Dịch vụ bao gồm (mỗi dòng 1 mục) *' }),
        el('textarea', {
          id: 'ed-inc', rows: '4', text: draft.dich_vu_bao_gom.join('\n'),
          placeholder: 'Vé máy bay khứ hồi\nKhách sạn 4 sao\n7 bữa ăn chính...',
          onInput: (e) => { draft.dich_vu_bao_gom = e.target.value.split('\n'); updateChecklist(); },
        }),
      ]),
      el('div', { className: 'field' }, [
        el('label', { for: 'ed-exc', text: 'Dịch vụ không bao gồm (mỗi dòng 1 mục) *' }),
        el('textarea', {
          id: 'ed-exc', rows: '4', text: draft.dich_vu_khong_bao_gom.join('\n'),
          placeholder: 'Chi tiêu cá nhân\nĐồ uống gọi thêm...',
          onInput: (e) => { draft.dich_vu_khong_bao_gom = e.target.value.split('\n'); updateChecklist(); },
        }),
      ]),
    ]),
    el('div', {}, [
      el('div', { className: 'flex justify-between items-center mb-2' }, [
        el('span', { className: 'field-label', text: 'Các khoản phụ thu tùy chọn' }),
        el('button', {
          type: 'button',
          className: 'btn btn-outline btn-sm',
          text: '+ Thêm phụ thu',
          onClick: () => { draft.phu_thu.push({ ten: '', gia: 0 }); render(); },
        }),
      ]),
      ...draft.phu_thu.map((pt, idx) =>
        el('div', { className: 'flex flex-wrap gap-2 mb-2 items-center' }, [
          el('input', { type: 'text', value: pt.ten, placeholder: 'Tên phụ thu (vd: Phòng đơn)', style: { flex: '1 1 12rem' }, onInput: (e) => { pt.ten = e.target.value; } }),
          el('input', { type: 'number', value: String(pt.gia), placeholder: 'Số tiền (VND)', style: { 'inline-size': '10rem' }, onInput: (e) => { pt.gia = Number(e.target.value) || 0; } }),
          el('button', { type: 'button', className: 'btn btn-ghost btn-sm text-danger', onClick: () => { draft.phu_thu.splice(idx, 1); render(); } }, icon('trash', '1em')),
        ]),
      ),
    ]),
    el('div', {}, [
      el('div', { className: 'flex justify-between items-center mb-2' }, [
        el('span', { className: 'field-label', text: 'Chính sách hủy theo mốc thời gian *' }),
        el('button', {
          type: 'button',
          className: 'btn btn-outline btn-sm',
          text: '+ Thêm mốc',
          onClick: () => { draft.chinh_sach_huy.push({ moc: '', phi: '', ghi_chu: '' }); render(); },
        }),
      ]),
      ...draft.chinh_sach_huy.map((c, idx) =>
        el('div', { className: 'form-grid-3 mb-2', style: { 'align-items': 'center' } }, [
          el('input', { type: 'text', value: c.moc, placeholder: 'Mốc (vd: Trước 15 ngày)', onInput: (e) => { c.moc = e.target.value; updateChecklist(); } }),
          el('input', { type: 'text', value: c.phi, placeholder: 'Phí (vd: 10%)', onInput: (e) => { c.phi = e.target.value; updateChecklist(); } }),
          el('div', { className: 'flex gap-2' }, [
            el('input', { type: 'text', value: c.ghi_chu || '', placeholder: 'Ghi chú...', onInput: (e) => { c.ghi_chu = e.target.value; } }),
            el('button', { type: 'button', className: 'btn btn-ghost btn-sm text-danger', onClick: () => { draft.chinh_sach_huy.splice(idx, 1); render(); } }, icon('trash', '1em')),
          ]),
        ]),
      ),
    ]),
  ]);

  // SECTION 5: Departures (S-3, S-3.1a)
  const dotCards = draft.dot_khoi_hanh.map((d, idx) => {
    const booked = d.id ? Math.max(0, (d.so_cho_toi_da || 0) - (d.so_cho_con_trong ?? d.so_cho_toi_da ?? 0)) : 0;
    return el('fieldset', { className: 'field-group-box', style: { display: 'grid', gap: 'var(--space-3)' } }, [
      el('legend', { text: `Đợt khởi hành #${idx + 1}${booked > 0 ? ` (đã đặt ${booked} chỗ)` : ''}` }),
      el('div', { className: 'form-grid-3' }, [
        el('div', { className: 'field' }, [
          el('label', { for: `dot-di-${idx}`, text: 'Ngày đi *' }),
          el('input', {
            type: 'date', id: `dot-di-${idx}`, value: d.ngay_di,
            onChange: (e) => {
              d.ngay_di = e.target.value;
              if (!d.ngay_ve || d.ngay_ve < d.ngay_di) {
                d.ngay_ve = addDaysIso(d.ngay_di, Math.max(0, (draft.so_ngay || 1) - 1));
                render();
              }
              updateChecklist();
            },
          }),
        ]),
        el('div', { className: 'field' }, [
          el('label', { for: `dot-ve-${idx}`, text: 'Ngày về (≥ ngày đi) *' }),
          el('input', {
            type: 'date', id: `dot-ve-${idx}`, value: d.ngay_ve,
            onChange: (e) => { d.ngay_ve = e.target.value; updateChecklist(); },
          }),
        ]),
        el('div', { className: 'field' }, [
          el('label', { for: `dot-max-${idx}`, text: `Số chỗ tối đa (≥ ${booked}) *` }),
          el('input', {
            type: 'number', id: `dot-max-${idx}`, min: '1', value: String(d.so_cho_toi_da),
            onInput: (e) => { d.so_cho_toi_da = Number(e.target.value) || 0; updateChecklist(); },
          }),
        ]),
      ]),
      el('div', { className: 'form-grid-3' }, [
        el('div', { className: 'field' }, [
          el('label', { for: `dot-nl-${idx}`, text: 'Giá Người lớn (VND) *' }),
          el('input', { type: 'number', id: `dot-nl-${idx}`, min: '0', step: '10000', value: String(d.gia_nguoi_lon), onInput: (e) => { d.gia_nguoi_lon = Number(e.target.value) || 0; updateChecklist(); } }),
        ]),
        el('div', { className: 'field' }, [
          el('label', { for: `dot-te-${idx}`, text: 'Giá Trẻ em (VND) *' }),
          el('input', { type: 'number', id: `dot-te-${idx}`, min: '0', step: '10000', value: String(d.gia_tre_em), onInput: (e) => { d.gia_tre_em = Number(e.target.value) || 0; updateChecklist(); } }),
        ]),
        el('div', { className: 'field' }, [
          el('label', { for: `dot-eb-${idx}`, text: 'Giá Em bé (VND) *' }),
          el('input', { type: 'number', id: `dot-eb-${idx}`, min: '0', step: '10000', value: String(d.gia_em_be), onInput: (e) => { d.gia_em_be = Number(e.target.value) || 0; updateChecklist(); } }),
        ]),
      ]),
      el('div', { className: 'flex flex-wrap justify-between items-center gap-2' }, [
        el('select', {
          'aria-label': `Trạng thái đợt ${idx + 1}`,
          style: { 'inline-size': 'auto', 'min-block-size': '38px' },
          onChange: (e) => { d.trang_thai = e.target.value; updateChecklist(); },
        }, [
          el('option', { value: 'MO_BAN', selected: d.trang_thai === 'MO_BAN', text: 'Mở bán' }),
          el('option', { value: 'HET_CHO', selected: d.trang_thai === 'HET_CHO', text: 'Hết chỗ' }),
          el('option', { value: 'DA_DONG', selected: d.trang_thai === 'DA_DONG', text: 'Đã đóng' }),
        ]),
        booked === 0
          ? el('button', { type: 'button', className: 'btn btn-ghost btn-sm text-danger', text: 'Xóa đợt', onClick: () => { draft.dot_khoi_hanh.splice(idx, 1); render(); } })
          : el('span', { className: 'text-xs text-muted', text: `Không thể xóa đợt đã có ${booked} chỗ được đặt.` }),
      ]),
    ]);
  });

  const secDepartures = el('section', { className: 'card card-pad', style: { display: 'grid', gap: 'var(--space-4)' } }, [
    el('div', { className: 'flex flex-wrap justify-between items-center gap-2' }, [
      el('div', {}, [
        el('h2', { style: { 'font-size': '1.15rem' }, text: '5. Quản lý đợt khởi hành & bảng giá' }),
        el('p', { className: 'text-xs text-muted mt-2', text: 'Thay đổi giá chỉ áp dụng cho đơn đặt mới; đơn đã tạo giữ nguyên giá đã chốt.' }),
      ]),
      el('button', {
        type: 'button',
        className: 'btn btn-outline btn-sm',
        text: '+ Thêm đợt khởi hành',
        onClick: () => {
          const defaultStart = addDaysIso(getAppDateIso(), 10);
          draft.dot_khoi_hanh.push({
            ngay_di: defaultStart,
            ngay_ve: addDaysIso(defaultStart, Math.max(0, (draft.so_ngay || 1) - 1)),
            gia_nguoi_lon: 4290000,
            gia_tre_em: 3200000,
            gia_em_be: 800000,
            so_cho_toi_da: 20,
            so_cho_con_trong: 20,
            trang_thai: 'MO_BAN',
          });
          render();
        },
      }),
    ]),
    draft.dot_khoi_hanh.length > 0
      ? el('div', { style: { display: 'grid', gap: 'var(--space-3)' } }, dotCards)
      : el('p', { className: 'text-sm text-muted', text: 'Chưa có đợt khởi hành nào. Hãy thêm ít nhất 1 đợt đang mở bán để công khai.' }),
  ]);

  checklistMount = el('aside', { className: 'checklist-card', 'aria-label': 'Kiểm tra điều kiện công khai' });
  updateChecklist();

  const formCol = el('div', { style: { display: 'grid', gap: 'var(--space-5)' } }, [secBasic, secItinerary, secMedia, secTerms, secDepartures]);

  const nodes = [actionBar, alertEl, el('div', { className: 'editor-grid' }, [formCol, checklistMount])].filter(Boolean);
  root.append(...nodes);
}

render();

window.addEventListener('lv:demo-fill-dn04', () => {
  if (getSession().role !== 'STAFF') {
    showToast('Vui lòng đăng nhập trước khi sử dụng tiện ích này.', 'warn');
    return;
  }
  const existingDraftDn04 = !draft.id
    ? getAllToursForAdmin().find((t) => t.ma_tour === 'DN04' && t.trang_thai === 'NHAP')
    : null;
  const keepId = draft.id || existingDraftDn04?.id || null;
  draft = { ...JSON.parse(JSON.stringify(DN04_TEMPLATE)), id: keepId, trang_thai: 'NHAP' };
  alertMsg = 'Đã điền dữ liệu mẫu DN04 (Đà Nẵng – Cù Lao Chàm – Hội An). Bạn có thể xem trước hoặc công khai tour.';
  alertVariant = 'info';
  render();
});
