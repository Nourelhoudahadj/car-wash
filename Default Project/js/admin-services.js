/* AURUM Admin - Services Management */
(function () {
  'use strict';

  async function init() {
    const user = await AurumAdmin.initAdmin('services');
    if (!user) return;
    bindEvents();
    render();
  }

  function bindEvents() {
    document.getElementById('add-service-btn').addEventListener('click', () => openServiceModal());
    document.getElementById('service-modal-close').addEventListener('click', () => AurumAdmin.closeModal('service-modal'));
    document.getElementById('service-cancel-btn').addEventListener('click', () => AurumAdmin.closeModal('service-modal'));
    AurumAdmin.bindModalBackdropClose('service-modal');
    document.getElementById('service-save-btn').addEventListener('click', saveService);
    document.getElementById('service-search').addEventListener('input', render);
  }

  function getFiltered() {
    const q = document.getElementById('service-search').value.trim().toLowerCase();
    return AurumStore.getServices().filter(s => {
      if (!q) return true;
      return (s.name + ' ' + s.description).toLowerCase().indexOf(q) !== -1;
    });
  }

  function render() {
    const list = document.getElementById('services-admin-list');
    const services = getFiltered();
    document.getElementById('services-count').textContent = services.length + ' service' + (services.length === 1 ? '' : 's');

    if (services.length === 0) {
      list.innerHTML = '<div class="empty-state" style="margin:24px;"><i class="fa-solid fa-car-side"></i><h3>No services found</h3><p>Add your first service to display it on the website.</p><button class="btn btn-primary" id="empty-add-service">Add Service</button></div>';
      const btn = document.getElementById('empty-add-service');
      if (btn) btn.addEventListener('click', () => openServiceModal());
      return;
    }

    list.innerHTML = services.map(s => `
      <div class="service-admin-item">
        <img class="service-admin-thumb" src="${AurumUI.escapeHtml(s.image)}" alt="${AurumUI.escapeHtml(s.name)}" onerror="this.src='https://images.unsplash.com/photo-1601362840469-51e4d8d58785?auto=format&fit=crop&w=300&q=60'">
        <div>
          <div class="service-admin-name">
            ${AurumUI.escapeHtml(s.name)}
            <span class="pill ${s.active ? 'pill-active' : 'pill-inactive'}">${s.active ? 'Active' : 'Inactive'}</span>
            ${s.featured ? '<span class="pill" style="color:#5bb0ff;background:rgba(45,140,255,0.1);border:1px solid rgba(45,140,255,0.2);">Featured</span>' : ''}
          </div>
          <div class="service-admin-desc">${AurumUI.escapeHtml(s.description)}</div>
          <div class="service-admin-meta">
            <span><i class="fa-solid fa-tag"></i> ${AurumStore.formatPrice(s.price)}</span>
            <span><i class="fa-regular fa-clock"></i> ${formatDuration(s.duration)}</span>
          </div>
        </div>
        <div class="service-admin-actions">
          <button class="btn btn-outline btn-sm" data-edit-svc="${AurumUI.escapeHtml(s.id)}"><i class="fa-solid fa-pen"></i> Edit</button>
          <button class="icon-btn" data-toggle-svc="${AurumUI.escapeHtml(s.id)}" title="${s.active ? 'Deactivate' : 'Activate'}"><i class="fa-solid ${s.active ? 'fa-eye-slash' : 'fa-eye'}"></i></button>
          <button class="icon-btn danger" data-delete-svc="${AurumUI.escapeHtml(s.id)}" title="Delete"><i class="fa-solid fa-trash"></i></button>
        </div>
      </div>
    `).join('');

    list.querySelectorAll('[data-edit-svc]').forEach(btn => btn.addEventListener('click', () => openServiceModal(btn.dataset.editSvc)));
    list.querySelectorAll('[data-toggle-svc]').forEach(btn => btn.addEventListener('click', () => toggleService(btn.dataset.toggleSvc)));
    list.querySelectorAll('[data-delete-svc]').forEach(btn => btn.addEventListener('click', () => deleteService(btn.dataset.deleteSvc)));
  }

  function formatDuration(mins) {
    mins = Number(mins) || 0;
    if (mins < 60) return mins + ' min';
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return m ? (h + 'h ' + m + 'm') : (h + 'h');
  }

  function openServiceModal(id) {
    const isEdit = !!id;
    const service = isEdit ? AurumStore.getServices().find(s => s.id === id) : null;
    document.getElementById('service-modal-title').textContent = isEdit ? 'Edit Service' : 'Add Service';
    document.getElementById('service-id').value = service ? service.id : '';
    document.getElementById('service-name').value = service ? service.name : '';
    document.getElementById('service-desc').value = service ? service.description : '';
    document.getElementById('service-price').value = service ? service.price : '';
    document.getElementById('service-duration').value = service ? service.duration : '';
    document.getElementById('service-image').value = service ? service.image : '';
    document.getElementById('service-active').checked = service ? !!service.active : true;
    document.getElementById('service-featured').checked = service ? !!service.featured : false;
    clearErrors();
    AurumAdmin.openModal('service-modal');
  }

  function clearErrors() {
    ['err-svc-name','err-svc-desc','err-svc-price','err-svc-duration','err-svc-image'].forEach(id => {
      const el = document.getElementById(id); if (el) el.textContent = '';
    });
  }
  function setErr(id, msg) { const el = document.getElementById(id); if (el) el.textContent = msg; }

  function saveService() {
    clearErrors();
    const id = document.getElementById('service-id').value.trim();
    const name = document.getElementById('service-name').value.trim();
    const description = document.getElementById('service-desc').value.trim();
    const price = Number(document.getElementById('service-price').value);
    const duration = Number(document.getElementById('service-duration').value);
    const image = document.getElementById('service-image').value.trim();
    const active = document.getElementById('service-active').checked;
    const featured = document.getElementById('service-featured').checked;

    let ok = true;
    if (!name) { setErr('err-svc-name', 'Service name is required.'); ok = false; }
    if (!description) { setErr('err-svc-desc', 'Description is required.'); ok = false; }
    if (!(price >= 0) || document.getElementById('service-price').value === '') { setErr('err-svc-price', 'Enter a valid price.'); ok = false; }
    if (!(duration > 0)) { setErr('err-svc-duration', 'Enter a valid duration in minutes.'); ok = false; }
    if (!image) { setErr('err-svc-image', 'Image URL is required.'); ok = false; }
    else if (!/^https?:\/\/.+/i.test(image)) { setErr('err-svc-image', 'Enter a valid URL (starting with http/https).'); ok = false; }
    if (!ok) return;

    const services = AurumStore.getServices();
    if (id) {
      const idx = services.findIndex(s => s.id === id);
      if (idx === -1) { AurumUI.showToast('Service not found.', 'error'); return; }
      services[idx] = { ...services[idx], name, description, price, duration, image, active, featured, updatedAt: new Date().toISOString() };
      AurumUI.showToast('Service updated.', 'success');
    } else {
      services.push({
        id: AurumStore.uid('svc'),
        name, description, price, duration, image, active, featured,
        createdAt: new Date().toISOString()
      });
      AurumUI.showToast('Service added.', 'success');
    }
    AurumStore.saveServices(services);
    AurumAdmin.closeModal('service-modal');
    render();
  }

  function toggleService(id) {
    const services = AurumStore.getServices();
    const idx = services.findIndex(s => s.id === id);
    if (idx === -1) return;
    services[idx].active = !services[idx].active;
    services[idx].updatedAt = new Date().toISOString();
    AurumStore.saveServices(services);
    AurumUI.showToast(services[idx].active ? 'Service activated.' : 'Service deactivated.', 'success');
    render();
  }

  function deleteService(id) {
    const services = AurumStore.getServices();
    const svc = services.find(s => s.id === id);
    if (!svc) return;
    // warn if bookings exist
    const hasBookings = AurumStore.getBookings().some(b => b.serviceId === id);
    const msg = hasBookings
      ? 'This service has existing bookings. Deleting it will not remove past bookings, but it will no longer be available. Continue?'
      : 'Delete this service? This cannot be undone.';
    if (!AurumAdmin.confirmAction(msg)) return;
    AurumStore.saveServices(services.filter(s => s.id !== id));
    AurumUI.showToast('Service deleted.', 'success');
    render();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
