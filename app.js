'use strict';

const CONFIG = Object.freeze({
  primaryColor: '#207F3E',
  username: 'admin',
  passwordHash: '68c365369c44ba7545bdaed3ea97cb7b0a65ae969ae436838f6d1f1c666f9a08', // BinhMy@2026
  codeHash: '53f8887247c510d90c77999291cd5dd9da4a173da46fb6cb9a10b0e052c34dc0', // vungoimora
  jwtSecretSeed: 'binhmy-secure-portal-v4-static-seed',
  sessionMinutes: 30,
  idleMinutes: 10,
  maxFail: 5,
  lockMinutes: 10,
  links: {
    n8n: 'https://8web.io.vn/projects/ghIwAUg6MzhLEya3/workflows',
    openclaw: 'https://binhmycare.tino.page/chat?session=main'
  }
});

const STORE = Object.freeze({
  token: 'bm_secure_jwt',
  audit: 'bm_audit_log',
  fail: 'bm_fail_count',
  lockUntil: 'bm_lock_until',
  lastActivity: 'bm_last_activity',
  version: 'bm_portal_version'
});

const $ = (id) => document.getElementById(id);
const loginView = $('loginView');
const dashboardView = $('dashboardView');
let ticker = null;

function nowISO() { return new Date().toLocaleString('vi-VN'); }
function secondsLeft(ts) { return Math.max(0, Math.floor((ts - Date.now()) / 1000)); }
function deviceInfo() { return `${navigator.platform || 'unknown'} · ${navigator.userAgent.slice(0, 76)}`; }
function base64url(input) {
  const text = typeof input === 'string' ? input : JSON.stringify(input);
  return btoa(unescape(encodeURIComponent(text))).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}
function decode64url(input) {
  const fixed = input.replace(/-/g, '+').replace(/_/g, '/');
  return decodeURIComponent(escape(atob(fixed.padEnd(fixed.length + (4 - fixed.length % 4) % 4, '='))));
}
async function sha256(text) {
  const bytes = new TextEncoder().encode(text);
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(hash)].map(b => b.toString(16).padStart(2, '0')).join('');
}
async function sign(data) {
  return sha256(`${data}.${CONFIG.jwtSecretSeed}`);
}
async function createJWT(username) {
  const header = { alg: 'SHA256', typ: 'JWT' };
  const payload = {
    sub: username,
    role: 'admin',
    iat: Date.now(),
    exp: Date.now() + CONFIG.sessionMinutes * 60 * 1000,
    jti: crypto.randomUUID ? crypto.randomUUID() : String(Date.now())
  };
  const h = base64url(header);
  const p = base64url(payload);
  const s = await sign(`${h}.${p}`);
  return `${h}.${p}.${s}`;
}
async function verifyJWT(token) {
  try {
    const [h, p, s] = token.split('.');
    if (!h || !p || !s) return null;
    const expected = await sign(`${h}.${p}`);
    if (expected !== s) return null;
    const payload = JSON.parse(decode64url(p));
    if (!payload.exp || Date.now() > payload.exp) return null;
    return payload;
  } catch { return null; }
}
function addAudit(event, username = '-') {
  const logs = JSON.parse(localStorage.getItem(STORE.audit) || '[]');
  logs.unshift({ time: nowISO(), event, username, device: deviceInfo() });
  localStorage.setItem(STORE.audit, JSON.stringify(logs.slice(0, 80)));
  renderAudit();
}
function renderAudit() {
  const tbody = $('auditTable');
  if (!tbody) return;
  const logs = JSON.parse(localStorage.getItem(STORE.audit) || '[]').slice(0, 15);
  tbody.innerHTML = logs.length ? logs.map(l => `
    <tr><td>${l.time}</td><td>${l.event}</td><td>${l.username}</td><td>${l.device}</td></tr>
  `).join('') : '<tr><td colspan="4">Chưa có nhật ký.</td></tr>';
}
function setMessage(text, type = 'error') {
  const msg = $('loginMessage');
  msg.textContent = text;
  msg.className = `message ${type}`;
}
function resetActivity() {
  localStorage.setItem(STORE.lastActivity, String(Date.now()));
}
async function showDashboard(payload) {
  loginView.classList.add('hidden');
  dashboardView.classList.remove('hidden');
  $('userLabel').textContent = payload.sub;
  resetActivity();
  renderAudit();
  startTicker();
}
function showLogin() {
  dashboardView.classList.add('hidden');
  loginView.classList.remove('hidden');
  if (ticker) clearInterval(ticker);
}
function logout(reason = 'Đăng xuất thủ công') {
  const token = localStorage.getItem(STORE.token);
  localStorage.removeItem(STORE.token);
  localStorage.removeItem(STORE.lastActivity);
  addAudit(reason, token ? 'admin' : '-');
  showLogin();
}
async function startTicker() {
  if (ticker) clearInterval(ticker);
  const update = async () => {
    const payload = await verifyJWT(localStorage.getItem(STORE.token) || '');
    if (!payload) return logout('Session hết hạn');
    const last = Number(localStorage.getItem(STORE.lastActivity) || Date.now());
    const idle = Date.now() - last;
    $('idleLabel').textContent = `${Math.floor(idle / 60000)} phút`;
    $('expiryLabel').textContent = `${Math.ceil(secondsLeft(payload.exp) / 60)} phút`;
    $('sessionStatus').textContent = `Còn ${Math.ceil(secondsLeft(payload.exp) / 60)} phút`;
    if (idle > CONFIG.idleMinutes * 60 * 1000) logout('Tự đăng xuất do không hoạt động');
  };
  await update();
  ticker = setInterval(update, 1000);
}
async function handleLogin(e) {
  e.preventDefault();
  const lockUntil = Number(localStorage.getItem(STORE.lockUntil) || 0);
  if (Date.now() < lockUntil) {
    setMessage(`Tài khoản đang bị khóa tạm thời. Thử lại sau ${Math.ceil((lockUntil - Date.now()) / 60000)} phút.`);
    return;
  }
  const username = $('username').value.trim();
  const password = $('password').value;
  const code = $('securityCode').value;
  const ok = username === CONFIG.username &&
    await sha256(password) === CONFIG.passwordHash &&
    await sha256(code) === CONFIG.codeHash;

  if (!ok) {
    const fail = Number(localStorage.getItem(STORE.fail) || 0) + 1;
    localStorage.setItem(STORE.fail, String(fail));
    addAudit(`Đăng nhập thất bại (${fail}/${CONFIG.maxFail})`, username || '-');
    if (fail >= CONFIG.maxFail) {
      localStorage.setItem(STORE.lockUntil, String(Date.now() + CONFIG.lockMinutes * 60 * 1000));
      localStorage.setItem(STORE.fail, '0');
      setMessage(`Sai quá ${CONFIG.maxFail} lần. Hệ thống khóa ${CONFIG.lockMinutes} phút.`);
    } else setMessage('Sai tên đăng nhập, mật khẩu hoặc mã bảo mật.');
    return;
  }

  localStorage.setItem(STORE.fail, '0');
  localStorage.removeItem(STORE.lockUntil);
  const token = await createJWT(username);
  localStorage.setItem(STORE.token, token);
  addAudit('Đăng nhập thành công', username);
  setMessage('Đăng nhập thành công. Đang mở dashboard...', 'ok');
  await showDashboard(await verifyJWT(token));
}
function openSystem(key) {
  const url = CONFIG.links[key];
  addAudit(`Mở hệ thống ${key}`, 'admin');
  window.open(url, '_blank', 'noopener,noreferrer');
}
function exportAudit() {
  const logs = JSON.parse(localStorage.getItem(STORE.audit) || '[]');
  const blob = new Blob([JSON.stringify(logs, null, 2)], { type: 'application/json;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `binhmy-audit-log-${new Date().toISOString().slice(0,10)}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
}
function bindEvents() {
  $('loginForm').addEventListener('submit', handleLogin);
  $('logoutBtn').addEventListener('click', () => logout('Đăng xuất thủ công'));
  $('exportLogBtn').addEventListener('click', exportAudit);
  $('clearLogBtn').addEventListener('click', () => { localStorage.removeItem(STORE.audit); renderAudit(); });
  document.querySelectorAll('[data-open]').forEach(btn => btn.addEventListener('click', () => openSystem(btn.dataset.open)));
  ['click', 'keydown', 'mousemove', 'scroll', 'touchstart'].forEach(evt => window.addEventListener(evt, resetActivity, { passive: true }));
}
async function boot() {
  // Migration v4.1: bản v4 cũ có hash sai nên có thể làm khóa ngay lần đầu.
  // Khi mở bản v4.1 lần đầu, tự xóa trạng thái khóa/thất bại cũ trên trình duyệt này.
  if (localStorage.getItem(STORE.version) !== '4.1') {
    localStorage.removeItem(STORE.fail);
    localStorage.removeItem(STORE.lockUntil);
    localStorage.setItem(STORE.version, '4.1');
  }
  bindEvents();
  const payload = await verifyJWT(localStorage.getItem(STORE.token) || '');
  if (payload) showDashboard(payload); else showLogin();
}
boot();
