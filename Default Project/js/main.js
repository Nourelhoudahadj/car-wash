/* AURUM Auto Spa - Main (Home + Services page) */
(function () {
  'use strict';

  async function init() {
    await AurumStore.seed();
    const page = document.body.dataset.page;
    AurumUI.initPublicChrome(page === 'services' ? 'services' : 'home');

    if (page === 'home') {
      renderHomeServices();
      initCounters();
    }
    if (page === 'services') {
      renderServicesPage();
      bindServiceFilters();
    }
  }

  function serviceCardHtml(s, showBook) {
    const price = AurumStore.formatPrice(s.price);
    const duration = formatDuration(s.duration);
    return '<article class="service-card reveal" data-category="' + AurumUI.escapeHtml(categoryFor(s)) + '">' +
      '<div class="service-media">' +
        '<img src="' + AurumUI.escapeHtml(s.image) + '" alt="' + AurumUI.escapeHtml(s.name) + '" loading="lazy">' +
        (s.featured ? '<span class="service-badge">Popular</span>' : '') +
      '</div>' +
      '<div class="service-body">' +
        '<div class="service-top">' +
          '<h3 class="service-name">' + AurumUI.escapeHtml(s.name) + '</h3>' +
          '<div class="service-price">' + price + '</div>' +
        '</div>' +
        '<p class="service-desc">' + AurumUI.escapeHtml(s.description) + '</p>' +
        '<div class="service-meta">' +
          '<span><i class="fa-regular fa-clock"></i> ' + duration + '</span>' +
          '<span><i class="fa-solid fa-shield-halved"></i> Premium care</span>' +
        '</div>' +
        '<div class="service-footer">' +
          '<a class="link-arrow" href="booking.html?service=' + encodeURIComponent(s.id) + '">Book this service <i class="fa-solid fa-arrow-right"></i></a>' +
        '</div>' +
      '</div>' +
    '</article>';
  }

  function formatDuration(mins) {
    mins = Number(mins) || 0;
    if (mins < 60) return mins + ' min';
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return m ? (h + 'h ' + m + 'm') : (h + 'h');
  }

  function categoryFor(s) {
    const n = (s.name || '').toLowerCase();
    if (n.includes('interior')) return 'interior';
    if (n.includes('engine') || n.includes('ceramic') || n.includes('coat') || n.includes('protect')) return 'protection';
    if (n.includes('full') || n.includes('detail')) return 'detailing';
    return 'exterior';
  }

  function renderHomeServices() {
    const container = document.getElementById('home-services');
    if (!container) return;
    const services = AurumStore.getServices().filter(s => s.active).slice(0, 3);
    if (services.length === 0) {
      container.innerHTML = '<div class="empty-state" style="grid-column:1/-1"><i class="fa-solid fa-car-side"></i><h3>No services available</h3><p>Please check back soon.</p></div>';
      return;
    }
    container.innerHTML = services.map(s => serviceCardHtml(s)).join('');
    AurumUI.initReveal();
  }

  function renderServicesPage() {
    const container = document.getElementById('services-list');
    if (!container) return;
    const services = AurumStore.getServices().filter(s => s.active);
    if (services.length === 0) {
      container.innerHTML = '<div class="empty-state" style="grid-column:1/-1"><i class="fa-solid fa-car-side"></i><h3>No services available</h3><p>Our service menu is being updated. Please check back soon.</p></div>';
      return;
    }
    container.innerHTML = services.map(s => serviceCardHtml(s)).join('');
    AurumUI.initReveal();
  }

  function bindServiceFilters() {
    const buttons = document.querySelectorAll('[data-filter]');
    if (!buttons.length) return;
    buttons.forEach(btn => {
      btn.addEventListener('click', () => {
        buttons.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const filter = btn.dataset.filter;
        document.querySelectorAll('#services-list .service-card').forEach(card => {
          const match = filter === 'all' || card.dataset.category === filter;
          card.style.display = match ? '' : 'none';
        });
      });
    });
  }

  function initCounters() {
    const counters = document.querySelectorAll('.stat-number[data-count]');
    if (!counters.length) return;
    const animate = (el) => {
      const target = Number(el.dataset.count);
      const suffix = el.dataset.suffix || '';
      const duration = 1800;
      const start = performance.now();
      const step = (now) => {
        const p = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - p, 3);
        const val = Math.floor(eased * target);
        el.innerHTML = val.toLocaleString('en-US') + '<span class="stat-suffix">' + AurumUI.escapeHtml(suffix) + '</span>';
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };

    if (!('IntersectionObserver' in window)) { counters.forEach(animate); return; }
    const obs = new IntersectionObserver((entries) => {
      entries.forEach(e => { if (e.isIntersecting) { animate(e.target); obs.unobserve(e.target); } });
    }, { threshold: 0.4 });
    counters.forEach(c => obs.observe(c));
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
