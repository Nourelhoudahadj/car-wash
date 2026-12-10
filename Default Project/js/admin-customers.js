/* AURUM Admin - Customers */
(function () {
  'use strict';

  let currentCustomerId = null;

  async function init() {
    const user = await AurumAdmin.initAdmin('customers');
    if (!user) return;
    bindEvents();
    render();
  }

  function bindEvents() {
    document.getElementById('customer-search').addEventListener('input', renderTable);
    document.getElementById('customer-modal-close').addEventListener('click', () => AurumAdmin.closeModal('customer-modal'));
    document.getElementById('customer-close-btn').addEventListener('click', () => AurumAdmin.closeModal('customer-modal'));
    AurumAdmin.bindModalBackdropClose('customer-modal');
    document.getElementById('customer-delete-btn').addEventListener('click', deleteCurrentCustomer);
  }

  function getCustomers() {
    return AurumStore.getUsers().filter(u => u.role === 'customer');
  }

  function getBookingsForCustomer(customerId) {
    return AurumStore.getBookings().filter(b => b.customerId === customerId).sort((a,b) => (b.date + b.time).localeCompare(a.date + a.time));
  }

  function getGuestStats() {
    // not shown as customers but useful; we focus on registered customers
    return null;
  }

  function render() {
    renderStats();
    renderTable();
  }

  function renderStats() {
    const customers = getCustomers();
    const bookings = AurumStore.getBookings();
    const withBookings = customers.filter(c => bookings.some(b => b.customerId === c.id)).length;
    const totalSpend = bookings.filter(b => b.status === 'completed' && b.customerId).reduce((s, b) => s + (Number(b.price) || 0), 0);
    document.getElementById('cust-total').textContent = customers.length;
    document.getElementById('cust-active').textContent = withBookings;
    document.getElementById('cust-spend').textContent = AurumStore.formatPrice(totalSpend);
  }

  function renderTable() {
    const q = document.getElementById('customer-search').value.trim().toLowerCase();
    const customers = getCustomers().filter(c => {
      if (!q) return true;
      return (c.name + ' ' + c.email + ' ' + (c.phone || '')).toLowerCase().indexOf(q) !== -1;
    }).sort((a, b) => (a.name || '').localeCompare(b.name || ''));

    document.getElementById('customers-count').textContent = customers.length + ' customer' + (customers.length === 1 ? '' : 's');
    const tbody = document.getElementById('customers-tbody');
    if (customers.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6"><div class="table-empty"><i class="fa-solid fa-users"></i><h4>No customers found</h4><p>Registered customers will appear here.</p></div></td></tr>';
      return;
    }

    tbody.innerHTML = customers.map(c => {
      const bookings = getBookingsForCustomer(c.id);
      const spent = bookings.filter(b => b.status === 'completed').reduce((s, b) => s + (Number(b.price) || 0), 0);
      return `
        <tr>
          <td>
            <div class="td-primary">${AurumUI.escapeHtml(c.name)}</div>
            <div class="td-muted">${AurumUI.escapeHtml(c.email)}</div>
          </td>
          <td>${AurumUI.escapeHtml(c.phone || '—')}</td>
          <td>${c.createdAt ? AurumStore.formatDate(c.createdAt.slice(0,10)) : '—'}</td>
          <td>${bookings.length}</td>
          <td>${AurumStore.formatPrice(spent)}</td>
          <td>
            <div class="table-actions">
              <button class="icon-btn" data-view-cust="${AurumUI.escapeHtml(c.id)}" title="View details"><i class="fa-regular fa-eye"></i></button>
              <button class="icon-btn danger" data-del-cust="${AurumUI.escapeHtml(c.id)}" title="Delete"><i class="fa-solid fa-trash"></i></button>
            </div>
          </td>
        </tr>
      `;
    }).join('');

    tbody.querySelectorAll('[data-view-cust]').forEach(btn => btn.addEventListener('click', () => openCustomer(btn.dataset.viewCust)));
    tbody.querySelectorAll('[data-del-cust]').forEach(btn => btn.addEventListener('click', () => deleteCustomer(btn.dataset.delCust)));
  }

  function openCustomer(id) {
    const c = AurumStore.getUsers().find(u => u.id === id);
    if (!c) { AurumUI.showToast('Customer not found.', 'error'); return; }
    currentCustomerId = id;
    const bookings = getBookingsForCustomer(id);
    const spent = bookings.filter(b => b.status === 'completed').reduce((s, b) => s + (Number(b.price) || 0), 0);
    const lastBooking = bookings[0];

    document.getElementById('customer-modal-title').textContent = c.name;
    document.getElementById('customer-modal-sub').textContent = c.email;
    document.getElementById('customer-detail-grid').innerHTML = `
      <div class="detail-item"><div class="detail-label">Full Name</div><div class="detail-value">${AurumUI.escapeHtml(c.name)}</div></div>
      <div class="detail-item"><div class="detail-label">Email</div><div class="detail-value">${AurumUI.escapeHtml(c.email)}</div></div>
      <div class="detail-item"><div class="detail-label">Phone</div><div class="detail-value">${AurumUI.escapeHtml(c.phone || '—')}</div></div>
      <div class="detail-item"><div class="detail-label">Joined</div><div class="detail-value">${c.createdAt ? AurumStore.formatDateTime(c.createdAt) : '—'}</div></div>
      <div class="detail-item"><div class="detail-label">Total Bookings</div><div class="detail-value">${bookings.length}</div></div>
      <div class="detail-item"><div class="detail-label">Total Spent</div><div class="detail-value" style="color:var(--accent-2); font-weight:700;">${AurumStore.formatPrice(spent)}</div></div>
      <div class="detail-item full"><div class="detail-label">Last Booking</div><div class="detail-value">${lastBooking ? AurumStore.formatDate(lastBooking.date) + ' — ' + AurumUI.escapeHtml(lastBooking.serviceName) : '<span class="muted">No bookings yet</span>'}</div></div>
    `;

    const tbody = document.getElementById('customer-bookings-body');
    if (bookings.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5"><div class="table-empty" style="padding:28px;"><i class="fa-regular fa-calendar"></i><h4>No bookings</h4><p>This customer has not made any bookings yet.</p></div></td></tr>';
    } else {
      tbody.innerHTML = bookings.map(b => `
        <tr>
          <td class="td-muted">#${AurumUI.escapeHtml(b.id.slice(-6).toUpperCase())}</td>
          <td>${AurumUI.escapeHtml(b.serviceName)}</td>
          <td>${AurumStore.formatDate(b.date)} ${AurumUI.escapeHtml(b.time)}</td>
          <td>${AurumStore.formatPrice(b.price)}</td>
          <td>${AurumUI.statusBadge(b.status)}</td>
        </tr>
      `).join('');
    }

    AurumAdmin.openModal('customer-modal');
  }

  function deleteCurrentCustomer() {
    if (!currentCustomerId) return;
    deleteCustomer(currentCustomerId, true);
  }

  function deleteCustomer(id, fromModal) {
    const user = AurumStore.getUsers().find(u => u.id === id);
    if (!user) return;
    const bookingCount = AurumStore.getBookings().filter(b => b.customerId === id).length;
    const msg = bookingCount > 0
      ? `Delete ${user.name}'s account? Their ${bookingCount} booking(s) will remain but will no longer be linked to an account.`
      : `Delete ${user.name}'s account? This cannot be undone.`;
    if (!AurumAdmin.confirmAction(msg)) return;

    AurumStore.saveUsers(AurumStore.getUsers().filter(u => u.id !== id));
    // detach bookings (keep records)
    const bookings = AurumStore.getBookings().map(b => b.customerId === id ? { ...b, customerId: null } : b);
    AurumStore.saveBookings(bookings);

    if (fromModal) AurumAdmin.closeModal('customer-modal');
    AurumUI.showToast('Customer deleted.', 'success');
    render();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
