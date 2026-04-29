// ── Config ──────────────────────────────────────────────────
const API_BASE = 'http://localhost:5000/api';

// ── Token helpers ────────────────────────────────────────────
const getToken = () => localStorage.getItem('token');
const getUser  = () => JSON.parse(localStorage.getItem('user') || 'null');

const saveAuth = (token, user) => {
  localStorage.setItem('token', token);
  localStorage.setItem('user', JSON.stringify(user));
};

const clearAuth = () => {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
};

// ── Core fetch wrapper ───────────────────────────────────────
const apiFetch = async (endpoint, options = {}) => {
  const token = getToken();
  const headers = { 'Content-Type': 'application/json', ...options.headers };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${endpoint}`, { ...options, headers });
  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.message || 'Something went wrong');
  }

  return data;
};

// ── Auth helpers ─────────────────────────────────────────────
const requireAuth = (role) => {
  const user = getUser();
  if (!user || !getToken()) {
    window.location.href = '/login.html';
    return false;
  }
  if (role && user.role !== role) {
    alert('Access denied: wrong role');
    window.location.href = '/login.html';
    return false;
  }
  return user;
};

const logout = () => {
  clearAuth();
  window.location.href = '/login.html';
};

// ── Dark mode ────────────────────────────────────────────────
const initTheme = () => {
  const saved = localStorage.getItem('theme') || 'light';
  document.documentElement.setAttribute('data-theme', saved);
};

const toggleTheme = () => {
  const current = document.documentElement.getAttribute('data-theme');
  const next = current === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem('theme', next);
  const btn = document.querySelector('.theme-toggle');
  if (btn) btn.textContent = next === 'dark' ? '☀️ Light' : '🌙 Dark';
};

// ── UI Helpers ───────────────────────────────────────────────
const showAlert = (container, message, type = 'error') => {
  const existing = container.querySelector('.alert');
  if (existing) existing.remove();

  const el = document.createElement('div');
  el.className = `alert alert-${type}`;
  el.innerHTML = `<span>${type === 'error' ? '⚠️' : '✅'}</span> ${message}`;
  container.prepend(el);
  setTimeout(() => el.remove(), 5000);
};

const statusBadge = (status) =>
  `<span class="badge badge-${status}">${status.charAt(0).toUpperCase() + status.slice(1)}</span>`;

const formatDate = (dateStr) =>
  new Date(dateStr).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

// ── Sidebar hamburger ────────────────────────────────────────
const initSidebar = () => {
  const ham = document.querySelector('.hamburger');
  const sidebar = document.querySelector('.sidebar');
  if (ham && sidebar) {
    ham.addEventListener('click', () => sidebar.classList.toggle('open'));
    document.addEventListener('click', (e) => {
      if (!sidebar.contains(e.target) && !ham.contains(e.target)) {
        sidebar.classList.remove('open');
      }
    });
  }
};

// ── Run on every page load ───────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  initSidebar();

  const themeBtn = document.querySelector('.theme-toggle');
  if (themeBtn) {
    const current = document.documentElement.getAttribute('data-theme');
    themeBtn.textContent = current === 'dark' ? '☀️ Light' : '🌙 Dark';
    themeBtn.addEventListener('click', toggleTheme);
  }

  const logoutBtn = document.querySelector('#logoutBtn');
  if (logoutBtn) logoutBtn.addEventListener('click', logout);

  // Populate user name in sidebar
  const userNameEl = document.querySelector('#sidebarUserName');
  if (userNameEl) {
    const user = getUser();
    if (user) userNameEl.textContent = user.name;
  }
});
