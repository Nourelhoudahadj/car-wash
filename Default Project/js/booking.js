/* AURUM Auto Spa - Booking Logic */
(function () {
  'use strict';

  let selectedService = null;
  let selectedSlot = '';

  async function init() {
    await AurumStore.seed();
    AurumUI.initPublicChrome('booking');

    populateServices();
    setMinDate();
    prefillUser();
    bindEvents();

    // Preselect service from query
    const serviceId = AurumUI.getQueryParam('service');
    if (serviceId) {
      const sel = document.getElementById('service-select');
      if (sel && sel.querySelector('option[value="' + CSS.escape(serviceId) + '"]')) {
        sel.value = serviceId;
        handleServiceChange();
      }
    }

    updateSummary();
  }

  function populateServices() {
    const sel = document.getElementById('service-select');
    const services = AurumStore.getServices().filter(s => s.active);
    sel.innerHTML = '<option value="">Select a service</option>' +
      services.map(s => '<option value="' + AurumUI.escapeHtml(s.id) + '">' + AurumUI.escapeHtml(s.name) + ' — ' + AurumStore.formatPrice(s.price) + '</option>').join('');
  }

  function setMinDate() {
    const dateInput = document.getElementById('booking-date');
    const today = AurumStore.todayISO();
    dateInput.min = today;
    // default to today if working day, else next working day
    dateInput.value = nextWorkingDay(today);
    refreshSlots();
  }

  function nextWorkingDay(fromDate) {
    const d = new Date(fromDate + 'T00:00:00');
    for (let i = 0; i < 14; i++) {
      const iso = toISO(d);
      if (AurumStore.isWorkingDay(iso)) return iso;
      d.setDate(d.getDate() + 1);
    }
    return fromDate;
  }

  function toISO(d) {
    const p = n => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  }

  function prefillUser() {
    const user = AurumStore.getCurrentUser();
    if (!user) return;
    const name = document.getElementById('customer-name');
    const phone = document.getElementById('customer-phone');
    if (name && !name.value) name.value = user.name || '';
    if (phone && !phone.value) phone.value = user.phone || '';
  }

  function bindEvents() {
    document.getElementById('service-select').addEventListener('change', handleServiceChange);
    document.getElementById('vehicle-type').addEventListener('change', updateSummary);
    document.getElementById('booking-date').addEventListener('change', handleDateChange);
    document.getElementById('booking-form').addEventListener('submit', handleSubmit);

    // close modal on backdrop
    const modal = document.getElementById('booking-success-modal');
    modal.addEventListener('click', (e) => { if (e.target === modal) closeSuccessModal(); });
  }

  function handleServiceChange() {
    const id = document.getElementById('service-select').value;
    selectedService = AurumStore.getServices().find(s => s.id === id) || null;
    updateSummary();
  }

  function handleDateChange() {
    selectedSlot = '';
    document.getElementById('booking-time').value = '';
    document.getElementById('booking-time-display').value = '';
    refreshSlots();
    updateSummary();
  }

  function refreshSlots() {
    const dateStr = document.getElementById('booking-date').value;
    const grid = document.getElementById('slots-grid');
    const hint = document.getElementById('date-hint');
    if (!dateStr) {
      grid.innerHTML = '<div class="slots-empty">Select a date to see available time slots.</div>';
      return;
    }
    if (!AurumStore.isWorkingDay(dateStr)) {
      grid.innerHTML = '<div class="slots-empty"><i class="fa-regular fa-calendar-xmark" style="margin-right:8px;"></i>We are closed on this day. Please choose another date.</div>';
      hint.textContent = 'Closed on the selected day.';
      hint.style.color = '#f0b45c';
      return;
    }

    const settings = AurumStore.getSettings();
    hint.textContent = 'Working hours: ' + settings.workingHours.start + ' - ' + settings.workingHours.end;
    hint.style.color = '';

    const slots = AurumStore.generateSlots(dateStr);
    const booked = new Set(AurumStore.getBookedSlots(dateStr));
    const today = AurumStore.todayISO();
    const now = new Date();
    const nowMinutes = now.getHours() * 60 + now.getMinutes();

    if (slots.length === 0) {
      grid.innerHTML = '<div class="slots-empty">No slots configured for this day.</div>';
      return;
    }

    grid.innerHTML = slots.map(time => {
      const [h, m] = time.split(':').map(Number);
      const slotMinutes = h * 60 + m;
      const isPast = dateStr === today && slotMinutes <= nowMinutes;
      const isBooked = booked.has(time);
      const disabled = isPast || isBooked;
      const label = isBooked ? 'Booked' : (isPast ? 'Past' : '');
      const classes = 'slot-btn' + (selectedSlot === time ? ' selected' : '');
      return '<button type="button" class="' + classes + '" data-time="' + time + '" ' + (disabled ? 'disabled' : '') + ' title="' + AurumUI.escapeHtml(label) + '">' + time + '</button>';
    }).join('');

    grid.querySelectorAll('.slot-btn:not(:disabled)').forEach(btn => {
      btn.addEventListener('click', () => {
        selectedSlot = btn.dataset.time;
        document.getElementById('booking-time').value = selectedSlot;
        document.getElementById('booking-time-display').value = formatTimeDisplay(selectedSlot);
        grid.querySelectorAll('.slot-btn').forEach(b => b.classList.toggle('selected', b.dataset.time === selectedSlot));
        clearError('err-time');
        updateSummary();
      });
    });

    // if previously selected slot is no longer available
    if (selectedSlot && (booked.has(selectedSlot) || !slots.includes(selectedSlot))) {
      selectedSlot = '';
      document.getElementById('booking-time').value = '';
      document.getElementById('booking-time-display').value = '';
    }
  }

  function formatTimeDisplay(time) {
    if (!time) return '';
    const [h, m] = time.split(':').map(Number);
    const ampm = h >= 12 ? 'PM' : 'AM';
    const h12 = ((h + 11) % 12) + 1;
    return h12 + ':' + String(m).padStart(2, '0') + ' ' + ampm;
  }

  function formatDuration(mins) {
    mins = Number(mins) || 0;
    if (mins < 60) return mins + ' min';
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return m ? (h + 'h ' + m + 'm') : (h + 'h');
  }

  function updateSummary() {
    const nameEl = document.getElementById('summary-service-name');
    const metaEl = document.getElementById('summary-service-meta');
    const imgEl = document.getElementById('summary-img');
    const vehicleEl = document.getElementById('summary-vehicle');
    const dateEl = document.getElementById('summary-date');
    const timeEl = document.getElementById('summary-time');
    const durationEl = document.getElementById('summary-duration');
    const priceEl = document.getElementById('summary-price');

    if (selectedService) {
      nameEl.textContent = selectedService.name;
      metaEl.textContent = formatDuration(selectedService.duration) + ' • Premium service';
      imgEl.src = selectedService.image;
      imgEl.alt = selectedService.name;
      durationEl.textContent = formatDuration(selectedService.duration);
      priceEl.textContent = AurumStore.formatPrice(selectedService.price);
    } else {
      nameEl.textContent = 'Select a service';
      metaEl.textContent = 'Choose a service to see details';
      imgEl.src = 'https://images.unsplash.com/photo-1601362840469-51e4d8d58785?auto=format&fit=crop&w=400&q=70';
      durationEl.textContent = '—';
      priceEl.textContent = AurumStore.formatPrice(0);
    }

    const vehicle = document.getElementById('vehicle-type').value;
    vehicleEl.textContent = vehicle || '—';

    const dateVal = document.getElementById('booking-date').value;
    dateEl.textContent = dateVal ? AurumStore.formatDate(dateVal) : '—';

    timeEl.textContent = selectedSlot ? formatTimeDisplay(selectedSlot) : '—';
  }

  function clearError(id) { const el = document.getElementById(id); if (el) el.textContent = ''; }
  function setError(id, msg) { const el = document.getElementById(id); if (el) el.textContent = msg; }
  function clearAllErrors() { ['err-service','err-vehicle','err-date','err-time','err-name','err-phone'].forEach(clearError); }

  function validate() {
    clearAllErrors();
    let ok = true;
    const serviceId = document.getElementById('service-select').value;
    const vehicle = document.getElementById('vehicle-type').value;
    const date = document.getElementById('booking-date').value;
    const time = document.getElementById('booking-time').value;
    const name = document.getElementById('customer-name').value.trim();
    const phone = document.getElementById('customer-phone').value.trim();

    if (!serviceId) { setError('err-service', 'Please select a service.'); ok = false; }
    if (!vehicle) { setError('err-vehicle', 'Please select your vehicle type.'); ok = false; }
    if (!date) { setError('err-date', 'Please choose a date.'); ok = false; }
    else if (date < AurumStore.todayISO()) { setError('err-date', 'Please choose a future date.'); ok = false; }
    else if (!AurumStore.isWorkingDay(date)) { setError('err-date', 'We are closed on the selected day.'); ok = false; }
    if (!time) { setError('err-time', 'Please select an available time slot.'); ok = false; }
    if (!name) { setError('err-name', 'Please enter your full name.'); ok = false; }
    else if (name.length < 2) { setError('err-name', 'Please enter a valid name.'); ok = false; }
    if (!phone) { setError('err-phone', 'Please enter your phone number.'); ok = false; }
    else if (!/^[+]?[\d\s\-()]{8,20}$/.test(phone)) { setError('err-phone', 'Please enter a valid phone number.'); ok = false; }

    // double-booking check
    if (ok && date && time) {
      const booked = AurumStore.getBookedSlots(date);
      if (booked.indexOf(time) !== -1) {
        setError('err-time', 'This time slot was just booked. Please choose another one.');
        refreshSlots();
        ok = false;
      }
    }
    return ok;
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!validate()) {
      AurumUI.showToast('Please fix the highlighted fields.', 'error');
      return;
    }

    const btn = document.getElementById('booking-submit');
    AurumUI.setButtonLoading(btn, true, 'Confirming...');

    // Simulate small processing delay for UX
    setTimeout(() => {
      try {
        const serviceId = document.getElementById('service-select').value;
        const service = AurumStore.getServices().find(s => s.id === serviceId);
        if (!service) throw new Error('Service not found');

        // Re-check availability at submit time
        const date = document.getElementById('booking-date').value;
        const time = document.getElementById('booking-time').value;
        const booked = AurumStore.getBookedSlots(date);
        if (booked.indexOf(time) !== -1) {
          setError('err-time', 'This time slot was just booked. Please choose another one.');
          refreshSlots();
          AurumUI.showToast('That slot is no longer available.', 'error');
          return;
        }

        const user = AurumStore.getCurrentUser();
        const booking = {
          id: AurumStore.uid('bk'),
          customerId: user ? user.id : null,
          customerName: document.getElementById('customer-name').value.trim(),
          phone: document.getElementById('customer-phone').value.trim(),
          serviceId: service.id,
          serviceName: service.name,
          vehicleType: document.getElementById('vehicle-type').value,
          date: date,
          time: time,
          notes: document.getElementById('booking-notes').value.trim(),
          price: Number(service.price),
          status: 'pending',
          createdAt: new Date().toISOString()
        };

        const bookings = AurumStore.getBookings();
        bookings.push(booking);
        AurumStore.saveBookings(bookings);

        showSuccess(booking);
        resetForm();
        refreshSlots();
      } catch (err) {
        console.error(err);
        AurumUI.showToast('Something went wrong. Please try again.', 'error');
      } finally {
        AurumUI.setButtonLoading(btn, false);
      }
    }, 600);
  }

  function resetForm() {
    document.getElementById('vehicle-type').value = '';
    document.getElementById('booking-notes').value = '';
    // keep name/phone/service/date for convenience? reset time
    selectedSlot = '';
    document.getElementById('booking-time').value = '';
    document.getElementById('booking-time-display').value = '';
    clearAllErrors();
    updateSummary();
  }

  function showSuccess(booking) {
    document.getElementById('success-ref').textContent = booking.id.slice(-8).toUpperCase();
    document.getElementById('success-service').textContent = booking.serviceName;
    document.getElementById('success-datetime').textContent = AurumStore.formatDate(booking.date) + ' at ' + formatTimeDisplay(booking.time);
    document.getElementById('success-total').textContent = AurumStore.formatPrice(booking.price);

    const accountLink = document.getElementById('success-account-link');
    const user = AurumStore.getCurrentUser();
    accountLink.href = user ? (user.role === 'admin' ? 'admin/bookings.html' : 'account.html') : 'register.html';
    accountLink.textContent = user ? (user.role === 'admin' ? 'View in Dashboard' : 'View My Bookings') : 'Create an Account';

    const modal = document.getElementById('booking-success-modal');
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
  }

  function closeSuccessModal() {
    const modal = document.getElementById('booking-success-modal');
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
  }

  window.closeBookingSuccess = closeSuccessModal;

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
