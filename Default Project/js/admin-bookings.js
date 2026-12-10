/* AURUM Admin - Bookings */
(function () {
  'use strict';

  let calYear, calMonth; // month is 0-based
  let currentView = 'table';

  async function init() {
    const user = await AurumAdmin.initAdmin('bookings');
    if (!user) return;
    const now = new Date();
    calYear = now.getFullYear();
    calMonth = now.getMonth();
    populateServiceFilter();
    bindEvents();
    render();
  }

  function populateServiceFilter() {
    const services = AurumStore.getServices();
    const sel = document.getElementById('filter-service');
    const editSel = document.getElementById('edit-service');
    const options = '<option value="all">All Services</option>' + services.map(s => '<option value="' + AurumUI.escapeHtml(s.id) + '">' + AurumUI.escapeHtml(s.name) + '</option>').join('');
    sel.innerHTML = options;
    editSel.innerHTML = '<option value="">Select service</option>' + services.map(s => '<option value="' + AurumUI.escapeHtml(s.id) + '" data-price="' + s.price + '" data-name="' + AurumUI.escapeHtml(s.name) + '">' + AurumUI.escapeHtml(s.name) + '</option>').join('');
  }

  function bindEvents() {
    document.getElementById('booking-search').addEventListener('input', renderTable);
    document.getElementById('filter-status').addEventListener('change', renderTable);
    document.getElementById('filter-service').addEventListener('change', renderTable);
    document.getElementById('filter-date').addEventListener('change', renderTable);
    document.getElementById('clear-filters').addEventListener('click', () => {
      document.getElementById('booking-search').value = '';
      document.getElementById('filter-status').value = 'all';
      document.getElementById('filter-service').value = 'all';
      document.getElementById('filter-date').value = '';
      renderTable();
    });

    // view toggle
    document.querySelectorAll('#view-toggle button').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#view-toggle button').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentView = btn.dataset.view;
        document.getElementById('bookings-table-view').style.display = currentView === 'table' ? '' : 'none';
        document.getElementById('bookings-calendar-view').style.display = currentView === 'calendar' ? '' : 'none';
        if (currentView === 'calendar') renderCalendar();
      });
    });

    // calendar nav
    document.getElementById('cal-prev').addEventListener('click', () => { calMonth--; if (calMonth < 0) { calMonth = 11; calYear--; } renderCalendar(); });
    document.getElementById('cal-next').addEventListener('click', () => { calMonth++; if (calMonth > 11) { calMonth = 0; calYear++; } renderCalendar(); });
    document.getElementById('cal-today').addEventListener('click', () => { const n = new Date(); calYear = n.getFullYear(); calMonth = n.getMonth(); renderCalendar(); });

    // modal
    document.getElementById('booking-modal-close').addEventListener('click', () => AurumAdmin.closeModal('booking-modal'));
    document.getElementById('booking-cancel-btn').addEventListener('click', () => AurumAdmin.closeModal('booking-modal'));
    AurumAdmin.bindModalBackdropClose('booking-modal');
    document.getElementById('booking-save-btn').addEventListener('click', saveBooking);
    document.getElementById('booking-delete-btn').addEventListener('click', deleteBooking);

    // when service changes in edit modal, update price
    document.getElementById('edit-service').addEventListener('change', (e) => {
      const opt = e.target.selectedOptions[0];
      if (opt && opt.dataset.price) {
        document.getElementById('edit-price').value = opt.dataset.price;
      }
    });
  }

  function getFiltered() {
    const q = document.getElementById('booking-search').value.trim().toLowerCase();
    const status = document.getElementById('filter-status').value;
    const service = document.getElementById('filter-service').value;
    const date = document.getElementById('filter-date').value;
    return AurumStore.getBookings().filter(b => {
      if (status !== 'all' && b.status !== status) return false;
      if (service !== 'all' && b.serviceId !== service) return false;
      if (date && b.date !== date) return false;
      if (q) {
        const hay = (b.customerName + ' ' + b.phone + ' ' + b.id + ' ' + b.serviceName + ' ' + b.vehicleType).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    }).sort((a, b) => {
      const da = (a.date || '') + ' ' + (a.time || '');
      const db = (b.date || '') + ' ' + (b.time || '');
      return db.localeCompare(da);
    });
  }

  function render() {
    renderTable();
  }

  function renderTable() {
    const rows = getFiltered();
    const tbody = document.getElementById('bookings-tbody');
    if (rows.length === 0) {
      tbody.innerHTML = '<tr><td colspan="9"><div class="table-empty"><i class="fa-regular fa-calendar-xmark"></i><h4>No bookings found</h4><p>Try adjusting your filters or create a new booking.</p></div></td></tr>';
      document.getElementById('bookings-count').textContent = '0 bookings';
      return;
    }
    tbody.innerHTML = rows.map(b => `
      <tr>
        <td class="td-muted">#${AurumUI.escapeHtml(b.id.slice(-6).toUpperCase())}</td>
        <td>
          <div class="td-primary">${AurumUI.escapeHtml(b.customerName)}</div>
          <div class="td-muted">${AurumUI.escapeHtml(b.phone || '')}</div>
        </td>
        <td>${AurumUI.escapeHtml(b.serviceName)}</td>
        <td>${AurumUI.escapeHtml(b.vehicleType || '—')}</td>
        <td>${AurumStore.formatDate(b.date)}</td>
        <td>${AurumUI.escapeHtml(b.time)}</td>
        <td>${AurumStore.formatPrice(b.price)}</td>
        <td>${AurumUI.statusBadge(b.status)}</td>
        <td>
          <div class="table-actions">
            <button class="icon-btn" data-view-booking="${AurumUI.escapeHtml(b.id)}" title="View / Edit"><i class="fa-solid fa-pen"></i></button>
            <button class="icon-btn danger" data-del-booking="${AurumUI.escapeHtml(b.id)}" title="Delete"><i class="fa-solid fa-trash"></i></button>
          </div>
        </td>
      </tr>
    `).join('');
    document.getElementById('bookings-count').textContent = rows.length + ' booking' + (rows.length === 1 ? '' : 's');

    tbody.querySelectorAll('[data-view-booking]').forEach(btn => btn.addEventListener('click', () => openBooking(btn.dataset.viewBooking)));
    tbody.querySelectorAll('[data-del-booking]').forEach(btn => btn.addEventListener('click', () => deleteBookingById(btn.dataset.delBooking)));
  }

  function renderCalendar() {
    const label = new Date(calYear, calMonth, 1).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
    document.getElementById('cal-month-label').textContent = label;
    const grid = document.getElementById('calendar-grid');
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    let html = days.map(d => '<div class="cal-head">' + d + '</div>').join('');

    const first = new Date(calYear, calMonth, 1);
    let startDay = first.getDay(); // 0 Sun
    startDay = (startDay + 6) % 7; // make Monday=0
    const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
    const prevDays = new Date(calYear, calMonth, 0).getDate();
    const totalCells = Math.ceil((startDay + daysInMonth) / 7) * 7;

    const bookings = AurumStore.getBookings();
    const today = AurumStore.todayISO();

    for (let i = 0; i < totalCells; i++) {
      const dayNum = i - startDay + 1;
      let cellYear = calYear, cellMonth = calMonth, cellDay = dayNum, outside = false;
      if (dayNum < 1) { outside = true; cellMonth--; if (cellMonth < 0) { cellMonth = 11; cellYear--; } cellDay = prevDays + dayNum; }
      else if (dayNum > daysInMonth) { outside = true; cellMonth++; if (cellMonth > 11) { cellMonth = 0; cellYear++; } cellDay = dayNum - daysInMonth; }
      const iso = cellYear + '-' + String(cellMonth + 1).padStart(2, '0') + '-' + String(cellDay).padStart(2, '0');
      const dayBookings = bookings.filter(b => b.date === iso).sort((a,b) => (a.time||'').localeCompare(b.time||''));
      const isToday = iso === today;
      const visible = dayBookings.slice(0, 3);
      const more = dayBookings.length - visible.length;
      html += '<div class="cal-cell ' + (outside ? 'outside' : '') + (isToday ? ' today' : '') + '" data-cal-date="' + iso + '">' +
        '<div class="cal-day-num">' + cellDay + '</div>' +
        '<div class="cal-events">' +
          visible.map(b => '<div class="cal-event ' + AurumUI.escapeHtml(b.status) + '" title="' + AurumUI.escapeHtml(b.time + ' ' + b.customerName + ' - ' + b.serviceName) + '" data-view-booking="' + AurumUI.escapeHtml(b.id) + '">' + AurumUI.escapeHtml(b.time + ' ' + b.customerName.split(' ')[0]) + '</div>').join('') +
          (more > 0 ? '<div class="cal-more">+' + more + ' more</div>' : '') +
        '</div>' +
        '<div class="cal-dot-wrap">' + dayBookings.slice(0,5).map(b => '<span class="cal-dot" style="background:' + dotColor(b.status) + '"></span>').join('') + '</div>' +
      '</div>';
    }
    grid.innerHTML = html;
    grid.querySelectorAll('[data-view-booking]').forEach(el => el.addEventListener('click', (e) => { e.stopPropagation(); openBooking(el.dataset.viewBooking); }));
    // clicking a day filters table by date
    grid.querySelectorAll('[data-cal-date]').forEach(cell => {
      cell.addEventListener('click', () => {
        document.getElementById('filter-date').value = cell.dataset.calDate;
        document.querySelectorAll('#view-toggle button').forEach(b => b.classList.toggle('active', b.dataset.view === 'table'));
        currentView = 'table';
        document.getElementById('bookings-table-view').style.display = '';
        document.getElementById('bookings-calendar-view').style.display = 'none';
        renderTable();
      });
    });
  }

  function dotColor(status) {
    const map = { pending: '#f0b45c', confirmed: '#2d8cff', 'in-progress': '#a777ff', completed: '#3ecf8e', cancelled: '#8a909a' };
    return map[status] || '#888';
  }

  function openBooking(id) {
    const b = AurumStore.getBookings().find(x => x.id === id);
    if (!b) { AurumUI.showToast('Booking not found.', 'error'); return; }
    document.getElementById('booking-modal-title').textContent = 'Booking #' + b.id.slice(-6).toUpperCase();
    document.getElementById('booking-modal-sub').textContent = 'Created ' + (b.createdAt ? AurumStore.formatDateTime(b.createdAt) : '—');
    document.getElementById('booking-detail-grid').innerHTML = `
      <div class="detail-item"><div class="detail-label">Customer</div><div class="detail-value">${AurumUI.escapeHtml(b.customerName)}</div></div>
      <div class="detail-item"><div class="detail-label">Phone</div><div class="detail-value">${AurumUI.escapeHtml(b.phone || '—')}</div></div>
      <div class="detail-item"><div class="detail-label">Service</div><div class="detail-value">${AurumUI.escapeHtml(b.serviceName)}</div></div>
      <div class="detail-item"><div class="detail-label">Vehicle</div><div class="detail-value">${AurumUI.escapeHtml(b.vehicleType || '—')}</div></div>
      <div class="detail-item"><div class="detail-label">Date & Time</div><div class="detail-value">${AurumStore.formatDate(b.date)} at ${AurumUI.escapeHtml(b.time)}</div></div>
      <div class="detail-item"><div class="detail-label">Amount</div><div class="detail-value" style="color:var(--accent-2); font-weight:700;">${AurumStore.formatPrice(b.price)}</div></div>
      <div class="detail-item full"><div class="detail-label">Notes</div><div class="detail-value">${b.notes ? AurumUI.escapeHtml(b.notes) : '<span class="muted">No notes</span>'}</div></div>
      <div class="detail-item"><div class="detail-label">Status</div><div class="detail-value">${AurumUI.statusBadge(b.status)}</div></div>
      <div class="detail-item"><div class="detail-label">Customer Account</div><div class="detail-value">${b.customerId ? '<span style="color:#3ecf8e;">Registered</span>' : '<span class="muted">Guest</span>'}</div></div>
    `;
    // fill form
    document.getElementById('edit-booking-id').value = b.id;
    document.getElementById('edit-status').value = b.status;
    document.getElementById('edit-service').value = b.serviceId || '';
    document.getElementById('edit-date').value = b.date || '';
    document.getElementById('edit-time').value = b.time || '';
    document.getElementById('edit-name').value = b.customerName || '';
    document.getElementById('edit-phone').value = b.phone || '';
    document.getElementById('edit-vehicle').value = b.vehicleType || 'Sedan';
    document.getElementById('edit-price').value = b.price || 0;
    document.getElementById('edit-notes').value = b.notes || '';
    document.getElementById('edit-booking-error').textContent = '';
    AurumAdmin.openModal('booking-modal');
  }

  function saveBooking() {
    const id = document.getElementById('edit-booking-id').value;
    const bookings = AurumStore.getBookings();
    const idx = bookings.findIndex(b => b.id === id);
    if (idx === -1) { AurumUI.showToast('Booking not found.', 'error'); return; }
    const b = bookings[idx];
    const name = document.getElementById('edit-name').value.trim();
    const phone = document.getElementById('edit-phone').value.trim();
    const date = document.getElementById('edit-date').value;
    const time = document.getElementById('edit-time').value;
    const serviceId = document.getElementById('edit-service').value;
    const status = document.getElementById('edit-status').value;
    const err = document.getElementById('edit-booking-error');
    err.textContent = '';

    if (!name) { err.textContent = 'Customer name is required.'; return; }
    if (!phone) { err.textContent = 'Phone number is required.'; return; }
    if (!date) { err.textContent = 'Date is required.'; return; }
    if (!time) { err.textContent = 'Time is required.'; return; }

    // double-booking check (exclude self, ignore cancelled)
    const conflict = bookings.find(x => x.id !== id && x.date === date && x.time === time && x.status !== 'cancelled');
    if (conflict && status !== 'cancelled') {
      err.textContent = 'This time slot is already booked for another appointment.';
      return;
    }

    const service = AurumStore.getServices().find(s => s.id === serviceId);
    b.customerName = name;
    b.phone = phone;
    b.date = date;
    b.time = time;
    b.status = status;
    b.vehicleType = document.getElementById('edit-vehicle').value;
    b.price = Number(document.getElementById('edit-price').value) || 0;
    b.notes = document.getElementById('edit-notes').value.trim();
    if (service) { b.serviceId = service.id; b.serviceName = service.name; }
    b.updatedAt = new Date().toISOString();

    bookings[idx] = b;
    AurumStore.saveBookings(bookings);
    AurumAdmin.closeModal('booking-modal');
    AurumUI.showToast('Booking updated.', 'success');
    AurumAdmin.refreshBadges();
    renderTable();
    if (currentView === 'calendar') renderCalendar();
  }

  function deleteBooking() {
    const id = document.getElementById('edit-booking-id').value;
    deleteBookingById(id, true);
  }

  function deleteBookingById(id, fromModal) {
    if (!AurumAdmin.confirmAction('Delete this booking permanently? This cannot be undone.')) return;
    const bookings = AurumStore.getBookings().filter(b => b.id !== id);
    AurumStore.saveBookings(bookings);
    if (fromModal) AurumAdmin.closeModal('booking-modal');
    AurumUI.showToast('Booking deleted.', 'success');
    AurumAdmin.refreshBadges();
    renderTable();
    if (currentView === 'calendar') renderCalendar();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
