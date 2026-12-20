import { mountShell } from '../components/shell.js';
import { renderTourDetailView } from '../components/tour-detail-view.js';
import { renderTourCard } from '../components/tour-card.js';
import { getTourDetail } from '../store/lv-store.js';
import { el, clear, icon } from '../utils/dom.js';

mountShell();

const params = new URLSearchParams(window.location.search);
const ma = params.get('ma') || params.get('id') || 'DN01';
const root = document.getElementById('tour-detail-root');
const crumbCurrent = document.getElementById('detail-crumb-current');

function render() {
  const result = getTourDetail(ma);
  clear(root);

  if (!result.found) {
    document.title = 'Tour không khả dụng — LV Travel';
    crumbCurrent.textContent = ma;

    const msgTitle = result.reason === 'HIDDEN'
      ? `Tour "${result.tour.ma_tour} – ${result.tour.ten}" hiện đã ngừng kinh doanh`
      : `Không tìm thấy tour với mã "${ma}"`;

    root.append(
      el('div', { className: 'banner banner-warn mb-6', role: 'alert' }, [
        icon('alert', '1.25rem'),
        el('div', {}, [
          el('strong', { text: `${msgTitle} (Ngoại lệ UC02 1a). ` }),
          'Quý khách có thể tham khảo các hành trình tương tự đang mở bán bên dưới hoặc quay lại trang tìm kiếm.',
        ]),
      ]),
      el('div', { className: 'flex flex-wrap items-center justify-between gap-3 mb-4' }, [
        el('h1', { style: { 'font-size': '1.5rem' }, text: 'Gợi ý các tour đang mở bán' }),
        el('a', { href: 'tours.html', className: 'btn btn-outline btn-sm', text: 'Quay lại tìm tour' }),
      ]),
      el('div', { className: 'tour-grid' }, (result.suggestions || []).map((t) => renderTourCard(t))),
    );
    return;
  }

  document.title = `${result.tour.ten} (${result.tour.ma_tour}) — LV Travel`;
  crumbCurrent.textContent = `${result.tour.ma_tour} · ${result.tour.ten}`;
  renderTourDetailView(root, result.tour, { preview: false });
}

render();
window.addEventListener('lv:state-change', render);
