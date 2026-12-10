/* AURUM Admin - Settings */
(function () {
  'use strict';

  async function init() {
    const user = await AurumAdmin.initAdmin('settings');
    if (!user) return;
    loadSettings();
    bindEvents();
  }

  function loadSettings() {
    const s = AurumStore.getSettings();
    document.getElementById('set-name').value = s.businessName || '';
    document.getElementById('set-logo').value = s.logoText || '';
    document.getElementById('set-phone').value = s.phone || '';
    document.getElementById('set-email').value = s.email || '';
    document.getElementById('set-address').value = s.address || '';
    document.getElementById('set-description').value = s.description || '';
    document.getElementById('set-open').value = s.workingHours?.start || '08:00';
    document.getElementById('set-close').value = s.workingHours?.end || '18:00';
    document.getElementById('set-slot').value = String(s.slotDuration || 60);
    document.getElementById('set-currency').value = s.currency || 'DZD';
    document.getElementById('set-tax').value = Number(s.taxRate || 0);

    const days = Array.isArray(s.workingDays) ? s.workingDays : [1,2,3,4,5,6];
    document.querySelectorAll('#working-days input[type="checkbox"]').forEach(cb => {
      cb.checked = days.indexOf(Number(cb.value)) !== -1;
    });
  }

  function bindEvents() {
    document.getElementById('settings-form').addEventListener('submit', saveSettings);
    document.getElementById('settings-reset-btn').addEventListener('click', resetDefaults);
  }

  function saveSettings(e) {
    e.preventDefault();
    const name = document.getElementById('set-name').value.trim();
    const logo = document.getElementById('set-logo').value.trim();
    const phone = document.getElementById('set-phone').value.trim();
    const email = document.getElementById('set-email').value.trim();
    const address = document.getElementById('set-address').value.trim();
    const description = document.getElementById('set-description').value.trim();
    const open = document.getElementById('set-open').value;
    const close = document.getElementById('set-close').value;
    const slot = Number(document.getElementById('set-slot').value);
    const currency = document.getElementById('set-currency').value.trim() || 'DZD';
    const tax = Math.max(0, Number(document.getElementById('set-tax').value) || 0);
    const workingDays = Array.from(document.querySelectorAll('#working-days input[type="checkbox"]:checked')).map(cb => Number(cb.value));

    if (!name) { AurumUI.showToast('Business name is required.', 'error'); return; }
    if (!open || !close) { AurumUI.showToast('Working hours are required.', 'error'); return; }
    if (open >= close) { AurumUI.showToast('Closing time must be after opening time.', 'error'); return; }
    if (workingDays.length === 0) { AurumUI.showToast('Select at least one working day.', 'error'); return; }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { AurumUI.showToast('Enter a valid email address.', 'error'); return; }

    const settings = {
      businessName: name,
      logoText: logo || 'AURUM',
      phone,
      email,
      address,
      description,
      workingHours: { start: open, end: close },
      slotDuration: slot,
      currency,
      taxRate: tax,
      workingDays
    };

    const btn = document.getElementById('settings-save-btn');
    AurumUI.setButtonLoading(btn, true, 'Saving...');
    setTimeout(() => {
      AurumStore.saveSettings(settings);
      AurumUI.setButtonLoading(btn, false);
      AurumUI.showToast('Settings saved. Public pages will reflect these changes.', 'success');
      // refresh sidebar/topbar brand if needed
      const status = document.getElementById('settings-status');
      status.textContent = 'Saved at ' + new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    }, 300);
  }

  function resetDefaults() {
    if (!AurumAdmin.confirmAction('Reset all business settings to their default values? This will not affect services or bookings.')) return;
    // clear settings key by saving defaults directly
    const defaults = {
      businessName: 'AURUM Auto Spa',
      logoText: 'AURUM',
      tagline: 'Premium Car Care, Perfected.',
      phone: '+213 555 12 34 56',
      email: 'contact@aurumautospa.dz',
      address: '12 Boulevard Mohamed V, Algiers, Algeria',
      workingHours: { start: '08:00', end: '18:00' },
      workingDays: [1, 2, 3, 4, 5, 6],
      slotDuration: 60,
      currency: 'DZD',
      taxRate: 0,
      description: 'AURUM Auto Spa delivers premium car wash and detailing services with meticulous care, modern equipment, and a passion for perfection.'
    };
    AurumStore.saveSettings(defaults);
    loadSettings();
    AurumUI.showToast('Settings reset to defaults.', 'success');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
