/* AURUM Auto Spa - Customer Account */
(function () {
  'use strict';

  let currentUser = null;

  async function init() {
    await AurumStore.seed();
    currentUser = AurumUI.requireAuth('customer');
    if (!currentUser) return;

    AurumUI.initPublicChrome('');
    renderProfileHeader();
    renderStats();
    renderBookings();
    bindTabs();
    bindProfileForm();
    bindLogout();
  }

  function getUserRecord() {
    return AurumStore.getUsers().find(u => u.id === currentUser.id);
  }

  function renderProfileHeader() {
    const first = currentUser.name.split(' ')[0] || 'Customer';
    document.getElementById('account-first-name').textContent = first;
    document.getElementById('account-avatar').textContent = (currentUser.name || 'C').charAt(0).toUpperCase();
    document.getElementById('account-user-name').textContent = currentUser.name;
    document.getElementById('account-user-email').textContent = currentUser.email;

    // Prefill profile form
    document.getElementById('profile-name').value = currentUser.name || '';
    document.getElementById('profile-email').value = currentUser.email || '';
    document.getElementById('profile-phone').value = currentUser.phone || '';
  }

  function getMyBookings() {
    return AurumStore.getBookings()
      .filter(b => b.customerId === currentUser.id)
      .sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
  }

  function renderStats() {
    const bookings = getMyBookings();
    const today = AurumStore.todayISO();
    const upcoming = bookings.filter(b => b.date >= today && b.status !== 'cancelled' && b.status !== 'completed').length;
    const completed = bookings.filter(b => b.status === 'completed').length;
    const spent = bookings.filter(b => b.status === 'completed').reduce((sum, b) => sum + (Number(b.price) || 0), 0);
    document.getElementById('stat-upcoming').textContent = upcoming;
    document.getElementById('stat-completed').textContent = completed;
    document.getElementById('stat-spent').textContent = AurumStore.formatPrice(spent);
  }

  function renderBookings() {
    const list = document.getElementById('account-bookings-list');
    const bookings = getMyBookings();
    if (bookings.length === 0) {
      list.innerHTML = '<div class="empty-state"><i class="fa-regular fa-calendar"></i><h3>No bookings yet</h3><p>Your appointments will appear here once you book a service.</p><a href="booking.html" class="btn btn-primary">Book an Appointment</a></div>';
      return;
    }
    const today = AurumStore.todayISO();
    list.innerHTML = bookings.map(b => {
      const canCancel = (b.status === 'pending' || b.status === 'confirmed') && b.date >= today;
      return '<div class="booking-item">' +
        '<div>' +
          '<div class="booking-item-title">' + AurumUI.escapeHtml(b.serviceName) + '</div>' +
          '<div class="booking-item-meta">' +
            '<span><i class="fa-regular fa-calendar"></i> ' + AurumStore.formatDate(b.date) + '</span>' +
            '<span><i class="fa-regular fa-clock"></i> ' + AurumUI.escapeHtml(b.time) + '</span>' +
            '<span><i class="fa-solid fa-car-side"></i> ' + AurumUI.escapeHtml(b.vehicleType) + '</span>' +
            '<span><i class="fa-solid fa-hashtag"></i> ' + AurumUI.escapeHtml(b.id.slice(-8).toUpperCase()) + '</span>' +
          '</div>' +
        '</div>' +
        '<div class="booking-item-right">' +
          '<div class="booking-item-price">' + AurumStore.formatPrice(b.price) + '</div>' +
          '<div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap; justify-content:flex-end;">' +
            AurumUI.statusBadge(b.status) +
            (canCancel ? '<button class="btn btn-danger btn-sm" data-cancel="' + AurumUI.escapeHtml(b.id) + '">Cancel</button>' : '') +
          '</div>' +
        '</div>' +
      '</div>';
    }).join('');

    list.querySelectorAll('[data-cancel]').forEach(btn => {
      btn.addEventListener('click', () => cancelBooking(btn.dataset.cancel));
    });
  }

  function cancelBooking(id) {
    const booking = AurumStore.getBookings().find(b => b.id === id && b.customerId === currentUser.id);
    if (!booking) return;
    if (!confirm('Cancel this appointment? This will free up the time slot.')) return;
    const bookings = AurumStore.getBookings();
    const idx = bookings.findIndex(b => b.id === id);
    if (idx === -1) return;
    bookings[idx].status = 'cancelled';
    bookings[idx].updatedAt = new Date().toISOString();
    AurumStore.saveBookings(bookings);
    AurumUI.showToast('Booking cancelled.', 'success');
    renderStats();
    renderBookings();
  }

  function bindTabs() {
    const links = document.querySelectorAll('.account-nav [data-tab]');
    links.forEach(link => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        const tab = link.dataset.tab;
        links.forEach(l => l.classList.toggle('active', l.dataset.tab === tab));
        document.getElementById('tab-bookings').style.display = tab === 'bookings' ? '' : 'none';
        document.getElementById('tab-profile').style.display = tab === 'profile' ? '' : 'none';
      });
    });
  }

  function bindProfileForm() {
    document.getElementById('profile-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = document.getElementById('profile-name').value.trim();
      const email = document.getElementById('profile-email').value.trim().toLowerCase();
      const phone = document.getElementById('profile-phone').value.trim();
      const password = document.getElementById('profile-password').value;
      const confirm = document.getElementById('profile-confirm').value;

      ['err-profile-name','err-profile-email','err-profile-phone','err-profile-password','err-profile-confirm'].forEach(id => { const el = document.getElementById(id); if (el) el.textContent = ''; });
      let ok = true;
      const setErr = (id, msg) => { document.getElementById(id).textContent = msg; ok = false; };
      if (!name || name.length < 2) setErr('err-profile-name', 'Enter your full name.');
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) setErr('err-profile-email', 'Enter a valid email.');
      if (!phone || !/^[+]?[\d\s\-()]{8,20}$/.test(phone)) setErr('err-profile-phone', 'Enter a valid phone number.');
      if (password) {
        if (password.length < 8) setErr('err-profile-password', 'At least 8 characters.');
        else if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) setErr('err-profile-password', 'Use a letter and a number.');
        if (password !== confirm) setErr('err-profile-confirm', 'Passwords do not match.');
      }
      if (!ok) return;

      const users = AurumStore.getUsers();
      const idx = users.findIndex(u => u.id === currentUser.id);
      if (idx === -1) { AurumUI.showToast('Account not found.', 'error'); return; }
      const emailTaken = users.some((u, i) => i !== idx && u.email.toLowerCase() === email);
      if (emailTaken) { setErr('err-profile-email', 'This email is already in use.'); return; }

      const btn = document.getElementById('profile-save');
      AurumUI.setButtonLoading(btn, true, 'Saving...');
      try {
        users[idx].name = name;
        users[idx].email = email;
        users[idx].phone = phone;
        if (password) users[idx].passwordHash = await AurumStore.hashPassword(password);
        users[idx].updatedAt = new Date().toISOString();
        AurumStore.saveUsers(users);
        // refresh local copy
        currentUser = { ...users[idx] };
        delete currentUser.passwordHash;
        renderProfileHeader();
        document.getElementById('profile-password').value = '';
        document.getElementById('profile-confirm').value = '';
        AurumUI.showToast('Profile updated successfully.', 'success');
      } catch (err) {
        console.error(err);
        AurumUI.showToast('Could not save changes.', 'error');
      } finally {
        AurumUI.setButtonLoading(btn, false);
      }
    });
  }

  function bindLogout() {
    document.getElementById('logout-btn').addEventListener('click', () => {
      if (window.AurumAuth && window.AurumAuth.logout) window.AurumAuth.logout();
      else { AurumStore.clearSession(); location.href = 'index.html'; }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
