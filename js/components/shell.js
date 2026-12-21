import { el, icon, clear } from '../utils/dom.js';
import { resolveRootPrefix } from '../utils/format.js';
import {
  getSession,
  logout,
  switchRoleDemo,
  getDemoFlags,
  toggleDemoFlag,
  getAppNow,
  setAppTime,
  shiftAppTime,
  resetAppClock,
  resetSeed,
  getPendingReviewCount,
} from '../store/lv-store.js';

function pad2(n) {
  return String(n).padStart(2, '0');
}

function formatHeaderClock(d) {
  return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()} · ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

function formatPanelClock(d) {
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())} · ${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()}`;
}

function toDatetimeLocalValue(d) {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}T${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

function summarizeClockShift(now, summary) {
  const parts = [];
  if (summary?.expired) parts.push(`${summary.expired} đơn quá hạn 24h đã hủy & hoàn chỗ`);
  if (summary?.started) parts.push(`${summary.started} đơn chuyển sang Đang diễn ra`);
  if (summary?.completed) parts.push(`${summary.completed} đơn đã Hoàn thành`);
  const base = `Đã đặt đồng hồ: ${formatHeaderClock(now)}`;
  return parts.length > 0 ? `${base} (${parts.join('; ')})` : base;
}
import { showToast } from './toast.js';
import { initFormValidation } from '../utils/validation.js';

function isCurrent(targetPath) {
  const path = window.location.pathname.replaceAll('\\', '/');
  if (targetPath === 'index.html') {
    return !path.includes('/admin/') && (path.endsWith('/') || path.endsWith('/index.html'));
  }
  if (targetPath.includes('/')) {
    return path.endsWith(`/${targetPath}`);
  }
  return !path.includes('/admin/') && (path.endsWith(`/${targetPath}`) || path === targetPath);
}

function buildHeader(prefix) {
  const session = getSession();
  const pendingReviews = getPendingReviewCount();

  const logo = el('a', { href: `${prefix}index.html`, className: 'site-logo', title: 'LV Travel · Du lịch minh bạch' }, [
    el('span', { className: 'site-logo-mark', 'aria-hidden': 'true' }),
    el('span', {}, ['LV ', el('strong', { text: 'Travel' })]),
  ]);

  const now = getAppNow();
  const clockPill = el('time', {
    id: 'lv-app-clock',
    className: 'app-clock-pill',
    datetime: now.toISOString(),
    'aria-label': 'Thời gian hệ thống',
    title: 'Ngày giờ hệ thống hiện tại',
  }, [icon('clock', '0.9em'), el('span', { id: 'lv-app-clock-text', text: formatHeaderClock(now) })]);

  const headerLeft = el('div', { className: 'header-left' }, [logo, clockPill]);

  const menuBtn = el('button', {
    type: 'button',
    className: 'menu-button',
    popovertarget: 'site-menu',
    popovertargetaction: 'toggle',
    'aria-controls': 'site-menu',
  }, [icon('menu', '1.1em'), el('span', { text: 'Menu' })]);

  const links = [
    { label: 'Trang chủ', href: `${prefix}index.html`, match: 'index.html' },
    { label: 'Tìm tour', href: `${prefix}tours.html`, match: 'tours.html' },
  ];
  if (session.role === 'CUSTOMER') {
    links.push({ label: 'Chuyến đi của tôi', href: `${prefix}my-trips.html`, match: 'my-trips.html' });
  }
  if (session.role === 'STAFF') {
    links.push({ label: 'Quản trị tour', href: `${prefix}admin/tours.html`, match: 'admin/tours.html' });
    links.push({
      label: pendingReviews > 0 ? `Đánh giá (${pendingReviews})` : 'Đánh giá',
      href: `${prefix}admin/reviews.html`,
      match: 'admin/reviews.html',
    });
  }

  const menuItems = links.map((lnk) =>
    el('li', {}, [
      el('a', {
        href: lnk.href,
        'aria-current': isCurrent(lnk.match) ? 'page' : null,
        text: lnk.label,
      }),
    ]),
  );

  // Khối tài khoản bên phải
  const accountWrap = el('li', { className: 'site-nav-account' });
  if (session.role === 'GUEST') {
    const returnUrl = encodeURIComponent(window.location.href);
    accountWrap.append(
      el('a', {
        href: `${prefix}auth.html?tab=register&returnUrl=${returnUrl}`,
        className: 'btn btn-ghost btn-sm',
        text: 'Đăng ký',
      }),
      el('a', {
        href: `${prefix}auth.html?returnUrl=${returnUrl}`,
        className: 'btn btn-primary btn-sm',
        text: 'Đăng nhập',
      }),
    );
  } else {
    const initials = (session.user.ho_ten || (session.role === 'STAFF' ? 'NV' : 'KH'))
      .split(' ')
      .slice(-1)[0][0]
      .toUpperCase();
    accountWrap.append(
      el('span', { className: 'user-chip' }, [
        el('span', { className: `user-avatar ${session.role === 'STAFF' ? 'admin' : ''}`, 'aria-hidden': 'true', text: initials }),
        el('span', { text: session.role === 'STAFF' ? session.user.ho_ten : session.user.ho_ten }),
      ]),
      el('button', {
        type: 'button',
        className: 'btn btn-ghost btn-sm',
        text: 'Đăng xuất',
        onClick: () => {
          logout();
          showToast('Đã đăng xuất tài khoản.', 'info');
          if (prefix) window.location.href = `${prefix}index.html`;
          else window.location.reload();
        },
      }),
    );
  }
  menuItems.push(accountWrap);

  const menuList = el('ul', { id: 'site-menu', className: 'site-menu' }, menuItems);
  menuList.setAttribute('popover', 'auto');

  const nav = el('nav', { className: 'site-nav', 'aria-label': 'Điều hướng chính' }, [menuBtn, menuList]);
  const inner = el('div', { className: 'header-inner' }, [headerLeft, nav]);
  const header = el('header', { className: 'site-header' }, [inner]);

  // Trên trang chi tiết, dành hàng chính cho các mục của tour.
  if (isCurrent('tour-detail.html')) {
    const sections = [
      ['highlights', 'Tổng quan'],
      ['itinerary', 'Lịch trình'],
      ['departures', 'Giá tour'],
      ['transparency', 'Dịch vụ'],
      ['reviews', 'Đánh giá'],
    ];
    inner.insertBefore(el('nav', { className: 'detail-subnav', 'aria-label': 'Mục lục chi tiết tour' },
      sections.map(([id, text]) => el('a', { href: `#${id}`, text })),
    ), nav);
    menuList.prepend(el('li', {}, clockPill));
    nav.prepend(el('a', { className: 'detail-search', href: `${prefix}tours.html`, 'aria-label': 'Tìm tour' }, [
      icon('search', '1.2rem'), el('span', { text: 'Tìm tour' }),
    ]));
    return header;
  }

  // Modern Web Guidance `navbar`: measure inline fit via ResizeObserver
  let lastHeaderWidth = 0;
  const syncLayout = (force = false) => {
    const currentWidth = header.clientWidth;
    if (!force && !header.classList.contains('is-wide') && currentWidth <= lastHeaderWidth) {
      return;
    }
    lastHeaderWidth = currentWidth;
    const wasOpen = menuList.matches?.(':popover-open');
    header.classList.add('is-measuring');
    header.classList.add('is-wide');
    menuList.removeAttribute('popover');

    const fits = inner.scrollWidth <= inner.clientWidth + 1;
    if (!fits) {
      header.classList.remove('is-wide');
      menuList.setAttribute('popover', 'auto');
      if (wasOpen && typeof menuList.showPopover === 'function') {
        try { menuList.showPopover(); } catch { /* ignore */ }
      }
    }
    requestAnimationFrame(() => header.classList.remove('is-measuring'));
  };

  if (typeof ResizeObserver !== 'undefined') {
    const ro = new ResizeObserver(() => syncLayout(false));
    ro.observe(header);
  }
  requestAnimationFrame(() => syncLayout(true));
  return header;
}

function buildFooter(prefix) {
  return el('footer', { className: 'site-footer' }, [
    el('div', { className: 'container' }, [
      el('div', { className: 'footer-grid' }, [
        el('div', {}, [
          el('h2', { text: 'LV Travel' }),
          el('p', {
            text: 'Nền tảng đặt tour minh bạch giá trọn gói, lịch trình chi tiết từng ngày, bản đồ hành trình và đánh giá xác thực từ khách đã đi tour.',
          }),
        ]),
        el('div', {}, [
          el('h3', { text: 'Liên kết nhanh' }),
          el('ul', {}, [
            el('li', {}, el('a', { href: `${prefix}index.html`, text: 'Trang chủ' })),
            el('li', {}, el('a', { href: `${prefix}tours.html`, text: 'Tìm kiếm & lọc tour' })),
            el('li', {}, el('a', { href: `${prefix}my-trips.html`, text: 'Chuyến đi của tôi' })),
            el('li', {}, el('a', { href: `${prefix}admin/tours.html`, text: 'Dành cho nhân viên' })),
          ]),
        ]),
        el('div', {}, [
          el('h3', { text: 'Hỗ trợ & Chính sách hủy' }),
          el('ul', {}, [
            el('li', { text: 'Văn phòng: Số 1 Đại Cồ Việt, Hai Bà Trưng, Hà Nội' }),
            el('li', { className: 'tabular-nums', text: 'Hotline: 1900 6868 (08:00 – 21:00)' }),
            el('li', { text: 'Email: hotro@lvtravel.vn' }),
            el('li', { text: 'Yêu cầu hủy/đổi tour vui lòng liên hệ nhân viên theo chính sách đã công bố trên từng tour.' }),
          ]),
        ]),
      ]),
      el('div', { className: 'footer-bottom' }, [
        el('span', { text: '© 2026 Công ty TNHH Du lịch LV Travel. Bảo lưu mọi quyền.' }),
        el('span', { text: 'Dịch vụ lữ hành nội địa · Giá trọn gói minh bạch' }),
      ]),
    ]),
  ]);
}

function buildDemoSwitcher(prefix) {
  const session = getSession();
  const flags = getDemoFlags();

  const fab = el('button', {
    type: 'button',
    className: 'demo-fab',
    popovertarget: 'lv-demo-panel',
    popovertargetaction: 'toggle',
    'aria-controls': 'lv-demo-panel',
    'aria-label': 'Mở công cụ hỗ trợ kiểm thử',
    title: 'Công cụ demo',
  }, [icon('sliders', '1rem')]);

  const panel = el('dialog', {
    id: 'lv-demo-panel',
    className: 'demo-panel',
    'aria-labelledby': 'demo-panel-title',
  });
  panel.setAttribute('popover', 'manual');

  const closeBtn = el('button', {
    type: 'button',
    className: 'toast-close',
    popovertarget: 'lv-demo-panel',
    popovertargetaction: 'hide',
    'aria-label': 'Đóng bảng Demo Switcher',
  }, icon('x', '1rem'));

  const roleBtn = (role, label, sub) =>
    el('button', {
      type: 'button',
      className: 'demo-role-btn',
      'data-demo-role': role,
      'aria-pressed': String(session.role === role),
      onClick: () => {
        switchRoleDemo(role);
        showToast(`Đã chuyển vai trò: ${label}`, 'ok');
        window.location.reload();
      },
    }, [
      el('span', {}, [el('strong', { text: label }), el('br'), el('span', { className: 'text-muted', text: sub })]),
      session.role === role ? icon('check', '1rem') : null,
    ]);

  const soldOutToggle = el('label', { className: 'check-label' }, [
    el('input', {
      type: 'checkbox',
      id: 'demo-flag-soldout',
      checked: flags.simulateSoldOutOnConfirm,
      onChange: (e) => {
        toggleDemoFlag('simulateSoldOutOnConfirm', e.target.checked);
        showToast(
          e.target.checked
            ? 'Sẽ giả lập hết chỗ ở lần xác nhận đặt tour kế tiếp.'
            : 'Đã tắt giả lập hết chỗ đồng thời.',
          'warn',
        );
      },
    }),
    el('span', { className: 'text-xs', text: 'Giả lập hết chỗ khi chốt đơn' }),
  ]);

  const offlineMapToggle = el('label', { className: 'check-label' }, [
    el('input', {
      type: 'checkbox',
      id: 'demo-flag-offline',
      checked: flags.forceOfflineMap,
      onChange: (e) => {
        toggleDemoFlag('forceOfflineMap', e.target.checked);
        window.dispatchEvent(new CustomEvent('lv:map-mode-change', { detail: { offline: e.target.checked } }));
        showToast(e.target.checked ? 'Đang dùng bản đồ Offline SVG.' : 'Đã bật lại bản đồ Leaflet OSM.', 'info');
      },
    }),
    el('span', { className: 'text-xs', text: 'Chế độ bản đồ Offline (SVG tọa độ)' }),
  ]);

  const quickFillButtons = [];
  if (isCurrent('booking.html')) {
    quickFillButtons.push(
      el('button', {
        type: 'button',
        className: 'btn btn-outline btn-sm w-full',
        text: 'Điền nhanh hành khách mẫu (2 NL + 1 TE)',
        onClick: () => {
          window.dispatchEvent(new CustomEvent('lv:demo-fill-booking'));
          if (typeof panel.hidePopover === 'function') {
            try { panel.hidePopover(); } catch { /* ignore */ }
          } else {
            panel.hidden = true;
          }
        },
      }),
    );
  }
  if (isCurrent('admin/tour-editor.html')) {
    quickFillButtons.push(
      el('button', {
        type: 'button',
        className: 'btn btn-outline btn-sm w-full',
        text: 'Điền nhanh mẫu tour DN04',
        onClick: () => {
          window.dispatchEvent(new CustomEvent('lv:demo-fill-dn04'));
          if (typeof panel.hidePopover === 'function') {
            try { panel.hidePopover(); } catch { /* ignore */ }
          } else {
            panel.hidden = true;
          }
        },
      }),
    );
  }

  const currentNow = getAppNow();
  const clockInput = el('input', {
    type: 'datetime-local',
    id: 'demo-clock-input',
    value: toDatetimeLocalValue(currentNow),
    'aria-label': 'Chọn ngày giờ hệ thống',
  });

  const handleClockResult = (res) => {
    if (!res?.ok) {
      showToast(res?.error || 'Không thể đổi thời gian.', 'danger');
      return;
    }
    const variant = res.summary?.expired ? 'warn' : res.summary?.completed || res.summary?.started ? 'ok' : 'info';
    showToast(summarizeClockShift(res.now, res.summary), variant, 4500);
  };

  panel.append(...[
    el('div', { className: 'demo-panel-head' }, [
      el('h2', { id: 'demo-panel-title', text: 'Công cụ kiểm thử nhanh' }),
      closeBtn,
    ]),
    el('div', {}, [
      el('div', { className: 'demo-section-label', text: 'Đồng hồ hệ thống & Dịch chuyển thời gian' }),
      el('div', { className: 'demo-btn-group' }, [
        el('div', { className: 'demo-clock-box' }, [
          el('span', { text: 'Hiện tại' }),
          el('strong', { id: 'demo-clock-live', className: 'tabular-nums', text: formatPanelClock(currentNow) }),
        ]),
        el('div', { className: 'demo-clock-row' }, [
          clockInput,
          el('button', {
            type: 'button',
            className: 'btn btn-primary btn-sm',
            text: 'Đặt',
            onClick: () => {
              const val = clockInput.value;
              if (!val) return;
              handleClockResult(setAppTime(`${val}:59`));
            },
          }),
        ]),
        el('div', { className: 'demo-quick-grid' }, [
          ...[1, 2, 3, 5].map((days) =>
            el('button', {
              type: 'button',
              className: 'btn btn-secondary btn-sm',
              text: `+${days} ngày`,
              onClick: () => handleClockResult(shiftAppTime({ days })),
            }),
          ),
        ]),
        el('button', {
          type: 'button',
          className: 'btn btn-ghost btn-sm w-full',
          text: 'Về mốc 20/11/2026 (09:00)',
          onClick: () => handleClockResult(resetAppClock()),
        }),
      ]),
    ]),
    el('div', {}, [
      el('div', { className: 'demo-section-label', text: 'Chuyển nhanh vai trò' }),
      el('div', { className: 'demo-btn-group' }, [
        roleBtn('GUEST', 'Khách vãng lai', 'Chưa đăng nhập'),
        roleBtn('CUSTOMER', 'Chị Lan (Khách hàng)', 'lan.nguyen@gmail.com'),
        roleBtn('STAFF', 'Anh Minh (NV03)', 'minh.lv@lvtravel.vn'),
      ]),
    ]),
    quickFillButtons.length > 0
      ? el('div', {}, [
          el('div', { className: 'demo-section-label', text: 'Tiện ích trang hiện tại' }),
          el('div', { className: 'demo-btn-group' }, quickFillButtons),
        ])
      : null,
    el('div', {}, [
      el('div', { className: 'demo-section-label', text: 'Tình huống đặc biệt' }),
      soldOutToggle,
      offlineMapToggle,
    ]),
    el('button', {
      type: 'button',
      className: 'btn btn-danger-outline btn-sm w-full',
      text: 'Đặt lại dữ liệu gốc',
      onClick: () => {
        resetSeed();
        showToast('Đã khôi phục dữ liệu mẫu gốc (20/11/2026).', 'ok');
        window.location.href = `${prefix}index.html`;
      },
    }),
  ].filter(Boolean));

  // Fallback for browsers without popover API
  if (!Object.hasOwn(HTMLElement.prototype, 'popover')) {
    panel.hidden = true;
    fab.addEventListener('click', () => {
      panel.hidden = !panel.hidden;
    });
    closeBtn.addEventListener('click', () => {
      panel.hidden = true;
    });
  }

  return el('div', { className: 'demo-switcher-root' }, [fab, panel]);
}

export function renderAdminSidebar(container, activeKey) {
  if (!container) return;
  const prefix = resolveRootPrefix();
  const pendingReviews = getPendingReviewCount();
  clear(container);
  container.className = 'admin-sidebar';
  container.append(
    el('p', { className: 'admin-sidebar-title', text: 'Quản trị nội dung' }),
    el('nav', { 'aria-label': 'Menu quản trị' }, [
      el('ul', { className: 'admin-nav-list' }, [
        el('li', {}, el('a', {
          href: `${prefix}admin/tours.html`,
          'aria-current': activeKey === 'tours' ? 'page' : null,
          text: 'Danh sách tour',
        })),
        el('li', {}, el('a', {
          href: `${prefix}admin/tour-editor.html`,
          'aria-current': activeKey === 'editor' ? 'page' : null,
          text: '+ Thêm tour mới',
        })),
        el('li', {}, el('a', {
          href: `${prefix}admin/tours.html?action=add-departure`,
          text: '+ Thêm đợt khởi hành',
        })),
        el('li', {}, el('a', {
          href: `${prefix}admin/reviews.html`,
          'aria-current': activeKey === 'reviews' ? 'page' : null,
        }, [
          el('span', { text: 'Đánh giá & Phản hồi' }),
          pendingReviews > 0 ? el('span', { className: 'admin-badge-count', text: String(pendingReviews) }) : null,
        ])),
        el('li', {}, el('a', {
          href: `${prefix}tours.html`,
          text: '← Xem trang khách',
        })),
      ]),
    ]),
  );
}

export function mountShell() {
  const prefix = resolveRootPrefix();
  const skip = el('a', { href: '#main-content', className: 'skip-link', text: 'Chuyển tới nội dung chính' });

  if (!document.body.classList.contains('tour-page') && !document.querySelector('.travel-scene')) {
    document.body.prepend(el('div', { className: 'travel-scene', 'aria-hidden': 'true' },
      el('div', { className: 'travel-landscape' }),
    ));
  }

  const headerSlot = document.getElementById('site-header');
  if (headerSlot) {
    headerSlot.replaceWith(buildHeader(prefix));
  } else if (!document.querySelector('.site-header')) {
    document.body.prepend(buildHeader(prefix));
  }
  if (!document.querySelector('.skip-link')) {
    document.body.prepend(skip);
  }

  const footerSlot = document.getElementById('site-footer');
  if (footerSlot) {
    footerSlot.replaceWith(buildFooter(prefix));
  } else if (!document.querySelector('.site-footer')) {
    document.body.append(buildFooter(prefix));
  }

  if (!document.querySelector('.demo-switcher-root')) {
    document.body.append(buildDemoSwitcher(prefix));
  }

  initFormValidation();

  const syncClockDisplay = (syncInput = false) => {
    const now = getAppNow();
    const headerClock = document.getElementById('lv-app-clock');
    const headerClockText = document.getElementById('lv-app-clock-text');
    if (headerClock) headerClock.setAttribute('datetime', now.toISOString());
    if (headerClockText) headerClockText.textContent = formatHeaderClock(now);

    const panelClock = document.getElementById('demo-clock-live');
    if (panelClock) panelClock.textContent = formatPanelClock(now);

    if (syncInput) {
      const inputEl = document.getElementById('demo-clock-input');
      if (inputEl && document.activeElement !== inputEl) {
        inputEl.value = toDatetimeLocalValue(now);
      }
    }
  };

  const syncDemoPanelControls = () => {
    const session = getSession();
    const flags = getDemoFlags();
    document.querySelectorAll('.demo-role-btn[data-demo-role]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.demoRole === session.role));
    });
    const soldOutEl = document.getElementById('demo-flag-soldout');
    if (soldOutEl) soldOutEl.checked = Boolean(flags.simulateSoldOutOnConfirm);
    const offlineEl = document.getElementById('demo-flag-offline');
    if (offlineEl) offlineEl.checked = Boolean(flags.forceOfflineMap);
    syncClockDisplay(true);
  };

  if (!window.__lvClockInterval) {
    window.__lvClockInterval = setInterval(() => syncClockDisplay(false), 1000);
  }

  window.addEventListener('lv:clock-change', () => {
    syncClockDisplay(true);
  });

  window.addEventListener('lv:state-change', () => {
    const oldHeader = document.querySelector('.site-header');
    if (oldHeader) oldHeader.replaceWith(buildHeader(prefix));
    syncDemoPanelControls();
  });
}
