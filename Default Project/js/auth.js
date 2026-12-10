/* AURUM Auto Spa - Auth (Login/Register/Session) */
(function () {
  'use strict';

  async function init() {
    await AurumStore.seed();
    const page = document.body.dataset.page;

    // Only run auth-page logic on login/register pages.
    if (page === 'login' || page === 'register') {
      AurumUI.initPublicChrome('');

      // If already logged in, redirect away from auth pages
      const user = AurumStore.getCurrentUser();
      if (user) {
        redirectAfterAuth(user);
        return;
      }

      bindPasswordToggles();
      preserveNextLinks();

      if (page === 'login') bindLogin();
      if (page === 'register') bindRegister();
    }
  }

  function getNext() {
    const next = AurumUI.getQueryParam('next');
    if (!next) return null;
    // only allow local relative pages
    if (/^https?:/i.test(next) || next.startsWith('//')) return null;
    return next;
  }

  function redirectAfterAuth(user) {
    const next = getNext();
    if (next) { location.href = next; return; }
    location.href = user.role === 'admin' ? 'admin/index.html' : 'account.html';
  }

  function preserveNextLinks() {
    const next = getNext();
    if (!next) return;
    const enc = encodeURIComponent(next);
    const goReg = document.getElementById('go-register');
    const goLog = document.getElementById('go-login');
    if (goReg) goReg.href = 'register.html?next=' + enc;
    if (goLog) goLog.href = 'login.html?next=' + enc;
  }

  function bindPasswordToggles() {
    document.querySelectorAll('.toggle-pass').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.toggle;
        const input = document.getElementById(id);
        if (!input) return;
        const show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        btn.innerHTML = show ? '<i class="fa-regular fa-eye-slash"></i>' : '<i class="fa-regular fa-eye"></i>';
        btn.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
      });
    });
  }

  function showGlobalError(id, msg) {
    const el = document.getElementById(id);
    if (!el) return;
    el.textContent = msg;
    el.style.display = msg ? 'block' : 'none';
  }
  function setErr(id, msg) { const el = document.getElementById(id); if (el) el.textContent = msg; }

  function bindLogin() {
    const form = document.getElementById('login-form');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      showGlobalError('login-global-error', '');
      setErr('err-login-email', '');
      setErr('err-login-password', '');

      const email = document.getElementById('login-email').value.trim().toLowerCase();
      const password = document.getElementById('login-password').value;
      let ok = true;
      if (!email) { setErr('err-login-email', 'Email is required.'); ok = false; }
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { setErr('err-login-email', 'Enter a valid email address.'); ok = false; }
      if (!password) { setErr('err-login-password', 'Password is required.'); ok = false; }
      if (!ok) return;

      const btn = document.getElementById('login-submit');
      AurumUI.setButtonLoading(btn, true, 'Signing in...');
      try {
        const hash = await AurumStore.hashPassword(password);
        const user = AurumStore.getUsers().find(u => u.email.toLowerCase() === email);
        if (!user || user.passwordHash !== hash) {
          showGlobalError('login-global-error', 'Incorrect email or password. Please try again.');
          return;
        }
        AurumStore.setSession({ userId: user.id, role: user.role, createdAt: new Date().toISOString() });
        AurumUI.showToast('Welcome back, ' + user.name.split(' ')[0] + '!', 'success');
        setTimeout(() => redirectAfterAuth(user), 400);
      } catch (err) {
        console.error(err);
        showGlobalError('login-global-error', 'Something went wrong. Please try again.');
      } finally {
        AurumUI.setButtonLoading(btn, false);
      }
    });
  }

  function bindRegister() {
    const form = document.getElementById('register-form');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      showGlobalError('register-global-error', '');
      ['err-reg-name','err-reg-email','err-reg-phone','err-reg-password','err-reg-confirm'].forEach(id => setErr(id, ''));

      const name = document.getElementById('reg-name').value.trim();
      const email = document.getElementById('reg-email').value.trim().toLowerCase();
      const phone = document.getElementById('reg-phone').value.trim();
      const password = document.getElementById('reg-password').value;
      const confirm = document.getElementById('reg-confirm').value;

      let ok = true;
      if (!name || name.length < 2) { setErr('err-reg-name', 'Please enter your full name.'); ok = false; }
      if (!email) { setErr('err-reg-email', 'Email is required.'); ok = false; }
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { setErr('err-reg-email', 'Enter a valid email address.'); ok = false; }
      if (!phone || !/^[+]?[\d\s\-()]{8,20}$/.test(phone)) { setErr('err-reg-phone', 'Enter a valid phone number.'); ok = false; }
      if (!password) { setErr('err-reg-password', 'Password is required.'); ok = false; }
      else if (password.length < 8) { setErr('err-reg-password', 'Password must be at least 8 characters.'); ok = false; }
      else if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) { setErr('err-reg-password', 'Use at least one letter and one number.'); ok = false; }
      if (!confirm) { setErr('err-reg-confirm', 'Please confirm your password.'); ok = false; }
      else if (password !== confirm) { setErr('err-reg-confirm', 'Passwords do not match.'); ok = false; }

      if (!ok) return;

      const btn = document.getElementById('register-submit');
      AurumUI.setButtonLoading(btn, true, 'Creating account...');
      try {
        const users = AurumStore.getUsers();
        if (users.some(u => u.email.toLowerCase() === email)) {
          setErr('err-reg-email', 'An account with this email already exists.');
          return;
        }
        const passwordHash = await AurumStore.hashPassword(password);
        const user = {
          id: AurumStore.uid('usr'),
          name,
          email,
          phone,
          role: 'customer',
          passwordHash,
          createdAt: new Date().toISOString()
        };
        users.push(user);
        AurumStore.saveUsers(users);
        AurumStore.setSession({ userId: user.id, role: user.role, createdAt: new Date().toISOString() });
        AurumUI.showToast('Account created successfully!', 'success');
        setTimeout(() => redirectAfterAuth(user), 400);
      } catch (err) {
        console.error(err);
        showGlobalError('register-global-error', 'Something went wrong. Please try again.');
      } finally {
        AurumUI.setButtonLoading(btn, false);
      }
    });
  }

  // Expose logout for other pages
  window.AurumAuth = {
    logout: function () {
      AurumStore.clearSession();
      AurumUI.showToast('You have been signed out.', 'info');
      setTimeout(() => { location.href = location.pathname.indexOf('/admin/') !== -1 ? '../index.html' : 'index.html'; }, 300);
    }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
