/* AURUM Admin - Dashboard */
(function () {
  'use strict';

  async function init() {
    const user = await AurumAdmin.initAdmin('dashboard');
    if (!user) return;
    renderKPIs();
    renderChart();
    renderStatusBreakdown();
    renderRecent();
  }

  function getData() {
    const bookings = AurumStore.getBookings();
    const services = AurumStore.getServices();
    const today = AurumStore.todayISO();
    return { bookings, services, today };
  }

  function renderKPIs() {
    const { bookings, services, today } = getData();
    const total = bookings.length;
    const todayCount = bookings.filter(b => b.date === today).length;
    const pending = bookings.filter(b => b.status === 'pending').length;
    const completed = bookings.filter(b => b.status === 'completed').length;
    const cancelled = bookings.filter(b => b.status === 'cancelled').length;
    const revenue = bookings.filter(b => b.status === 'completed').reduce((s, b) => s + (Number(b.price) || 0), 0);

    const now = new Date();
    const monthKey = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');
    const monthly = bookings.filter(b => b.status === 'completed' && (b.date || '').startsWith(monthKey))
      .reduce((s, b) => s + (Number(b.price) || 0), 0);
    const monthName = now.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });

    const activeServices = services.filter(s => s.active).length;

    document.getElementById('kpi-total').textContent = total;
    document.getElementById('kpi-today').textContent = todayCount;
    document.getElementById('kpi-pending').textContent = pending;
    document.getElementById('kpi-completed').textContent = completed;
    document.getElementById('kpi-cancelled').textContent = cancelled;
    document.getElementById('kpi-revenue').textContent = AurumStore.formatPrice(revenue);
    document.getElementById('kpi-monthly').textContent = AurumStore.formatPrice(monthly);
    document.getElementById('kpi-monthly-meta').textContent = monthName;
    document.getElementById('kpi-services').textContent = activeServices;

    const weekAgo = new Date(); weekAgo.setDate(weekAgo.getDate() - 7);
    const weekAgoISO = toISO(weekAgo);
    const thisWeek = bookings.filter(b => b.date >= weekAgoISO).length;
    document.getElementById('kpi-total-meta').textContent = thisWeek + ' in the last 7 days';
  }

  function toISO(d) {
    const p = n => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  }

  function renderChart() {
    const { bookings } = getData();
    const months = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
      const label = d.toLocaleDateString('en-GB', { month: 'short' });
      const total = bookings
        .filter(b => b.status === 'completed' && (b.date || '').startsWith(key))
        .reduce((s, b) => s + (Number(b.price) || 0), 0);
      months.push({ key, label, total });
    }

    const max = Math.max(...months.map(m => m.total), 1);
    const chart = document.getElementById('revenue-chart');
    chart.innerHTML = months.map(m => {
      const pct = Math.max((m.total / max) * 100, m.total > 0 ? 6 : 2);
      const display = m.total > 0 ? compact(m.total) : '';
      return '<div class="chart-col">' +
        '<div class="chart-value">' + AurumUI.escapeHtml(display) + '</div>' +
        '<div class="chart-bar-track">' +
          '<div class="chart-bar" style="height:' + pct + '%" title="' + AurumUI.escapeHtml(AurumStore.formatPrice(m.total)) + '"></div>' +
        '</div>' +
        '<div class="chart-label">' + AurumUI.escapeHtml(m.label) + '</div>' +
      '</div>';
    }).join('');
  }

  function compact(n) {
    if (n >= 1000000) return (n / 1000000).toFixed(1) + 'M';
    if (n >= 1000) return (n / 1000).toFixed(n >= 10000 ? 0 : 1) + 'k';
    return String(n);
  }

  function renderStatusBreakdown() {
    const { bookings } = getData();
    const total = bookings.length;
    const counts = {
      pending: bookings.filter(b => b.status === 'pending').length,
      confirmed: bookings.filter(b => b.status === 'confirmed').length,
      'in-progress': bookings.filter(b => b.status === 'in-progress').length,
      completed: bookings.filter(b => b.status === 'completed').length,
      cancelled: bookings.filter(b => b.status === 'cancelled').length
    };
    const rows = [
      { label: 'Pending', icon: 'fa-regular fa-clock', value: counts.pending, color: '#f0b45c' },
      { label: 'Confirmed', icon: 'fa-solid fa-circle-check', value: counts.confirmed, color: '#5bb0ff' },
      { label: 'In Progress', icon: 'fa-solid fa-spinner', value: counts['in-progress'], color: '#c79bff' },
      { label: 'Completed', icon: 'fa-solid fa-check-double', value: counts.completed, color: '#3ecf8e' },
      { label: 'Cancelled', icon: 'fa-regular fa-circle-xmark', value: counts.cancelled, color: '#a0a6b1' }
    ];
    document.getElementById('status-breakdown').innerHTML = rows.map(r =>
      '<div class="stat-list-item">' +
        '<span class="stat-list-label"><i class="' + r.icon + '" style="color:' + r.color + '"></i> ' + r.label + '</span>' +
        '<span class="stat-list-value">' + r.value + '</span>' +
      '</div>'
    ).join('');

    const completionRate = total > 0 ? Math.round((counts.completed / total) * 100) : 0;
    document.getElementById('completion-bar').style.width = completionRate + '%';
    document.getElementById('completion-label').textContent = completionRate + '% completed';
    document.getElementById('completion-count').textContent = counts.completed + ' / ' + total;
  }

  function renderRecent() {
    const { bookings } = getData();
    const recent = [...bookings].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || '')).slice(0, 6);
    const tbody = document.getElementById('recent-bookings-body');
    if (recent.length === 0) {
      tbody.innerHTML = '<tr><td colspan="7"><div class="table-empty"><i class="fa-regular fa-calendar"></i><h4>No bookings yet</h4><p>New bookings will appear here.</p></div></td></tr>';
      return;
    }
    tbody.innerHTML = recent.map(b => `
      <tr>
        <td class="td-muted">#${AurumUI.escapeHtml(b.id.slice(-6).toUpperCase())}</td>
        <td class="td-primary">${AurumUI.escapeHtml(b.customerName)}</td>
        <td>${AurumUI.escapeHtml(b.serviceName)}</td>
        <td>${AurumStore.formatDate(b.date)}</td>
        <td>${AurumUI.escapeHtml(b.time)}</td>
        <td>${AurumStore.formatPrice(b.price)}</td>
        <td>${AurumUI.statusBadge(b.status)}</td>
      </tr>
    `).join('');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
