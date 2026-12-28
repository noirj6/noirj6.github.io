(() => {
  'use strict';

  const API = 'https://noir-vlogj6.goatcounter.com/api/v0';
  const TZ = 'Europe/Berlin';
  let tokenInMemory = '';
  let latestData = null;
  let session = 0;
  let controller = null;
  const rafIds = new Map();

  const $ = (id) => document.getElementById(id);
  const els = {
    loginView: $('login-view'), loginForm: $('login-form'), token: $('token'), loginError: $('login-error'),
    dashboard: $('dashboard-view'), content: $('dashboard-content'), loading: $('loading-state'), alert: $('dashboard-error'),
    refresh: $('refresh-button'), signout: $('signout-button'), updated: $('last-updated'), total: $('metric-total'), seven: $('metric-seven'),
    peak: $('metric-peak'), peakCaption: $('metric-peak-caption'), chart: $('traffic-chart'), chartLabels: $('chart-labels'),
    chartEmpty: $('chart-empty'), pages: $('pages-list'), pagesEmpty: $('pages-empty')
  };
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function tzOffsetMinutes(date, timeZone) {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(date);
    const p = {};
    parts.forEach((part) => { p[part.type] = part.value; });
    const asUTC = Date.UTC(Number(p.year), Number(p.month) - 1, Number(p.day), Number(p.hour), Number(p.minute), Number(p.second));
    return Math.round((asUTC - Math.floor(date.getTime() / 1000) * 1000) / 60000);
  }

  function zonedTodayStart(daysAgo) {
    const now = new Date();
    const parts = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now);
    const p = {};
    parts.forEach((part) => { p[part.type] = part.value; });
    const utcMidnight = Date.UTC(Number(p.year), Number(p.month) - 1, Number(p.day) - daysAgo);
    const offset = tzOffsetMinutes(new Date(utcMidnight), TZ);
    return new Date(utcMidnight - offset * 60000);
  }

  function isoHour(date) { return date.toISOString().replace(/\.\d{3}Z$/, 'Z'); }

  function dateRange(days) {
    const start = zonedTodayStart(days - 1);
    const end = new Date();
    end.setUTCMinutes(0, 0, 0);
    return `start=${encodeURIComponent(isoHour(start))}&end=${encodeURIComponent(isoHour(end))}`;
  }

  function number(value) { return Number.isFinite(Number(value)) ? Number(value) : 0; }
  function formatNumber(value) { return new Intl.NumberFormat('en-US').format(number(value)); }
  function formatDay(day, withYear = false) {
    const date = new Date(`${day}T12:00:00`);
    if (Number.isNaN(date.getTime())) return '—';
    return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', ...(withYear ? { year: 'numeric' } : {}) }).format(date);
  }
  function show(element, value) { element.hidden = !value; }
  function delay(ms) { return new Promise((resolve) => setTimeout(resolve, ms)); }

  async function request(path, signal) {
    const response = await fetch(`${API}/${path}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${tokenInMemory}`, Accept: 'application/json' },
      credentials: 'omit',
      cache: 'no-store',
      signal
    });
    let body = null;
    try { body = await response.json(); } catch (_) { body = null; }
    if (!response.ok) {
      const apiError = body && (body.error || body.Error || (body.errors && Object.values(body.errors).flat().join(' ')));
      const error = new Error(apiError || `GoatCounter returned HTTP ${response.status}`);
      error.status = response.status;
      throw error;
    }
    return body || {};
  }

  function friendlyError(error) {
    if (!navigator.onLine) return 'You appear to be offline. Reconnect and try again.';
    if (error && (error.status === 401 || error.status === 403)) return 'This token was rejected. Check that it is a read-only GoatCounter API token for this site.';
    if (error && error.status === 429) return 'GoatCounter rate limit reached. Wait a moment, then refresh.';
    if (error && error.name === 'TypeError') return 'The GoatCounter API could not be reached. Check your connection.';
    return error && error.message ? error.message : 'The private signal could not be loaded.';
  }

  function dailySeries(total) {
    const stats = Array.isArray(total.stats) ? total.stats : [];
    return stats.map((item) => ({ day: item.day, value: number(item.daily) })).filter((item) => item.day).sort((a, b) => a.day.localeCompare(b.day));
  }

  function animateValue(el, target) {
    if (rafIds.has(el)) cancelAnimationFrame(rafIds.get(el));
    if (reduceMotion || !Number.isFinite(target)) { el.textContent = formatNumber(target); return; }
    const dur = 650;
    let start = null;
    const step = (ts) => {
      if (!start) start = ts;
      const t = Math.min(1, (ts - start) / dur);
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = formatNumber(Math.round(target * eased));
      if (t < 1) rafIds.set(el, requestAnimationFrame(step));
      else { el.textContent = formatNumber(target); rafIds.delete(el); }
    };
    rafIds.set(el, requestAnimationFrame(step));
  }

  function renderChart(series) {
    els.chart.replaceChildren();
    els.chartLabels.replaceChildren();
    show(els.chartEmpty, !series.length);
    if (!series.length) return;

    const width = 900; const height = 300; const pad = { top: 18, right: 10, bottom: 16, left: 10 };
    const max = Math.max(...series.map((item) => item.value), 1);
    const x = (i) => pad.left + (i / Math.max(series.length - 1, 1)) * (width - pad.left - pad.right);
    const y = (v) => height - pad.bottom - (v / max) * (height - pad.top - pad.bottom);
    const svgEl = (name, attrs) => { const node = document.createElementNS('http://www.w3.org/2000/svg', name); Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, String(value))); return node; };
    const defs = svgEl('defs', {}); const gradient = svgEl('linearGradient', { id: 'area-fill', x1: '0', x2: '0', y1: '0', y2: '1' });
    gradient.append(svgEl('stop', { offset: '0%', 'stop-color': '#d25060', 'stop-opacity': '.25' }), svgEl('stop', { offset: '100%', 'stop-color': '#d25060', 'stop-opacity': '0' })); defs.append(gradient); els.chart.append(defs);
    [0, .5, 1].forEach((ratio) => els.chart.append(svgEl('line', { class: 'chart-grid', x1: pad.left, x2: width - pad.right, y1: y(max * ratio), y2: y(max * ratio) })));
    const points = series.map((item, i) => `${x(i)},${y(item.value)}`).join(' ');
    const area = `${pad.left},${height - pad.bottom} ${points} ${width - pad.right},${height - pad.bottom}`;
    els.chart.append(svgEl('polygon', { class: 'chart-area', points: area }), svgEl('polyline', { class: 'chart-line', points }));
    const visiblePoints = series.length <= 10 ? series : series.filter((_, i) => i === 0 || i === series.length - 1 || i % Math.ceil(series.length / 7) === 0);
    visiblePoints.forEach((item) => { const index = series.indexOf(item); const point = svgEl('circle', { class: 'chart-point', cx: x(index), cy: y(item.value), r: 4 }); point.setAttribute('aria-label', `${formatDay(item.day)}: ${formatNumber(item.value)} visitors`); els.chart.append(point); });
    [series[0], series[Math.floor(series.length / 2)], series[series.length - 1]].filter(Boolean).forEach((item) => { const label = document.createElement('span'); label.textContent = formatDay(item.day); els.chartLabels.append(label); });
  }

  function renderPages(hits) {
    els.pages.replaceChildren();
    const rows = Array.isArray(hits.hits) ? hits.hits.filter((item) => !item.event && item.path).slice(0, 8) : [];
    show(els.pagesEmpty, !rows.length);
    if (!rows.length) return;
    const max = Math.max(...rows.map((item) => number(item.count)), 1);
    rows.forEach((item) => {
      const row = document.createElement('div'); row.className = 'page-row';
      const name = document.createElement('div'); name.className = 'page-name'; name.textContent = item.path;
      const bar = document.createElement('div'); bar.className = 'page-bar'; const fill = document.createElement('progress'); fill.max = max; fill.value = number(item.count); fill.setAttribute('aria-label', `${formatNumber(item.count)} visits`); bar.append(fill);
      const count = document.createElement('div'); count.className = 'page-count'; count.textContent = formatNumber(item.count);
      row.append(name, bar, count); els.pages.append(row);
    });
  }

  function render(data) {
    const series = dailySeries(data.total30);
    const peak = series.reduce((best, item) => item.value > best.value ? item : best, { value: -1, day: '' });
    animateValue(els.total, number(data.total30.total));
    animateValue(els.seven, number(data.total7.total));
    els.total.title = `${formatNumber(data.total30.total)} visitors in the last 30 days, including ${formatNumber(data.total30.total_events)} event visitors`;
    els.peak.textContent = peak.value >= 0 ? formatNumber(peak.value) : '—';
    els.peakCaption.textContent = peak.day ? `${formatDay(peak.day)} · daily visitors` : 'No daily data returned';
    els.updated.textContent = `Updated ${new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' }).format(new Date())}`;
    renderChart(series); renderPages(data.hits);
  }

  function clearDashboard() {
    rafIds.forEach((id) => cancelAnimationFrame(id));
    rafIds.clear();
    els.total.textContent = '—'; els.total.title = '';
    els.seven.textContent = '—';
    els.peak.textContent = '—'; els.peakCaption.textContent = 'Last 30 days';
    els.updated.textContent = '';
    els.chart.replaceChildren(); els.chartLabels.replaceChildren(); els.pages.replaceChildren();
    show(els.chartEmpty, false); show(els.pagesEmpty, false);
    show(els.alert, false); els.alert.textContent = '';
    show(els.loading, false); show(els.content, false);
  }

  async function loadDashboard(mySession) {
    if (!tokenInMemory) return false;
    show(els.alert, false); show(els.content, false); show(els.loading, true);
    const signal = controller.signal;
    try {
      const total30 = await request(`stats/total?${dateRange(30)}`, signal);
      if (mySession !== session) return false;
      await delay(750);
      const total7 = await request(`stats/total?${dateRange(7)}`, signal);
      if (mySession !== session) return false;
      await delay(750);
      const hits = await request(`stats/hits?${dateRange(30)}&limit=8`, signal);
      if (mySession !== session) return false;
      latestData = { total30, total7, hits };
      render(latestData);
      show(els.content, true);
      return true;
    } catch (error) {
      if (mySession !== session || (error && error.name === 'AbortError')) return false;
      show(els.alert, true);
      els.alert.textContent = friendlyError(error);
      return false;
    } finally {
      if (mySession === session) show(els.loading, false);
    }
  }

  function startLoad() {
    session += 1;
    if (controller) controller.abort();
    controller = new AbortController();
    return loadDashboard(session);
  }

  els.loginForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const value = els.token.value.trim();
    els.token.value = '';
    if (!value) return;
    tokenInMemory = value;
    show(els.loginError, false);
    show(els.loginView, false);
    show(els.dashboard, true);
    const ok = await startLoad();
    if (!ok && tokenInMemory) {
      const message = els.alert.textContent || 'This token was rejected. Check that it is a read-only GoatCounter API token for this site.';
      tokenInMemory = '';
      latestData = null;
      clearDashboard();
      show(els.dashboard, false);
      show(els.loginView, true);
      show(els.loginError, true);
      els.loginError.textContent = message;
      els.token.focus();
    }
  });

  els.refresh.addEventListener('click', () => { startLoad(); });

  els.signout.addEventListener('click', () => {
    session += 1;
    if (controller) controller.abort();
    controller = null;
    tokenInMemory = '';
    latestData = null;
    els.token.value = '';
    clearDashboard();
    show(els.dashboard, false);
    show(els.loginView, true);
    els.loginForm.reset();
    els.token.focus();
  });
})();
