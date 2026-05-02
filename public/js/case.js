let caseData = null;
let wonItem = null;
let wonInventoryId = null;
let isSpinning = false;

const rarityEmojis = {
  'Common': '🔵',
  'Rare': '🟣',
  'Epic': '💜',
  'Legendary': '🔴',
  'Knife': '🟡'
};

function getRarityClass(rarity) {
  const map = { 'Common': 'common', 'Rare': 'rare', 'Epic': 'epic', 'Legendary': 'legendary', 'Knife': 'knife' };
  return map[rarity] || 'common';
}

function getItemEmoji(item) {
  const n = item.name.toLowerCase();
  if (n.includes('knife') || n.includes('нож') || n.includes('daggers') || n.includes('bayonet') || n.includes('karambit') || n.includes('stiletto') || n.includes('talon') || n.includes('ursus') || n.includes('navaja') || n.includes('falchion') || n.includes('flip') || n.includes('gut') || n.includes('butterfly') || n.includes('bowie') || n.includes('m9') || n.includes('shadow')) return '🔪';
  if (n.includes('awp')) return '🎯';
  if (n.includes('ak')) return '🔫';
  if (n.includes('m4')) return '⚙️';
  return '🔫';
}

function getCaseGradientClass(category) {
  const map = { 'серийные': 'case-img-серийные', 'имидж': 'case-img-имидж', 'фирменные': 'case-img-фирменные', 'ножевые': 'case-img-ножевые', 'спортивные': 'case-img-спортивные' };
  return map[(category || '').toLowerCase()] || 'case-img-default';
}

function getCaseEmoji(category) {
  const map = { 'серийные': '📦', 'имидж': '💎', 'фирменные': '⭐', 'ножевые': '🔪', 'спортивные': '🏆' };
  return map[(category || '').toLowerCase()] || '🎁';
}

async function loadCase() {
  const params = new URLSearchParams(window.location.search);
  const id = params.get('id');
  if (!id) { window.location.href = '/'; return; }

  const result = await apiGet(`/api/cases/${id}`);
  if (!result.success) { window.location.href = '/'; return; }

  caseData = result.data;
  document.title = `${caseData.name} - Case Battle`;

  const gradClass = getCaseGradientClass(caseData.category);
  document.getElementById('case-image-large').className = `case-image-large ${gradClass}`;
  document.getElementById('case-image-large').textContent = getCaseEmoji(caseData.category);
  document.getElementById('case-name').textContent = caseData.name;
  document.getElementById('case-description').textContent = caseData.description || '';
  document.getElementById('case-price').textContent = Number(caseData.price).toLocaleString('ru-RU') + '₽';

  renderItems(caseData.items);
}

function renderItems(items) {
  const sorted = [...items].sort((a, b) => a.chance - b.chance);
  document.getElementById('items-grid').innerHTML = sorted.map(item => {
    const rc = getRarityClass(item.rarity);
    return `
      <div class="item-card rarity-${rc}">
        <div class="item-card-img bg-${rc}">${getItemEmoji(item)}</div>
        <div class="item-card-info">
          <div class="item-card-name">${item.name}</div>
          <div class="item-card-rarity color-${rc}">${item.rarity}</div>
          <div class="item-card-price">${Number(item.price).toLocaleString('ru-RU')}₽</div>
          <div class="item-card-chance">${item.chance}%</div>
        </div>
      </div>
    `;
  }).join('');
}

function buildReelItems(winnerId) {
  const items = caseData.items;
  const reelItems = [];
  // Fill 60 items, winner placed at position 50
  for (let i = 0; i < 55; i++) {
    const item = items[Math.floor(Math.random() * items.length)];
    reelItems.push(item);
  }
  // Place winner at position 50
  reelItems[50] = caseData.items.find(it => it.id === winnerId) || items[0];
  // Add more after winner
  for (let i = 51; i < 60; i++) {
    reelItems.push(items[Math.floor(Math.random() * items.length)]);
  }
  return reelItems;
}

function renderReel(reelItems) {
  const reel = document.getElementById('spin-reel');
  reel.innerHTML = reelItems.map(item => {
    const rc = getRarityClass(item.rarity);
    return `
      <div class="spin-item rarity-${rc} bg-${rc}">
        <span class="item-emoji">${getItemEmoji(item)}</span>
        <span class="item-label">${item.name}</span>
      </div>
    `;
  }).join('');
  reel.style.transform = 'translateX(0)';
  reel.style.transition = 'none';
}

function animateSpin(reelItems, callback) {
  const reel = document.getElementById('spin-reel');
  const itemWidth = 134; // 128px + 6px gap
  const containerWidth = reel.parentElement.offsetWidth;
  const centerOffset = containerWidth / 2 - itemWidth / 2;

  // Win item is at index 50
  const targetX = -(50 * itemWidth - centerOffset);

  // Start from position 0, animate to target
  reel.style.transform = 'translateX(0)';
  reel.style.transition = 'none';

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      reel.style.transition = 'transform 4s cubic-bezier(0.12, 0.8, 0.3, 1)';
      reel.style.transform = `translateX(${targetX}px)`;
    });
  });

  setTimeout(callback, 4200);
}

async function openCase() {
  if (!isLoggedIn()) {
    window.location.href = '/login.html';
    return;
  }
  if (isSpinning) return;

  const user = getUser();
  if (user && user.balance < caseData.price) {
    alert('Недостаточно средств. Пополните баланс в профиле.');
    return;
  }

  isSpinning = true;
  const btn = document.getElementById('btn-open-case');
  btn.disabled = true;
  btn.textContent = '⏳ Открытие...';

  const result = await apiPost(`/api/cases/${caseData.id}/open`, {});
  if (!result.success) {
    alert(result.message || 'Ошибка открытия кейса');
    btn.disabled = false;
    btn.innerHTML = '🎁 Открыть кейс';
    isSpinning = false;
    return;
  }

  wonItem = result.data.wonItem;
  wonInventoryId = result.data.inventoryId;
  updateNavBalance(result.data.newBalance);

  const reelItems = buildReelItems(wonItem.id);
  document.getElementById('spin-section').style.display = 'block';
  renderReel(reelItems);

  setTimeout(() => {
    animateSpin(reelItems, () => {
      showWinModal(wonItem);
      isSpinning = false;
      btn.disabled = false;
      btn.innerHTML = '🎁 Открыть кейс';
    });
  }, 100);
}

function showWinModal(item) {
  const rc = getRarityClass(item.rarity);
  document.getElementById('win-item-display').innerHTML = `
    <div class="win-item-emoji">${getItemEmoji(item)}</div>
    <div class="win-item-name">${item.name}</div>
    <div class="win-item-rarity color-${rc}">${item.rarity}</div>
    <div class="win-item-price">${Number(item.price).toLocaleString('ru-RU')}₽</div>
  `;
  document.getElementById('win-modal').style.display = 'flex';
}

function keepItem() {
  document.getElementById('win-modal').style.display = 'none';
}

async function sellItem() {
  if (!wonInventoryId) return;
  const result = await apiPost(`/api/user/sell/${wonInventoryId}`, {});
  if (result.success) {
    updateNavBalance(result.data.newBalance);
    document.getElementById('win-modal').style.display = 'none';
    wonInventoryId = null;
  } else {
    alert(result.message || 'Ошибка продажи');
  }
}

function openAgain() {
  document.getElementById('win-modal').style.display = 'none';
  document.getElementById('spin-section').style.display = 'none';
  openCase();
}

document.addEventListener('DOMContentLoaded', loadCase);
