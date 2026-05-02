let currentTab = 'inventory';

function switchTab(tab) {
  currentTab = tab;
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.classList.toggle('active', btn.textContent.toLowerCase().includes(tab === 'inventory' ? 'инвент' : 'истор'));
  });
  document.getElementById('tab-inventory').classList.toggle('active', tab === 'inventory');
  document.getElementById('tab-transactions').classList.toggle('active', tab === 'transactions');

  if (tab === 'transactions') loadTransactions();
  else loadInventory();
}

async function loadProfile() {
  if (!isLoggedIn()) { window.location.href = '/login.html'; return; }

  const result = await apiGet('/api/user/profile');
  if (!result.success) { window.location.href = '/login.html'; return; }

  const user = result.data;
  document.getElementById('profile-username').textContent = user.username;
  document.getElementById('profile-email').textContent = user.email;
  document.getElementById('profile-created').textContent = 'Зарегистрирован: ' + new Date(user.created_at).toLocaleDateString('ru-RU');
  document.getElementById('stat-balance').textContent = Number(user.balance).toLocaleString('ru-RU') + '₽';
  document.getElementById('stat-inventory').textContent = user.inventoryCount;
  document.getElementById('stat-value').textContent = Number(user.totalInventoryValue).toLocaleString('ru-RU') + '₽';

  document.getElementById('balance-amount').textContent = Number(user.balance).toLocaleString('ru-RU');
  document.getElementById('username-display').textContent = user.username;

  // Update localStorage
  const old = getUser();
  localStorage.setItem('cb_user', JSON.stringify({ ...(old||{}), ...user }));
}

function getRarityClass(rarity) {
  const map = { 'Common': 'common', 'Rare': 'rare', 'Epic': 'epic', 'Legendary': 'legendary', 'Knife': 'knife' };
  return map[rarity] || 'common';
}

function getItemEmoji(name) {
  const n = name.toLowerCase();
  if (n.includes('knife') || n.includes('karambit') || n.includes('bayonet') || n.includes('daggers') || n.includes('stiletto') || n.includes('talon') || n.includes('navaja') || n.includes('falchion') || n.includes('flip') || n.includes('ursus') || n.includes('butterfly') || n.includes('bowie') || n.includes('m9') || n.includes('shadow')) return '🔪';
  if (n.includes('awp')) return '🎯';
  if (n.includes('ak')) return '🔫';
  if (n.includes('m4')) return '⚙️';
  return '🔫';
}

async function loadInventory() {
  const grid = document.getElementById('inventory-grid');
  grid.innerHTML = '<div class="loading">Загрузка инвентаря...</div>';

  const result = await apiGet('/api/user/inventory');
  if (!result.success) { grid.innerHTML = '<div class="loading">Ошибка загрузки</div>'; return; }

  const items = result.data;
  if (!items.length) {
    grid.innerHTML = '<div class="empty-state">🎁 Инвентарь пуст. Откройте кейс, чтобы получить предметы!</div>';
    return;
  }

  grid.innerHTML = items.map(item => {
    const rc = getRarityClass(item.rarity);
    return `
      <div class="inventory-item">
        <div class="item-image bg-${rc}">${getItemEmoji(item.name)}</div>
        <div class="item-rarity-bar" style="background:var(--rarity-${rc})"></div>
        <div class="item-info">
          <div class="item-name">${item.name}</div>
          <div class="item-rarity-label color-${rc}">${item.rarity}</div>
          <div class="item-price">${Number(item.price).toLocaleString('ru-RU')}₽</div>
          <button class="btn-sell" onclick="sellItem('${item.inventory_id}', this)">Продать</button>
        </div>
      </div>
    `;
  }).join('');
}

async function sellItem(inventoryId, btn) {
  btn.disabled = true;
  btn.textContent = '...';
  const result = await apiPost(`/api/user/sell/${inventoryId}`, {});
  if (result.success) {
    updateNavBalance(result.data.newBalance);
    document.getElementById('stat-balance').textContent = Number(result.data.newBalance).toLocaleString('ru-RU') + '₽';
    btn.closest('.inventory-item').remove();
    const grid = document.getElementById('inventory-grid');
    if (!grid.querySelector('.inventory-item')) {
      grid.innerHTML = '<div class="empty-state">🎁 Инвентарь пуст. Откройте кейс, чтобы получить предметы!</div>';
    }
  } else {
    alert(result.message || 'Ошибка продажи');
    btn.disabled = false;
    btn.textContent = 'Продать';
  }
}

async function loadTransactions() {
  const tbody = document.getElementById('transactions-body');
  tbody.innerHTML = '<tr><td colspan="4" class="loading">Загрузка...</td></tr>';

  const result = await apiGet('/api/user/transactions');
  if (!result.success) { tbody.innerHTML = '<tr><td colspan="4" class="loading">Ошибка загрузки</td></tr>'; return; }

  const txs = result.data;
  if (!txs.length) {
    tbody.innerHTML = '<tr><td colspan="4" class="loading">Нет транзакций</td></tr>';
    return;
  }

  const typeNames = { deposit: 'Пополнение', withdrawal: 'Вывод', case_open: 'Открытие кейса', item_sell: 'Продажа предмета' };
  tbody.innerHTML = txs.map(tx => {
    const isPositive = tx.amount > 0;
    return `
      <tr>
        <td>${new Date(tx.created_at).toLocaleString('ru-RU')}</td>
        <td><span class="type-badge type-${tx.type}">${typeNames[tx.type] || tx.type}</span></td>
        <td>${tx.description || ''}</td>
        <td class="${isPositive ? 'amount-positive' : 'amount-negative'}">${isPositive ? '+' : ''}${Number(tx.amount).toLocaleString('ru-RU')}₽</td>
      </tr>
    `;
  }).join('');
}

async function depositBalance() {
  const amountInput = document.getElementById('deposit-amount');
  const amount = parseFloat(amountInput.value);
  if (!amount || amount <= 0 || amount > 100000) {
    alert('Введите сумму от 1 до 100000');
    return;
  }

  const result = await apiPost('/api/user/deposit', { amount });
  if (result.success) {
    updateNavBalance(result.data.newBalance);
    document.getElementById('stat-balance').textContent = Number(result.data.newBalance).toLocaleString('ru-RU') + '₽';
    amountInput.value = '';
    alert(`Баланс пополнен на ${Number(amount).toLocaleString('ru-RU')}₽`);

    // Update user in localStorage
    const user = getUser();
    if (user) { user.balance = result.data.newBalance; localStorage.setItem('cb_user', JSON.stringify(user)); }
  } else {
    alert(result.message || 'Ошибка пополнения');
  }
}

function setDepositAmount(amount) {
  document.getElementById('deposit-amount').value = amount;
}

document.addEventListener('DOMContentLoaded', async () => {
  await loadProfile();
  loadInventory();
});
