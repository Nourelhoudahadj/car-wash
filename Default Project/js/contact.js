/* AURUM Auto Spa - Contact Page */
(function () {
  'use strict';

  async function init() {
    await AurumStore.seed();
    AurumUI.initPublicChrome('contact');
    renderContactInfo();
    bindForm();
  }

  function renderContactInfo() {
    const s = AurumStore.getSettings();
    const addr = document.getElementById('contact-address');
    const phone = document.getElementById('contact-phone');
    const email = document.getElementById('contact-email');
    const hours = document.getElementById('contact-hours');
    const mapAddr = document.getElementById('map-address');
    const mapLink = document.getElementById('map-link');
    const mapIframe = document.getElementById('map-iframe');

    if (addr) addr.textContent = s.address;
    if (phone) { phone.textContent = s.phone; phone.href = 'tel:' + s.phone.replace(/[^\d+]/g, ''); }
    if (email) { email.textContent = s.email; email.href = 'mailto:' + s.email; }
    if (hours) hours.textContent = 'Monday - Saturday: ' + s.workingHours.start + ' - ' + s.workingHours.end;
    if (mapAddr) mapAddr.textContent = s.address;
    const mapUrl = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(s.address || 'Algiers');
    if (mapLink) mapLink.href = mapUrl;
    if (mapIframe) mapIframe.src = 'https://www.google.com/maps?q=' + encodeURIComponent(s.address || 'Algiers') + '&output=embed';
  }

  function bindForm() {
    const form = document.getElementById('contact-form');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      clearErrors();
      const name = document.getElementById('c-name').value.trim();
      const phone = document.getElementById('c-phone').value.trim();
      const email = document.getElementById('c-email').value.trim();
      const message = document.getElementById('c-message').value.trim();
      const subject = document.getElementById('c-subject').value;

      let ok = true;
      if (!name) { setErr('err-c-name', 'Please enter your name.'); ok = false; }
      if (!phone || !/^[+]?[\d\s\-()]{8,20}$/.test(phone)) { setErr('err-c-phone', 'Please enter a valid phone number.'); ok = false; }
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { setErr('err-c-email', 'Please enter a valid email address.'); ok = false; }
      if (!message) { setErr('err-c-message', 'Please enter your message.'); ok = false; }
      else if (message.length < 10) { setErr('err-c-message', 'Please provide a bit more detail (at least 10 characters).'); ok = false; }

      if (!ok) { AurumUI.showToast('Please fix the highlighted fields.', 'error'); return; }

      const btn = document.getElementById('contact-submit');
      AurumUI.setButtonLoading(btn, true, 'Sending...');

      // Store message locally (prototype). In production this would POST to a backend.
      setTimeout(() => {
        const messages = AurumStore.load('aurum_messages', []);
        messages.push({
          id: AurumStore.uid('msg'),
          name, phone, email, subject, message,
          createdAt: new Date().toISOString(),
          read: false
        });
        AurumStore.save('aurum_messages', messages);
        form.reset();
        AurumUI.setButtonLoading(btn, false);
        AurumUI.showToast('Message sent! We\'ll get back to you soon.', 'success');
      }, 700);
    });
  }

  function setErr(id, msg) { const el = document.getElementById(id); if (el) el.textContent = msg; }
  function clearErrors() { ['err-c-name','err-c-phone','err-c-email','err-c-message'].forEach(id => setErr(id, '')); }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
