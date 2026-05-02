const API = '';

function getToken() {
  return localStorage.getItem('cb_token');
}

function getUser() {
  try {
    return JSON.parse(localStorage.getItem('cb_user') || 'null');
  } catch { return null; }
}

function setAuth(token, user) {
  localStorage.setItem('cb_token', token);
  localStorage.setItem('cb_user', JSON.stringify(user));
}

function logout() {
  localStorage.removeItem('cb_token');
  localStorage.removeItem('cb_user');
  window.location.href = '/';
}

function isLoggedIn() {
  return !!getToken();
}

function updateNavBalance(balance) {
  const el = document.getElementById('balance-amount');
  if (el) el.textContent = Number(balance).toLocaleString('ru-RU');
  const cached = getUser();
  if (cached) { cached.balance = balance; localStorage.setItem('cb_user', JSON.stringify(cached)); }
}

function updateNavUser() {
  const user = getUser();
  const token = getToken();
  if (token && user) {
    document.getElementById('user-balance') && (document.getElementById('user-balance').style.display = 'flex');
    document.getElementById('balance-amount') && (document.getElementById('balance-amount').textContent = Number(user.balance).toLocaleString('ru-RU'));
    document.getElementById('username-display') && (document.getElementById('username-display').textContent = user.username, document.getElementById('username-display').style.display = 'inline');
    document.getElementById('btn-login') && (document.getElementById('btn-login').style.display = 'none');
    document.getElementById('btn-register') && (document.getElementById('btn-register').style.display = 'none');
    document.getElementById('btn-logout') && (document.getElementById('btn-logout').style.display = 'inline-flex');
    document.getElementById('nav-profile') && (document.getElementById('nav-profile').style.display = 'inline');
    document.getElementById('nav-deposit') && (document.getElementById('nav-deposit').style.display = 'inline');
  }
}

async function apiGet(url) {
  const res = await fetch(url, { headers: { 'x-auth-token': getToken() || '' } });
  return res.json();
}

async function apiPost(url, body) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-auth-token': getToken() || '' },
    body: JSON.stringify(body)
  });
  return res.json();
}

// Refresh user data from server
async function refreshUser() {
  if (!isLoggedIn()) return;
  const result = await apiGet('/api/auth/me');
  if (result.success) {
    const old = getUser();
    const updated = { ...(old || {}), ...result.data };
    localStorage.setItem('cb_user', JSON.stringify(updated));
    updateNavUser();
  }
}

// LOGIN FORM
const loginForm = document.getElementById('login-form');
if (loginForm) {
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const errorEl = document.getElementById('auth-error');
    errorEl.style.display = 'none';

    if (!email || !password) {
      errorEl.textContent = 'Заполните все поля';
      errorEl.style.display = 'block';
      return;
    }

    const btn = loginForm.querySelector('button[type=submit]');
    btn.disabled = true; btn.textContent = 'Вход...';

    const result = await apiPost('/api/auth/login', { email, password });
    if (result.success) {
      setAuth(result.data.token, result.data.user);
      window.location.href = '/';
    } else {
      errorEl.textContent = result.message || 'Ошибка входа';
      errorEl.style.display = 'block';
      btn.disabled = false; btn.textContent = 'Войти';
    }
  });
}

// REGISTER FORM
const registerForm = document.getElementById('register-form');
if (registerForm) {
  registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = document.getElementById('username').value.trim();
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const confirm = document.getElementById('confirm-password').value;
    const errorEl = document.getElementById('auth-error');
    errorEl.style.display = 'none';

    if (!username || !email || !password || !confirm) {
      errorEl.textContent = 'Заполните все поля';
      errorEl.style.display = 'block';
      return;
    }
    if (password !== confirm) {
      errorEl.textContent = 'Пароли не совпадают';
      errorEl.style.display = 'block';
      return;
    }
    if (password.length < 6) {
      errorEl.textContent = 'Пароль должен быть не менее 6 символов';
      errorEl.style.display = 'block';
      return;
    }

    const btn = registerForm.querySelector('button[type=submit]');
    btn.disabled = true; btn.textContent = 'Регистрация...';

    const result = await apiPost('/api/auth/register', { username, email, password });
    if (result.success) {
      setAuth(result.data.token, result.data.user);
      window.location.href = '/';
    } else {
      errorEl.textContent = result.message || 'Ошибка регистрации';
      errorEl.style.display = 'block';
      btn.disabled = false; btn.textContent = 'Зарегистрироваться';
    }
  });
}

// Always update nav on page load
document.addEventListener('DOMContentLoaded', updateNavUser);
