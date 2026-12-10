/* AURUM Auto Spa - Data & Storage Layer */
(function () {
  'use strict';

  const KEYS = {
    SERVICES: 'aurum_services',
    BOOKINGS: 'aurum_bookings',
    USERS: 'aurum_users',
    SESSION: 'aurum_session',
    SETTINGS: 'aurum_settings',
    SEEDED: 'aurum_seeded_v1'
  };

  const DEFAULT_SETTINGS = {
    businessName: 'AURUM Auto Spa',
    logoText: 'AURUM',
    tagline: 'Premium Car Care, Perfected.',
    phone: '+213 555 12 34 56',
    email: 'contact@aurumautospa.dz',
    address: '12 Boulevard Mohamed V, Algiers, Algeria',
    workingHours: { start: '08:00', end: '18:00' },
    workingDays: [1, 2, 3, 4, 5, 6], // Mon-Sat
    slotDuration: 60, // minutes
    currency: 'DZD',
    taxRate: 0,
    description: 'AURUM Auto Spa delivers premium car wash and detailing services with meticulous care, modern equipment, and a passion for perfection.'
  };

  const DEFAULT_SERVICES = [
    {
      id: 'svc_exterior',
      name: 'Exterior Wash',
      description: 'A thorough hand wash that removes dirt and grime, leaving your paintwork spotless and gleaming. Includes wheel cleaning and tire shine.',
      price: 1500,
      duration: 30,
      image: 'https://images.unsplash.com/photo-1601362840469-51e4d8d58785?auto=format&fit=crop&w=1200&q=80',
      active: true,
      featured: true
    },
    {
      id: 'svc_interior',
      name: 'Interior Cleaning',
      description: 'Deep interior refresh including vacuuming, dashboard care, window cleaning, and odor neutralization for a fresh cabin feel.',
      price: 2000,
      duration: 45,
      image: 'https://images.unsplash.com/photo-1607860108855-64acf2078ed9?auto=format&fit=crop&w=1200&q=80',
      active: true,
      featured: true
    },
    {
      id: 'svc_full',
      name: 'Full Car Detailing',
      description: 'The complete treatment: exterior hand wash, clay bar, wax, interior deep clean, leather conditioning, and trim restoration.',
      price: 6500,
      duration: 150,
      image: 'https://images.unsplash.com/photo-1520340356584-f9917d1eea6f?auto=format&fit=crop&w=1200&q=80',
      active: true,
      featured: true
    },
    {
      id: 'svc_premium',
      name: 'Premium Wash',
      description: 'Our signature wash combining exterior foam wash, wax protection, interior wipe-down, and glass treatment for a showroom finish.',
      price: 3500,
      duration: 75,
      image: 'https://images.unsplash.com/photo-1507136566006-cfc505b114fc?auto=format&fit=crop&w=1200&q=80',
      active: true,
      featured: false
    },
    {
      id: 'svc_engine',
      name: 'Engine Cleaning',
      description: 'Safe, professional engine bay degreasing and dressing that restores a clean look and helps you spot leaks early.',
      price: 2500,
      duration: 45,
      image: 'https://images.unsplash.com/photo-1487754180451-c456f719a1fc?auto=format&fit=crop&w=1200&q=80',
      active: true,
      featured: false
    },
    {
      id: 'svc_ceramic',
      name: 'Ceramic Coating',
      description: 'Long-lasting ceramic protection that repels water, resists UV damage, and keeps your paint glossy for months.',
      price: 18000,
      duration: 240,
      image: 'https://images.unsplash.com/photo-1619405399517-d7fce0f13302?auto=format&fit=crop&w=1200&q=80',
      active: true,
      featured: false
    }
  ];

  function uid(prefix) {
    return prefix + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
  }

  function load(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      return JSON.parse(raw);
    } catch (e) {
      console.error('Storage load error', key, e);
      return fallback;
    }
  }

  function save(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  async function hashPassword(password) {
    const msg = new TextEncoder().encode(String(password));
    const buf = await crypto.subtle.digest('SHA-256', msg);
    return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
  }

  function getServices() { return load(KEYS.SERVICES, []); }
  function saveServices(list) { save(KEYS.SERVICES, list); }

  function getBookings() { return load(KEYS.BOOKINGS, []); }
  function saveBookings(list) { save(KEYS.BOOKINGS, list); }

  function getUsers() { return load(KEYS.USERS, []); }
  function saveUsers(list) { save(KEYS.USERS, list); }

  function getSettings() { return Object.assign({}, DEFAULT_SETTINGS, load(KEYS.SETTINGS, {})); }
  function saveSettings(settings) { save(KEYS.SETTINGS, Object.assign(getSettings(), settings)); }

  function getSession() { return load(KEYS.SESSION, null); }
  function setSession(session) { save(KEYS.SESSION, session); }
  function clearSession() { localStorage.removeItem(KEYS.SESSION); }

  function getCurrentUser() {
    const session = getSession();
    if (!session) return null;
    const user = getUsers().find(u => u.id === session.userId);
    if (!user) { clearSession(); return null; }
    const { passwordHash, ...safe } = user;
    return safe;
  }

  function formatPrice(amount) {
    const s = getSettings();
    const n = Number(amount) || 0;
    return n.toLocaleString('en-US') + ' ' + (s.currency || 'DZD');
  }

  function formatDate(isoDate) {
    if (!isoDate) return '';
    const d = new Date(isoDate + 'T00:00:00');
    return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  function formatDateTime(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  }

  function todayISO() {
    const d = new Date();
    const pad = n => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  function isWorkingDay(dateStr) {
    const d = new Date(dateStr + 'T00:00:00');
    const day = d.getDay();
    return getSettings().workingDays.indexOf(day) !== -1;
  }

  function generateSlots(dateStr) {
    const settings = getSettings();
    const slots = [];
    const [sh, sm] = settings.workingHours.start.split(':').map(Number);
    const [eh, em] = settings.workingHours.end.split(':').map(Number);
    let current = sh * 60 + sm;
    const end = eh * 60 + em;
    const step = Number(settings.slotDuration) || 60;
    while (current + step <= end) {
      const h = Math.floor(current / 60);
      const m = current % 60;
      slots.push(String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0'));
      current += step;
    }
    return slots;
  }

  function getBookedSlots(dateStr, excludeBookingId) {
    return getBookings()
      .filter(b => b.date === dateStr && b.status !== 'cancelled' && b.id !== excludeBookingId)
      .map(b => b.time);
  }

  async function seed() {
    if (localStorage.getItem(KEYS.SEEDED)) return;
    saveServices(DEFAULT_SERVICES);
    saveSettings(DEFAULT_SETTINGS);

    const adminHash = await hashPassword('Admin@123');
    const customerHash = await hashPassword('Customer@123');
    const users = [
      {
        id: 'usr_admin',
        name: 'AURUM Admin',
        email: 'admin@aurumautospa.dz',
        phone: '+213 555 00 00 00',
        role: 'admin',
        passwordHash: adminHash,
        createdAt: new Date().toISOString()
      },
      {
        id: 'usr_demo',
        name: 'Karim Benali',
        email: 'karim@example.com',
        phone: '+213 555 11 22 33',
        role: 'customer',
        passwordHash: customerHash,
        createdAt: new Date().toISOString()
      }
    ];
    saveUsers(users);

    const today = todayISO();
    const tomorrow = (() => { const d = new Date(); d.setDate(d.getDate() + 1); const p=n=>String(n).padStart(2,'0'); return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate()); })();
    const yesterday = (() => { const d = new Date(); d.setDate(d.getDate() - 1); const p=n=>String(n).padStart(2,'0'); return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate()); })();
    const bookings = [
      { id: uid('bk'), customerId: 'usr_demo', customerName: 'Karim Benali', phone: '+213 555 11 22 33', serviceId: 'svc_premium', serviceName: 'Premium Wash', vehicleType: 'Sedan', date: today, time: '10:00', notes: 'Please focus on wheels.', price: 3500, status: 'confirmed', createdAt: new Date().toISOString() },
      { id: uid('bk'), customerId: 'usr_demo', customerName: 'Karim Benali', phone: '+213 555 11 22 33', serviceId: 'svc_exterior', serviceName: 'Exterior Wash', vehicleType: 'SUV', date: tomorrow, time: '09:00', notes: '', price: 1500, status: 'pending', createdAt: new Date().toISOString() },
      { id: uid('bk'), customerId: null, customerName: 'Sara Mansouri', phone: '+213 555 77 88 99', serviceId: 'svc_full', serviceName: 'Full Car Detailing', vehicleType: 'SUV', date: yesterday, time: '11:00', notes: 'Black SUV, needs extra care.', price: 6500, status: 'completed', createdAt: new Date().toISOString() },
      { id: uid('bk'), customerId: null, customerName: 'Yacine Haddad', phone: '+213 555 44 55 66', serviceId: 'svc_interior', serviceName: 'Interior Cleaning', vehicleType: 'Hatchback', date: today, time: '14:00', notes: '', price: 2000, status: 'pending', createdAt: new Date().toISOString() }
    ];
    saveBookings(bookings);
    localStorage.setItem(KEYS.SEEDED, '1');
  }

  // Public API
  window.AurumStore = {
    KEYS,
    uid,
    load, save,
    hashPassword,
    getServices, saveServices,
    getBookings, saveBookings,
    getUsers, saveUsers,
    getSettings, saveSettings,
    getSession, setSession, clearSession, getCurrentUser,
    formatPrice, formatDate, formatDateTime, todayISO,
    isWorkingDay, generateSlots, getBookedSlots,
    seed
  };
})();
