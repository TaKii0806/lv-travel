import { el, icon, bindDialogLightDismiss } from '../utils/dom.js';
import { assetUrl } from '../utils/format.js';

let lightboxDialog = null;

export function openMediaLightbox(src, caption = '') {
  if (!lightboxDialog) {
    lightboxDialog = el('dialog', {
      className: 'dialog-wide',
      closedby: 'any',
      'aria-labelledby': 'lightbox-title',
    });
    document.body.appendChild(lightboxDialog);
    bindDialogLightDismiss(lightboxDialog);
  }
  lightboxDialog.replaceChildren(
    el('div', { className: 'dialog-head' }, [
      el('h1', { id: 'lightbox-title', text: caption || 'Xem ảnh phóng to' }),
      el('button', {
        type: 'button',
        className: 'dialog-close',
        'aria-label': 'Đóng hộp xem ảnh',
        onClick: () => lightboxDialog.close(),
      }, icon('x', '1.1rem')),
    ]),
    el('div', { className: 'dialog-body' }, [
      el('img', {
        src: assetUrl(src),
        alt: caption || 'Ảnh tour',
        style: { 'inline-size': '100%', 'max-block-size': '72dvh', 'object-fit': 'contain', 'border-radius': '10px' },
      }),
    ]),
  );
  lightboxDialog.showModal();
}

export function renderMediaCarousel(mediaList, { tourTitle = '' } = {}) {
  const items = Array.isArray(mediaList) && mediaList.length > 0
    ? mediaList
    : [{ loai: 'ANH', duong_dan: 'assets/media/dn01-cover.webp', chu_thich: tourTitle, la_anh_bia: true }];

  const slides = [];
  const thumbs = [];
  const status = el('p', { className: 'visually-hidden', role: 'status', 'aria-live': 'polite' });

  const track = el('div', { className: 'carousel-track', tabindex: '0', role: 'group', 'aria-label': 'Thư viện ảnh và video tour' });

  items.forEach((m, idx) => {
    const isVideo = m.loai === 'VIDEO';
    let mediaEl;
    if (isVideo) {
      const videoAttrs = {
        controls: true,
        width: '960',
        height: '600',
        preload: 'none',
        loading: 'lazy',
        poster: assetUrl(m.poster || items[0]?.duong_dan || 'assets/media/dn01-cover.webp'),
      };
      const videoChildren = [
        el('source', { src: assetUrl(m.duong_dan), type: 'video/mp4' }),
      ];
      if (m.captions) {
        videoChildren.push(el('track', {
          src: assetUrl(m.captions),
          kind: 'captions',
          srclang: 'vi',
          label: 'Tiếng Việt',
          default: true,
        }));
      }
      mediaEl = el('video', videoAttrs, videoChildren);
    } else {
      const imgAttrs = {
        src: assetUrl(m.duong_dan),
        alt: m.chu_thich || `${tourTitle} - ảnh ${idx + 1}`,
        width: '960',
        height: '600',
      };
      if (idx === 0) imgAttrs.fetchpriority = 'high';
      else {
        imgAttrs.loading = 'lazy';
        imgAttrs.fetchpriority = 'low';
      }
      mediaEl = el('img', imgAttrs);
      mediaEl.style.cursor = 'zoom-in';
      mediaEl.addEventListener('click', () => openMediaLightbox(m.duong_dan, m.chu_thich || tourTitle));
    }

    const slide = el('div', {
      className: 'carousel-slide',
      role: 'group',
      'aria-roledescription': 'slide',
      'aria-label': `${idx + 1} / ${items.length}`,
    }, [
      mediaEl,
      !isVideo
        ? el('div', { className: 'carousel-slide-caption' }, [
            el('span', { text: m.chu_thich || tourTitle }),
            el('span', { className: 'tabular-nums', text: `${idx + 1}/${items.length}` }),
          ])
        : null,
    ]);
    slides.push(slide);
    track.appendChild(slide);

    const thumbImg = el('img', {
      src: assetUrl(isVideo ? (m.poster || items[0]?.duong_dan) : m.duong_dan),
      alt: '',
      width: '120',
      height: '75',
      loading: 'lazy',
    });
    const thumb = el('button', {
      type: 'button',
      className: 'carousel-thumb',
      'aria-label': `Xem mục ${idx + 1}: ${m.chu_thich || (isVideo ? 'Video tour' : 'Ảnh tour')}`,
      'aria-current': idx === 0 ? 'true' : 'false',
      onClick: () => goTo(idx),
    }, [
      thumbImg,
      isVideo ? el('span', { className: 'carousel-thumb-video-badge', 'aria-hidden': 'true' }, icon('video', '1.2rem')) : null,
    ]);
    thumbs.push(thumb);
  });

  let current = 0;
  const setActive = (idx, announce = false) => {
    current = idx;
    thumbs.forEach((t, i) => t.setAttribute('aria-current', i === idx ? 'true' : 'false'));
    if (announce) status.textContent = `Mục ${idx + 1} trên ${items.length}`;
  };

  const goTo = (idx) => {
    const wrapped = (idx + items.length) % items.length;
    setActive(wrapped, true);
    const target = slides[wrapped];
    if (target) {
      track.scrollTo({
        left: target.offsetLeft,
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      });
    }
  };

  let settleTimer = null;
  const onSettled = () => {
    const width = track.clientWidth || 1;
    const idx = Math.max(0, Math.min(items.length - 1, Math.round(track.scrollLeft / width)));
    if (idx !== current) setActive(idx, true);
  };

  if ('onscrollend' in window) {
    track.addEventListener('scrollend', onSettled);
  } else {
    track.addEventListener('scroll', () => {
      clearTimeout(settleTimer);
      settleTimer = setTimeout(onSettled, 120);
    }, { passive: true });
  }

  const prevBtn = el('button', {
    type: 'button',
    className: 'carousel-btn',
    'aria-label': 'Ảnh trước',
    onClick: () => goTo(current - 1),
  }, icon('chevron-left', '1.2rem'));

  const nextBtn = el('button', {
    type: 'button',
    className: 'carousel-btn',
    'aria-label': 'Ảnh tiếp theo',
    onClick: () => goTo(current + 1),
  }, icon('chevron-right', '1.2rem'));

  const controls = items.length > 1
    ? el('div', { className: 'carousel-controls' }, [prevBtn, nextBtn])
    : null;

  return el('section', {
    className: 'carousel',
    'aria-roledescription': 'carousel',
    'aria-label': `Thư viện ảnh và video của ${tourTitle}`,
  }, [
    el('div', { className: 'carousel-viewport' }, [controls, track]),
    status,
    items.length > 1 ? el('nav', { className: 'carousel-thumbs', 'aria-label': 'Chọn ảnh hoặc video' }, thumbs) : null,
  ]);
}
