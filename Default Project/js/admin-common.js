/* AURUM Auto Spa - Admin Common */
(function () {
  'use strict';

  let currentUser = null;

  async function initAdmin(page) {
    await AurumStore.seed();
    currentUser = AurumUI.requireAuth('admin');
    if (!currentUser) return null;

    renderSidebar(page);
    renderTopbar(page);
    bindSidebarToggle();
    bindLogout();
    return currentUser;
  }

  function renderSidebar(active) {
    const user = currentUser;
    const pendingCount = AurumStore.getBookings().filter(b => b.status === 'pending').length;
    const sidebar = document.getElementById('admin-sidebar');
    if (!sidebar) return;
    sidebar.innerHTML = `
      <div class="admin-brand">
        <span class="brand-mark"><i class="fa-solid fa-droplet"></i></span>
        <span class="brand-name">AURUM</span>
        <span class="admin-brand-tag">Admin</span>
      </div>
      <nav class="admin-nav">
        <div class="admin-nav-label">Overview</div>
        <a href="index.html" class="${active === 'dashboard' ? 'active' : ''}"><i class="fa-solid fa-chart-line"></i> Dashboard</a>
        <a href="bookings.html" class="${active === 'bookings' ? 'active' : ''}"><i class="fa-regular fa-calendar-check"></i> Bookings ${pendingCount > 0 ? `<span class="nav-badge">${pendingCount}</span>` : ''}</a>
        <div class="admin-nav-label">Management</div>
        <a href="services.html" class="${active === 'services' ? 'active' : ''}"><i class="fa-solid fa-car-side"></i> Services</a>
        <a href="customers.html" class="${active === 'customers' ? 'active' : ''}"><i class="fa-solid fa-users"></i> Customers</a>
        <div class="admin-nav-label">System</div>
        <a href="settings.html" class="${active === 'settings' ? 'active' : ''}"><i class="fa-solid fa-gear"></i> Settings</a>
        <a href="../index.html" target="_blank"><i class="fa-solid fa-arrow-up-right-from-square"></i> View Website</a>
      </nav>
      <div class="admin-sidebar-footer">
        <div class="admin-user-card">
          <div class="admin-user-avatar">${AurumUI.escapeHtml((user.name || 'A').charAt(0).toUpperCase())}</div>
          <div>
            <div class="admin-user-name">${AurumUI.escapeHtml(user.name)}</div>
            <div class="admin-user-role">Administrator</div>
          </div>
        </div>
        <button class="admin-logout" id="admin-logout-btn"><i class="fa-solid fa-arrow-right-from-bracket"></i> Sign Out</button>
      </div>
    `;
  }

  function renderTopbar(page) {
    const titles = {
      dashboard: ['Dashboard', 'Welcome back. Here\'s what\'s happening today.'],
      bookings: ['Bookings', 'Manage appointments, statuses, and schedules.'],
      services: ['Services', 'Manage your service menu, pricing, and availability.'],
      customers: ['Customers', 'View and manage your customer base.'],
      settings: ['Settings', 'Configure your business details and booking preferences.']
    };
    const t = titles[page] || ['Admin', ''];
    const topbar = document.getElementById('admin-topbar');
    if (!topbar) return;
    const today = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' });
    topbar.innerHTML = `
      <div class="admin-topbar-left">
        <button class="sidebar-toggle" id="sidebar-toggle" aria-label="Open menu"><i class="fa-solid fa-bars"></i></button>
        <div>
          <div class="admin-page-title">${AurumUI.escapeHtml(t[0])}</div>
          <div class="admin-page-sub">${AurumUI.escapeHtml(t[1])}</div>
        </div>
      </div>
      <div class="admin-topbar-right">
        <div class="admin-date-pill"><i class="fa-regular fa-calendar"></i> ${AurumUI.escapeHtml(today)}</div>
        <a href="../booking.html" class="btn btn-primary btn-sm" target="_blank"><i class="fa-solid fa-plus"></i> New Booking</a>
      </div>
    `;
  }

  function bindSidebarToggle() {
    const toggle = document.getElementById('sidebar-toggle');
    const sidebar = document.getElementById('admin-sidebar');
    const overlay = document.getElementById('sidebar-overlay');
    if (!toggle || !sidebar) return;
    const open = () => { sidebar.classList.add('open'); overlay && overlay.classList.add('open'); };
    const close = () => { sidebar.classList.remove('open'); overlay && overlay.classList.remove('open'); };
    toggle.addEventListener('click', open);
    overlay && overlay.addEventListener('click', close);
    sidebar.querySelectorAll('a').forEach(a => a.addEventListener('click', close));
  }

  function bindLogout() {
    const btn = document.getElementById('admin-logout-btn');
    if (!btn) return;
    btn.addEventListener('click', () => {
      if (!confirm('Sign out of the admin dashboard?')) return;
      AurumStore.clearSession();
      AurumUI.showToast('Signed out.', 'info');
      setTimeout(() => { location.href = '../login.html'; }, 300);
    });
  }

  function openModal(id) {
    const m = document.getElementById(id);
    if (!m) return;
    m.classList.add('open');
    m.setAttribute('aria-hidden', 'false');
  }
  function closeModal(id) {
    const m = document.getElementById(id);
    if (!m) return;
    m.classList.remove('open');
    m.setAttribute('aria-hidden', 'true');
  }
  function bindModalBackdropClose(id) {
    const m = document.getElementById(id);
    if (!m) return;
    m.addEventListener('click', (e) => { if (e.target === m) closeModal(id); });
  }

  function confirmAction(message) {
    return window.confirm(message);
  }

  function refreshBadges() {
    // update pending badge in sidebar if present
    const link = document.querySelector('.admin-nav a[href="bookings.html"]');
    if (!link) return;
    const pendingCount = AurumStore.getBookings().filter(b => b.status === 'pending').length;
    let badge = link.querySelector('.nav-badge');
    if (pendingCount > 0) {
      if (!badge) { badge = document.createElement('span'); badge.className = 'nav-badge'; link.appendChild(badge); }
      badge.textContent = pendingCount;
    } else if (badge) {
      badge.remove();
    }
  }

  window.AurumAdmin = {
    initAdmin,
    openModal,
    closeModal,
    bindModalBackdropClose,
    confirmAction,
    refreshBadges,
    getCurrentUser: () => currentUser
  };
})();
