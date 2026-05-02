let allCases = [];
let currentCategory = 'Все';

const categoryGradients = {
  'серийные': 'case-img-серийные',
  'имидж': 'case-img-имидж',
  'фирменные': 'case-img-фирменные',
  'ножевые': 'case-img-ножевые',
  'спортивные': 'case-img-спортивные',
};

const categoryEmojis = {
  'серийные': '📦',
  'имидж': '💎',
  'фирменные': '⭐',
  'ножевые': '🔪',
  'спортивные': '🏆',
};

function getCaseImgClass(category) {
  return categoryGradients[category.toLowerCase()] || 'case-img-default';
}

function getCaseEmoji(category) {
  return categoryEmojis[category.toLowerCase()] || '🎁';
}

function renderCases(cases) {
  const grid = document.getElementById('cases-grid');
  if (!cases.length) {
    grid.innerHTML = '<div class="loading">Кейсы не найдены</div>';
    return;
  }
  grid.innerHTML = cases.map(c => `
    <div class="case-card" onclick="window.location.href='/case.html?id=${c.id}'">
      <div class="case-image ${getCaseImgClass(c.category)}">
        <span style="position:relative;z-index:1">${getCaseEmoji(c.category)}</span>
      </div>
      <div class="case-card-body">
        <div class="case-card-name">${c.name}</div>
        <div class="case-card-category">${c.category}</div>
        <div class="case-card-footer">
          <span class="case-card-price">${Number(c.price).toLocaleString('ru-RU')}₽</span>
          <button class="btn-open-small" onclick="event.stopPropagation(); window.location.href='/case.html?id=${c.id}'">Открыть</button>
        </div>
      </div>
    </div>
  `).join('');
}

function filterByCategory(category) {
  currentCategory = category;
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.category === category);
  });
  if (category === 'Все') {
    renderCases(allCases);
  } else {
    renderCases(allCases.filter(c => c.category === category));
  }
}

async function loadCases() {
  const grid = document.getElementById('cases-grid');
  grid.innerHTML = '<div class="loading">Загрузка кейсов...</div>';
  const result = await apiGet('/api/cases');
  if (result.success) {
    allCases = result.data;
    renderCases(allCases);
  } else {
    grid.innerHTML = '<div class="loading">Ошибка загрузки кейсов</div>';
  }
}

document.addEventListener('DOMContentLoaded', () => {
  loadCases();

  document.getElementById('category-tabs').addEventListener('click', (e) => {
    const btn = e.target.closest('.tab-btn');
    if (btn) filterByCategory(btn.dataset.category);
  });
});
