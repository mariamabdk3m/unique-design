
const yearEl = document.getElementById('year');
if (yearEl) yearEl.textContent = new Date().getFullYear();

const dropdown = document.getElementById('categoriesDropdown');
const dropdownMenu = dropdown?.querySelector('.dropdown-menu');
const activeChip = document.getElementById('activeCategoryChip');
const grid = document.getElementById('productsGrid');
const loader = document.getElementById('loader');
const emptyState = document.getElementById('emptyState');

let currentCategoryId = null;

/* ===== Helpers: LocalStorage ===== */
const KEYS = {
  CATEGORIES: 'ud_categories',
  PRODUCTS: 'ud_products',
};

function getData(key, fallback = []) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}
function setData(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}
function escapeHtml(s = '') {
  return s.replace(/[&<>"']/g, (m) => ({
    '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'
  }[m]));
}
function setLoading(isLoading){ if(loader) loader.hidden = !isLoading; }
function setEmpty(isEmpty){ if(emptyState) emptyState.hidden = !isEmpty; }

function productCard({name, description, imageUrl}) {
  return `
    <article class="card">
      <div class="thumb" style="background-image:url('${imageUrl || ''}')"></div>
      <div class="content">
        <h4>${escapeHtml(name)}</h4>
        <p>${escapeHtml(description)}</p>
      </div>
    </article>
  `;
}

function toggleDropdown(open){
  if(!dropdown) return;
  dropdown.classList[open ? 'add' : 'remove']('open');
}
if (dropdown){
  const btn = dropdown.querySelector('.dropdown-toggle');
  btn.addEventListener('click', () => {
    toggleDropdown(!dropdown.classList.contains('open'));
  });
  document.addEventListener('click', (e)=>{
    if(!dropdown.contains(e.target)) toggleDropdown(false);
  });
}

/* ===== Data Loading ===== */
function loadCategories(){
  const cats = getData(KEYS.CATEGORIES, [])
    .sort((a,b)=> (a.createdAt||0) - (b.createdAt||0));

  if (dropdownMenu){
    dropdownMenu.innerHTML = `
      <div class="dropdown-item" data-id="">All</div>
      <div class="dropdown-divider"></div>
      ${cats.map(c => `
        <div class="dropdown-item" data-id="${c.id}" data-name="${escapeHtml(c.name)}">
          ${escapeHtml(c.name)}
        </div>
      `).join('')}
    `;
    dropdownMenu.querySelectorAll('.dropdown-item').forEach(item=>{
      item.addEventListener('click', ()=>{
        const id = item.getAttribute('data-id');
        const name = item.getAttribute('data-name') || 'All Products';
        currentCategoryId = id || null;
        if (activeChip) activeChip.textContent = id ? name : 'All Products';
        toggleDropdown(false);
        loadProducts();
      });
    });
  }
}

function loadProducts(){
  setLoading(true);
  const all = getData(KEYS.PRODUCTS, [])
    .filter(p => p.active === true)
    .sort((a,b)=> (b.createdAt||0) - (a.createdAt||0));

  const items = currentCategoryId
    ? all.filter(p => p.categoryId === currentCategoryId)
    : all;

  if (grid){
    grid.innerHTML = items.map(productCard).join('');
  }
  setEmpty(items.length === 0);
  setLoading(false);
}

window.addEventListener('storage', (e) => {
  if ([KEYS.CATEGORIES, KEYS.PRODUCTS].includes(e.key)) {
    loadCategories();
    loadProducts();
  }
});

loadCategories();
loadProducts();
