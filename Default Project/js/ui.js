/* AURUM Auto Spa - Shared UI Utilities */
(function () {
  'use strict';

  function getSettings() {
    return window.AurumStore ? AurumStore.getSettings() : { businessName: 'AURUM Auto Spa', logoText: 'AURUM', phone: '', email: '', address: '', currency: 'DZD' };
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function showToast(message, type) {
    let container = document.querySelector('.toast-container');
    if (!container) {
      container = document.createElement('div');
      container.className = 'toast-container';
      document.body.appendChild(container);
    }
    const toast = document.createElement('div');
    toast.className = 'toast toast-' + (type || 'info');
    const icons = { success: 'fa-circle-check', error: 'fa-circle-xmark', warning: 'fa-triangle-exclamation', info: 'fa-circle-info' };
    toast.innerHTML = '<i class="fa-solid ' + (icons[type] || icons.info) + '"></i><span>' + escapeHtml(message) + '</span>';
    container.appendChild(toast);
    requestAnimationFrame(() => toast.classList.add('show'));
    setTimeout(() => {
      toast.classList.remove('show');
      setTimeout(() => toast.remove(), 300);
    }, 3200);
  }

  function setButtonLoading(btn, loading, label) {
    if (!btn) return;
    if (loading) {
      btn.dataset.original = btn.innerHTML;
      btn.disabled = true;
      btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> ' + (label || 'Please wait...');
    } else {
      btn.disabled = false;
      btn.innerHTML = btn.dataset.original || label || 'Submit';
    }
  }

  function renderPublicNav(active) {
    const s = getSettings();
    const user = window.AurumStore ? AurumStore.getCurrentUser() : null;
    const inAdmin = location.pathname.indexOf('/admin/') !== -1;
    const root = inAdmin ? '../' : '';
    const authLink = user
      ? (user.role === 'admin'
          ? '<a class="nav-account" href="' + root + 'admin/index.html"><i class="fa-solid fa-gauge-high"></i> <span>Dashboard</span></a>'
          : '<a class="nav-account" href="' + root + 'account.html"><i class="fa-regular fa-user"></i> <span>' + escapeHtml(user.name.split(' ')[0]) + '</span></a>')
      : '<a class="nav-account" href="' + root + 'login.html"><i class="fa-regular fa-user"></i> <span>Sign In</span></a>';

    return '<header class="site-header" id="site-header">' +
      '<div class="container nav-wrap">' +
        '<a class="brand" href="' + root + 'index.html" aria-label="' + escapeHtml(s.businessName) + ' home">' +
          '<span class="brand-mark"><i class="fa-solid fa-droplet"></i></span>' +
          '<span class="brand-name">' + escapeHtml(s.logoText || 'AURUM') + '</span>' +
          '<span class="brand-sub">AUTO SPA</span>' +
        '</a>' +
        '<button class="nav-toggle" id="nav-toggle" aria-label="Open menu" aria-expanded="false"><span></span><span></span><span></span></button>' +
        '<nav class="main-nav" id="main-nav">' +
          '<a class="nav-link ' + (active==='home'?'active':'') + '" href="' + root + 'index.html">Home</a>' +
          '<a class="nav-link ' + (active==='services'?'active':'') + '" href="' + root + 'services.html">Services</a>' +
          '<a class="nav-link ' + (active==='booking'?'active':'') + '" href="' + root + 'booking.html">Booking</a>' +
          '<a class="nav-link ' + (active==='contact'?'active':'') + '" href="' + root + 'contact.html">Contact</a>' +
        '</nav>' +
        '<div class="nav-actions">' +
          authLink +
          '<a class="btn btn-primary btn-sm" href="' + root + 'booking.html">Book Now</a>' +
        '</div>' +
      '</div>' +
    '</header>';
  }

  function renderFooter() {
    const s = getSettings();
    const inAdmin = location.pathname.indexOf('/admin/') !== -1;
    const root = inAdmin ? '../' : '';
    return '<footer class="site-footer">' +
      '<div class="container footer-grid">' +
        '<div class="footer-brand">' +
          '<a class="brand" href="' + root + 'index.html">' +
            '<span class="brand-mark"><i class="fa-solid fa-droplet"></i></span>' +
            '<span class="brand-name">' + escapeHtml(s.logoText || 'AURUM') + '</span>' +
            '<span class="brand-sub">AUTO SPA</span>' +
          '</a>' +
          '<p class="footer-about">' + escapeHtml(s.description || '') + '</p>' +
          '<div class="footer-socials">' +
            '<a href="#" aria-label="Facebook" class="social"><i class="fa-brands fa-facebook-f"></i></a>' +
            '<a href="#" aria-label="Instagram" class="social"><i class="fa-brands fa-instagram"></i></a>' +
            '<a href="#" aria-label="X" class="social"><i class="fa-brands fa-x-twitter"></i></a>' +
          '</div>' +
        '</div>' +
        '<div class="footer-col">' +
          '<h4>Quick Links</h4>' +
          '<ul>' +
            '<li><a href="' + root + 'index.html">Home</a></li>' +
            '<li><a href="' + root + 'services.html">Services</a></li>' +
            '<li><a href="' + root + 'booking.html">Book an Appointment</a></li>' +
            '<li><a href="' + root + 'contact.html">Contact</a></li>' +
            '<li><a href="' + root + 'login.html">My Account</a></li>' +
          '</ul>' +
        '</div>' +
        '<div class="footer-col">' +
          '<h4>Contact</h4>' +
          '<ul class="footer-contact">' +
            '<li><i class="fa-solid fa-location-dot"></i><span>' + escapeHtml(s.address) + '</span></li>' +
            '<li><i class="fa-solid fa-phone"></i><span>' + escapeHtml(s.phone) + '</span></li>' +
            '<li><i class="fa-solid fa-envelope"></i><span>' + escapeHtml(s.email) + '</span></li>' +
          '</ul>' +
        '</div>' +
        '<div class="footer-col">' +
          '<h4>Working Hours</h4>' +
          '<ul class="footer-hours">' +
            '<li><span>Mon - Sat</span><span>' + escapeHtml(s.workingHours.start) + ' - ' + escapeHtml(s.workingHours.end) + '</span></li>' +
            '<li><span>Sunday</span><span class="muted">Closed</span></li>' +
          '</ul>' +
          '<a class="btn btn-outline btn-sm" style="margin-top:16px" href="' + root + 'booking.html">Reserve a Spot</a>' +
        '</div>' +
      '</div>' +
      '<div class="container footer-bottom">' +
        '<p>&copy; ' + new Date().getFullYear() + ' ' + escapeHtml(s.businessName) + '. All rights reserved.</p>' +
        '<p class="muted">Crafted with care for your car.</p>' +
      '</div>' +
    '</footer>';
  }

  function initPublicChrome(active) {
    const headerMount = document.getElementById('site-header-mount');
    const footerMount = document.getElementById('site-footer-mount');
    if (headerMount) headerMount.outerHTML = renderPublicNav(active);
    if (footerMount) footerMount.outerHTML = renderFooter();

    // sticky header
    const header = document.getElementById('site-header');
    const onScroll = () => { if (header) header.classList.toggle('scrolled', window.scrollY > 20); };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    // mobile nav
    const toggle = document.getElementById('nav-toggle');
    const nav = document.getElementById('main-nav');
    if (toggle && nav) {
      toggle.addEventListener('click', () => {
        const open = nav.classList.toggle('open');
        toggle.classList.toggle('open', open);
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
      nav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
        nav.classList.remove('open');
        toggle.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
      }));
    }

    // reveal on scroll
    initReveal();
  }

  function initReveal() {
    const els = document.querySelectorAll('.reveal');
    if (!('IntersectionObserver' in window)) { els.forEach(el => el.classList.add('visible')); return; }
    const obs = new IntersectionObserver((entries) => {
      entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visible'); obs.unobserve(e.target); } });
    }, { threshold: 0.12 });
    els.forEach(el => obs.observe(el));
  }

  function getQueryParam(name) {
    return new URLSearchParams(location.search).get(name);
  }

  function requireAuth(role) {
    const user = AurumStore.getCurrentUser();
    if (!user) {
      const next = encodeURIComponent(location.pathname.split('/').pop() + location.search);
      location.href = (location.pathname.indexOf('/admin/') !== -1 ? '../login.html' : 'login.html') + '?next=' + next;
      return null;
    }
    if (role && user.role !== role) {
      location.href = user.role === 'admin' ? (location.pathname.indexOf('/admin/') !== -1 ? 'index.html' : 'admin/index.html') : (location.pathname.indexOf('/admin/') !== -1 ? '../account.html' : 'account.html');
      return null;
    }
    return user;
  }

  function statusBadge(status) {
    const map = { pending: 'Pending', confirmed: 'Confirmed', 'in-progress': 'In Progress', completed: 'Completed', cancelled: 'Cancelled' };
    const label = map[status] || status;
    return '<span class="status-badge status-' + escapeHtml(status) + '">' + escapeHtml(label) + '</span>';
  }

  window.AurumUI = {
    escapeHtml,
    showToast,
    setButtonLoading,
    renderPublicNav,
    renderFooter,
    initPublicChrome,
    initReveal,
    getQueryParam,
    requireAuth,
    statusBadge
  };
})();
