import { el, icon, clear } from '../utils/dom.js';
import { getDemoFlags, toggleDemoFlag } from '../store/lv-store.js';

/**
 * Interactive Route Map:
 * - Default (online): Leaflet + OpenStreetMap (local vendor files in assets/vendor/leaflet).
 * - Automatic / manual fallback: Interactive SVG projected from real lat/lng coordinates.
 */

function renderSvgMap(canvas, points, onSelectDay) {
  clear(canvas);
  const w = 600;
  const h = 380;
  const pad = 52;

  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', 'Bản đồ hành trình SVG dựng từ tọa độ điểm tham quan');
  svg.style.inlineSize = '100%';
  svg.style.blockSize = '100%';
  svg.style.background = '#e9f3f4';

  // Grid lines
  for (let i = 1; i < 6; i += 1) {
    const gx = (w / 6) * i;
    const vl = document.createElementNS(ns, 'line');
    vl.setAttribute('x1', gx); vl.setAttribute('y1', 0);
    vl.setAttribute('x2', gx); vl.setAttribute('y2', h);
    vl.setAttribute('stroke', '#cfe2e5'); vl.setAttribute('stroke-dasharray', '4 4');
    svg.appendChild(vl);
  }
  for (let j = 1; j < 4; j += 1) {
    const gy = (h / 4) * j;
    const hl = document.createElementNS(ns, 'line');
    hl.setAttribute('x1', 0); hl.setAttribute('y1', gy);
    hl.setAttribute('x2', w); hl.setAttribute('y2', gy);
    hl.setAttribute('stroke', '#cfe2e5'); hl.setAttribute('stroke-dasharray', '4 4');
    svg.appendChild(hl);
  }

  if (!points.length) {
    const txt = document.createElementNS(ns, 'text');
    txt.setAttribute('x', w / 2); txt.setAttribute('y', h / 2);
    txt.setAttribute('text-anchor', 'middle');
    txt.setAttribute('fill', '#42555b');
    txt.setAttribute('font-size', '14');
    txt.textContent = 'Chưa có tọa độ điểm tham quan cho tour này.';
    svg.appendChild(txt);
    canvas.appendChild(svg);
    return { focusPoi: () => {} };
  }

  const lats = points.map((p) => p.vi_do);
  const lngs = points.map((p) => p.kinh_do);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);
  const spanLat = Math.max(0.08, maxLat - minLat);
  const spanLng = Math.max(0.12, maxLng - minLng);

  const project = (p) => {
    const x = pad + ((p.kinh_do - minLng) / spanLng) * (w - pad * 2);
    const y = h - pad - ((p.vi_do - minLat) / spanLat) * (h - pad * 2);
    return { x: Number.isFinite(x) ? x : w / 2, y: Number.isFinite(y) ? y : h / 2 };
  };

  const projected = points.map((p) => ({ ...p, ...project(p) }));

  // Route polyline
  const poly = document.createElementNS(ns, 'polyline');
  poly.setAttribute('points', projected.map((p) => `${p.x},${p.y}`).join(' '));
  poly.setAttribute('fill', 'none');
  poly.setAttribute('stroke', '#0f5c66');
  poly.setAttribute('stroke-width', '3.5');
  poly.setAttribute('stroke-dasharray', '8 6');
  svg.appendChild(poly);

  const nodes = new Map();
  projected.forEach((p, idx) => {
    const g = document.createElementNS(ns, 'g');
    g.style.cursor = 'pointer';
    g.setAttribute('tabindex', '0');
    g.setAttribute('role', 'button');
    g.setAttribute('aria-label', `Ngày ${p.ngay_thu}: ${p.ten} (${p.vi_do.toFixed(4)}, ${p.kinh_do.toFixed(4)})`);

    const c = document.createElementNS(ns, 'circle');
    c.setAttribute('cx', p.x); c.setAttribute('cy', p.y); c.setAttribute('r', '15');
    c.setAttribute('fill', '#0f5c66'); c.setAttribute('stroke', '#ffffff'); c.setAttribute('stroke-width', '3');
    g.appendChild(c);

    const num = document.createElementNS(ns, 'text');
    num.setAttribute('x', p.x); num.setAttribute('y', p.y + 4.5);
    num.setAttribute('text-anchor', 'middle');
    num.setAttribute('fill', '#ffffff'); num.setAttribute('font-size', '12'); num.setAttribute('font-weight', '700');
    num.textContent = String(idx + 1);
    g.appendChild(num);

    const label = document.createElementNS(ns, 'text');
    const alignRight = p.x > w * 0.68;
    label.setAttribute('x', alignRight ? p.x - 20 : p.x + 20);
    label.setAttribute('y', p.y - 2);
    label.setAttribute('text-anchor', alignRight ? 'end' : 'start');
    label.setAttribute('fill', '#142226'); label.setAttribute('font-size', '12.5'); label.setAttribute('font-weight', '700');
    label.textContent = p.ten;
    g.appendChild(label);

    const coord = document.createElementNS(ns, 'text');
    coord.setAttribute('x', alignRight ? p.x - 20 : p.x + 20);
    coord.setAttribute('y', p.y + 13);
    coord.setAttribute('text-anchor', alignRight ? 'end' : 'start');
    coord.setAttribute('fill', '#42555b'); coord.setAttribute('font-size', '10.5');
    coord.textContent = `Ngày ${p.ngay_thu} · ${p.vi_do.toFixed(4)}, ${p.kinh_do.toFixed(4)}`;
    g.appendChild(coord);

    const trigger = () => {
      nodes.forEach((entry) => entry.circle.setAttribute('fill', '#0f5c66'));
      c.setAttribute('fill', '#c94726');
      if (onSelectDay) onSelectDay(p.ngay_thu, p.id);
    };
    g.addEventListener('click', trigger);
    g.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); trigger(); }
    });

    nodes.set(p.id, { circle: c, point: p });
    svg.appendChild(g);
  });

  // Watermark label
  const note = document.createElementNS(ns, 'text');
  note.setAttribute('x', 12); note.setAttribute('y', h - 12);
  note.setAttribute('fill', '#42555b'); note.setAttribute('font-size', '11');
  note.textContent = 'Bản đồ SVG tương tác (dữ liệu tọa độ thật · chạy không cần Internet)';
  svg.appendChild(note);

  canvas.appendChild(svg);
  return {
    focusPoi: (poiId) => {
      nodes.forEach((entry, id) => {
        entry.circle.setAttribute('fill', id === poiId ? '#c94726' : '#0f5c66');
      });
    },
  };
}

export function createRouteMap(itineraryDays, { onSelectDay = null, mini = false } = {}) {
  const points = [];
  for (const day of itineraryDays || []) {
    for (const poi of day.diem_tham_quan || []) {
      if (typeof poi.vi_do === 'number' && typeof poi.kinh_do === 'number') {
        points.push({ ...poi, ngay_thu: day.ngay_thu });
      }
    }
  }

  const canvas = el('div', { className: `route-map-canvas ${mini ? 'mini' : ''}` });
  const modeBadge = el('span', { className: 'badge badge-info', text: 'Leaflet OSM' });
  const toggleBtn = el('button', { type: 'button', className: 'btn btn-secondary btn-sm' });

  let controller = { focusPoi: () => {} };
  let leafletMap = null;
  let forceOffline = Boolean(getDemoFlags().forceOfflineMap);

  const destroyLeaflet = () => {
    if (leafletMap) {
      leafletMap.remove();
      leafletMap = null;
    }
  };

  const draw = () => {
    destroyLeaflet();
    const shouldOffline = forceOffline || !navigator.onLine || typeof window.L === 'undefined' || points.length === 0;
    if (shouldOffline) {
      modeBadge.className = 'badge badge-warn';
      modeBadge.textContent = 'Bản đồ Offline (SVG)';
      toggleBtn.textContent = 'Bật Leaflet OSM';
      controller = renderSvgMap(canvas, points, onSelectDay);
      return;
    }

    modeBadge.className = 'badge badge-info';
    modeBadge.textContent = 'Leaflet + OSM';
    toggleBtn.textContent = 'Xem SVG Offline';
    clear(canvas);

    try {
      const L = window.L;
      leafletMap = L.map(canvas, { scrollWheelZoom: false });
      const tiles = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap',
        maxZoom: 18,
      });
      let tileErrors = 0;
      tiles.on('tileerror', () => {
        tileErrors += 1;
        if (tileErrors >= 3) {
          forceOffline = true;
          draw();
        }
      });
      tiles.addTo(leafletMap);

      const latLngs = points.map((p) => [p.vi_do, p.kinh_do]);
      L.polyline(latLngs, { color: '#0f5c66', weight: 3.5, dashArray: '6, 8' }).addTo(leafletMap);

      const markers = new Map();
      points.forEach((p, idx) => {
        const iconHtml = L.divIcon({
          className: '',
          html: `<div class="map-marker-pin" data-poi="${p.id}">${idx + 1}</div>`,
          iconSize: [32, 32],
          iconAnchor: [16, 16],
        });
        const m = L.marker([p.vi_do, p.kinh_do], { icon: iconHtml }).addTo(leafletMap);
        m.bindPopup(`<strong>${p.ten}</strong><br>Ngày ${p.ngay_thu} (${p.vi_do.toFixed(4)}, ${p.kinh_do.toFixed(4)})`);
        m.on('click', () => {
          if (onSelectDay) onSelectDay(p.ngay_thu, p.id);
        });
        markers.set(p.id, { marker: m, point: p });
      });

      const bounds = L.latLngBounds(latLngs);
      leafletMap.fitBounds(bounds, { padding: [36, 36], maxZoom: 12 });
      setTimeout(() => leafletMap?.invalidateSize(), 180);

      controller = {
        focusPoi: (poiId) => {
          const entry = markers.get(poiId);
          if (!entry || !leafletMap) return;
          leafletMap.flyTo([entry.point.vi_do, entry.point.kinh_do], Math.max(leafletMap.getZoom(), 11), { duration: 0.6 });
          entry.marker.openPopup();
        },
      };
    } catch {
      forceOffline = true;
      controller = renderSvgMap(canvas, points, onSelectDay);
    }
  };

  toggleBtn.addEventListener('click', () => {
    forceOffline = !forceOffline;
    toggleDemoFlag('forceOfflineMap', forceOffline);
    draw();
  });

  window.addEventListener('lv:map-mode-change', (e) => {
    forceOffline = Boolean(e.detail?.offline);
    draw();
  });

  const head = el('div', { className: 'route-map-head' }, [
    el('div', { className: 'flex items-center gap-2' }, [
      icon('map', '1.05em'),
      el('strong', { className: 'text-sm', text: `Bản đồ hành trình (${points.length} điểm)` }),
    ]),
    el('div', { className: 'flex items-center gap-2' }, [modeBadge, mini ? null : toggleBtn]),
  ]);

  const card = el('div', { className: 'route-map-card' }, [head, canvas]);
  // Defer initial draw until mounted in DOM for accurate Leaflet sizing
  requestAnimationFrame(draw);

  return {
    element: card,
    focusPoi: (poiId) => controller.focusPoi(poiId),
    refresh: () => draw(),
  };
}
