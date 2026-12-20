import { mountShell } from '../components/shell.js';
import { renderTourCard } from '../components/tour-card.js';
import { getDestinations, getFeaturedTours, getAppDateIso } from '../store/lv-store.js';
import { el, clear } from '../utils/dom.js';
import { assetUrl } from '../utils/format.js';

mountShell();

const homeDateInput = document.getElementById('home-date');
if (homeDateInput) homeDateInput.value = getAppDateIso();

// Populate destination datalist
const datalist = document.getElementById('home-destinations');
const destinations = getDestinations();
for (const d of destinations) {
  datalist.appendChild(el('option', { value: d.ten }));
}

// Render featured tours
const featuredContainer = document.getElementById('featured-tours');
clear(featuredContainer);
const featured = getFeaturedTours(6);
for (const tour of featured) {
  featuredContainer.appendChild(renderTourCard(tour));
}

// Render popular destinations (only those with public tours or featured 4)
const destContainer = document.getElementById('popular-destinations');
clear(destContainer);
for (const d of destinations.slice(0, 4)) {
  destContainer.appendChild(
    el('a', { href: `tours.html?q=${encodeURIComponent(d.ten)}`, className: 'dest-card' }, [
      el('img', { src: assetUrl(d.image), alt: `Du lịch ${d.ten}`, width: '640', height: '480', loading: 'lazy' }),
      el('div', { className: 'dest-card-overlay' }, [
        el('strong', { text: d.ten }),
        el('span', { text: d.tinh_thanh }),
      ]),
    ]),
  );
}
