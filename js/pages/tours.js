import { mountShell } from '../components/shell.js';
import { renderTourCard } from '../components/tour-card.js';
import { getDestinations, searchTours } from '../store/lv-store.js';
import { el, clear, icon } from '../utils/dom.js';
import { formatVND, formatDateVN } from '../utils/format.js';

mountShell();

const datalist = document.getElementById('tour-destinations');
for (const d of getDestinations()) {
  datalist.appendChild(el('option', { value: d.ten }));
}

const searchForm = document.getElementById('search-form');
const inputQ = document.getElementById('search-q');
const inputDate = document.getElementById('search-date');
const customPrice = document.getElementById('custom-max-price');
const sortSelect = document.getElementById('sort-select');
const applyBtn = document.getElementById('apply-filters-btn');
const resetBtn = document.getElementById('reset-filters-btn');
const mobileToggle = document.getElementById('mobile-filter-toggle');
const filterPanel = document.getElementById('filter-panel');
const resultsCount = document.getElementById('results-count');
const activeChips = document.getElementById('active-chips');
const resultsGrid = document.getElementById('results-grid');
const emptyResults = document.getElementById('empty-results');

// Load initial query params
const params = new URLSearchParams(window.location.search);
inputQ.value = params.get('q') || '';
inputDate.value = params.get('date') || '';
const initSort = params.get('sort') || 'nearest';
sortSelect.value = initSort;
if (params.get('maxPrice')) {
  const mp = params.get('maxPrice');
  const matchingRadio = document.querySelector(`input[name="priceCap"][value="${mp}"]`);
  if (matchingRadio) matchingRadio.checked = true;
  else customPrice.value = mp;
}

function getCriteria() {
  const radioPrice = document.querySelector('input[name="priceCap"]:checked')?.value || '';
  const maxPrice = customPrice.value ? Number(customPrice.value) : (radioPrice ? Number(radioPrice) : null);
  const days = [...document.querySelectorAll('input[name="days"]:checked')].map((n) => n.value);
  const types = [...document.querySelectorAll('input[name="type"]:checked')].map((n) => n.value);
  const vehicles = [...document.querySelectorAll('input[name="vehicle"]:checked')].map((n) => n.value);
  return {
    q: inputQ.value.trim(),
    date: inputDate.value,
    maxPrice,
    days,
    types,
    vehicles,
    sort: sortSelect.value,
  };
}

function syncUrl(c) {
  const url = new URL(window.location.href);
  url.search = '';
  if (c.q) url.searchParams.set('q', c.q);
  if (c.date) url.searchParams.set('date', c.date);
  if (c.maxPrice) url.searchParams.set('maxPrice', String(c.maxPrice));
  if (c.sort && c.sort !== 'nearest') url.searchParams.set('sort', c.sort);
  window.history.replaceState({}, '', url.toString());
}

function renderChips(c) {
  clear(activeChips);
  const chips = [];
  if (c.q) chips.push({ label: `Từ khóa: "${c.q}"`, clear: () => { inputQ.value = ''; } });
  if (c.date) chips.push({ label: `Ngày gần: ${formatDateVN(c.date)}`, clear: () => { inputDate.value = ''; } });
  if (c.maxPrice) chips.push({ label: `Giá ≤ ${formatVND(c.maxPrice)}`, clear: () => {
    customPrice.value = '';
    const allRadio = document.querySelector('input[name="priceCap"][value=""]');
    if (allRadio) allRadio.checked = true;
  }});
  for (const d of c.days) chips.push({ label: `${d} ngày`, clear: () => {
    const n = document.querySelector(`input[name="days"][value="${d}"]`);
    if (n) n.checked = false;
  }});
  for (const t of c.types) chips.push({ label: t, clear: () => {
    const n = document.querySelector(`input[name="type"][value="${t}"]`);
    if (n) n.checked = false;
  }});
  for (const v of c.vehicles) chips.push({ label: v, clear: () => {
    const n = document.querySelector(`input[name="vehicle"][value="${v}"]`);
    if (n) n.checked = false;
  }});

  if (chips.length === 0) {
    activeChips.hidden = true;
    return;
  }
  activeChips.hidden = false;
  for (const ch of chips) {
    activeChips.append(
      el('button', {
        type: 'button',
        className: 'filter-chip',
        'aria-label': `Xóa lọc ${ch.label}`,
        onClick: () => { ch.clear(); runSearch(); },
      }, [ch.label, icon('x', '0.85em')]),
    );
  }
}

function resetAllFilters() {
  inputQ.value = '';
  inputDate.value = '';
  customPrice.value = '';
  const allRadio = document.querySelector('input[name="priceCap"][value=""]');
  if (allRadio) allRadio.checked = true;
  document.querySelectorAll('input[name="days"], input[name="type"], input[name="vehicle"]').forEach((n) => {
    n.checked = false;
  });
  sortSelect.value = 'nearest';
  runSearch();
}

function runSearch() {
  const c = getCriteria();
  syncUrl(c);
  renderChips(c);

  const { results, suggestions } = searchTours(c);
  clear(resultsGrid);
  clear(emptyResults);

  if (results.length === 0) {
    resultsCount.textContent = 'Không tìm thấy tour phù hợp (Ngoại lệ 3a)';
    resultsGrid.hidden = true;
    emptyResults.hidden = false;

    const suggGrid = el('div', { className: 'tour-grid mt-6' }, suggestions.map((t) => renderTourCard(t)));
    emptyResults.append(
      el('div', { className: 'empty-state' }, [
        el('strong', { text: 'Không tìm thấy tour phù hợp với tiêu chí hiện tại' }),
        el('p', {
          text: 'Hãy thử mở rộng khoảng ngày khởi hành, tăng mức ngân sách tối đa hoặc xóa bớt bộ lọc. Dưới đây là các tour gợi ý cùng điểm đến hoặc đang mở bán:',
        }),
        el('button', {
          type: 'button',
          className: 'btn btn-primary btn-sm',
          text: 'Xóa toàn bộ bộ lọc',
          onClick: resetAllFilters,
        }),
      ]),
      el('h2', { className: 'mt-8', style: { 'font-size': '1.25rem' }, text: 'Gợi ý các tour tương tự' }),
      suggGrid,
    );
    return;
  }

  emptyResults.hidden = true;
  resultsGrid.hidden = false;
  resultsCount.textContent = `Tìm thấy ${results.length} tour phù hợp`;
  results.forEach((tour, idx) => resultsGrid.appendChild(renderTourCard(tour, { eager: idx < 2 })));
}

// Event bindings
searchForm.addEventListener('submit', (e) => {
  e.preventDefault();
  runSearch();
});

applyBtn.addEventListener('click', () => {
  runSearch();
  filterPanel.classList.remove('is-open');
  mobileToggle.setAttribute('aria-expanded', 'false');
});

resetBtn.addEventListener('click', resetAllFilters);

sortSelect.addEventListener('change', runSearch);

document.querySelectorAll('input[name="priceCap"]').forEach((r) => {
  r.addEventListener('change', () => {
    if (r.checked) customPrice.value = '';
  });
});

mobileToggle.addEventListener('click', () => {
  const open = filterPanel.classList.toggle('is-open');
  mobileToggle.setAttribute('aria-expanded', String(open));
});

window.addEventListener('lv:state-change', runSearch);

runSearch();
