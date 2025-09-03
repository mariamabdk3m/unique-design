
// UI refs
const loginCard = document.getElementById('loginCard');
const dashboard = document.getElementById('adminDashboard');
const loginForm = document.getElementById('loginForm');
const loginError = document.getElementById('loginError');
const logoutBtn = document.getElementById('logoutBtn');

const categoryForm = document.getElementById('categoryForm');
const categoryName = document.getElementById('categoryName');
const categoriesList = document.getElementById('categoriesList');

const productForm = document.getElementById('productForm');
const productName = document.getElementById('productName');
const productDesc = document.getElementById('productDesc');
const productCategory = document.getElementById('productCategory');
const productImage = document.getElementById('productImage');
const productActive = document.getElementById('productActive');

const productsTableBody = document.querySelector('#productsTable tbody');
const toast = document.getElementById('toast');

/* ===== Helpers: UI ===== */
function show(node){ if(node) node.hidden = false; }
function hide(node){ if(node) node.hidden = true; }
function notify(msg){
  if(!toast) return;
  toast.textContent = msg;
  show(toast);
  setTimeout(()=> hide(toast), 2200);
}
function escapeHtml(s=''){
  return s.replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[m]));
}

/* ===== Helpers: LocalStorage ===== */
const KEYS = {
  ADMIN: 'ud_admin',       // { email, password }
  AUTH: 'ud_auth',         // "1" or "0"
  CATEGORIES: 'ud_categories', // [{id,name,createdAt}]
  PRODUCTS: 'ud_products',     // [{...}]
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
function genId(){
  return 'id_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2,7);
}
function now(){ return Date.now(); }
function readFileAsDataURL(file){
  return new Promise((resolve, reject)=>{
    const fr = new FileReader();
    fr.onload = () => resolve(fr.result);
    fr.onerror = reject;
    fr.readAsDataURL(file);
  });
}

(function seedAdmin(){
  if(!localStorage.getItem(KEYS.ADMIN)){
    setData(KEYS.ADMIN, { email: 'admin@example.com', password: 'admin123' });
  }
})();

/* ===== Auth State ===== */
function isLoggedIn(){ return localStorage.getItem(KEYS.AUTH) === '1'; }
function setLoggedIn(flag){ localStorage.setItem(KEYS.AUTH, flag ? '1' : '0'); }

function updateUIAuth(){
  if (isLoggedIn()){
    hide(loginCard);
    show(dashboard);
    show(logoutBtn);
    fillCategoriesSelect();
    bindCategoriesList();
    bindProductsTable();
  } else {
    show(loginCard);
    hide(dashboard);
    hide(logoutBtn);
  }
}

/* ===== Login ===== */
if (loginForm){
  loginForm.addEventListener('submit', (e)=>{
    e.preventDefault();
    const email = document.getElementById('loginEmail').value.trim().toLowerCase();
    const password = document.getElementById('loginPassword').value;
    hide(loginError);

    const admin = getData(KEYS.ADMIN, null);
    if (admin && admin.email.toLowerCase() === email && admin.password === password){
      setLoggedIn(true);
      notify('Signed in');
      updateUIAuth();
    } else {
      if (loginError){
        loginError.textContent = 'Invalid credentials';
        show(loginError);
      }
    }
  });
}

/* ===== Logout ===== */
if (logoutBtn){
  logoutBtn.addEventListener('click', ()=>{
    setLoggedIn(false);
    notify('Signed out');
    updateUIAuth();
  });
}

/* ===== Categories ===== */
if (categoryForm){
  categoryForm.addEventListener('submit', (e)=>{
    e.preventDefault();
    const name = categoryName.value.trim();
    if(!name) return;

    const list = getData(KEYS.CATEGORIES, []);
    list.push({ id: genId(), name, createdAt: now() });
    setData(KEYS.CATEGORIES, list);

    categoryName.value = '';
    notify('Category added');
    fillCategoriesSelect();
    localStorage.setItem('_ping', String(Math.random()));
  });
}

function fillCategoriesSelect(){
  if (!productCategory) return;
  productCategory.innerHTML = '';
  const list = getData(KEYS.CATEGORIES, [])
    .sort((a,b)=> (a.createdAt||0) - (b.createdAt||0));

  if (list.length === 0){
    productCategory.innerHTML = `<option value="">(No categories yet)</option>`;
  } else {
    productCategory.innerHTML = list.map(c => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('');
  }
}

function bindCategoriesList(){
  const list = getData(KEYS.CATEGORIES, [])
    .sort((a,b)=> (a.createdAt||0) - (b.createdAt||0));

  if(!categoriesList) return;
  categoriesList.innerHTML = list.map(c => `
    <div class="row" style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:8px">
      <span>${escapeHtml(c.name)}</span>
      <button class="btn-secondary" data-del="${c.id}">Delete</button>
    </div>
  `).join('');

  categoriesList.querySelectorAll('[data-del]').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      const id = btn.getAttribute('data-del');
      let cats = getData(KEYS.CATEGORIES, []);
      cats = cats.filter(c => c.id !== id);
      setData(KEYS.CATEGORIES, cats);
      notify('Category deleted');
      fillCategoriesSelect();
      bindCategoriesList();
      localStorage.setItem('_ping', String(Math.random()));
    });
  });
}

/* ===== Products ===== */
if (productForm){
  productForm.addEventListener('submit', async (e)=>{
    e.preventDefault();
    const name = productName.value.trim();
    const description = productDesc.value.trim();
    const categoryId = productCategory.value;
    const file = productImage.files[0];
    const active = productActive.checked;

    if(!name || !description || !categoryId || !file){
      return notify('Please fill all fields');
    }

    // categoryName
    const cats = getData(KEYS.CATEGORIES, []);
    const cat = cats.find(c => c.id === categoryId);
    const categoryNameText = cat ? cat.name : '';

    // image -> dataURL
    const imageUrl = await readFileAsDataURL(file);

    // save product
    const products = getData(KEYS.PRODUCTS, []);
    products.push({
      id: genId(),
      name,
      description,
      imageUrl,       
      categoryId,
      categoryName: categoryNameText,
      active,
      createdAt: now()
    });
    setData(KEYS.PRODUCTS, products);

    productForm.reset();
    fillCategoriesSelect();
    bindProductsTable();
    notify('Product added');
    localStorage.setItem('_ping', String(Math.random()));
  });
}

function bindProductsTable(){
  const list = getData(KEYS.PRODUCTS, [])
    .sort((a,b)=> (b.createdAt||0) - (a.createdAt||0));

  if(!productsTableBody) return;
  productsTableBody.innerHTML = list.map(p => `
    <tr>
      <td><img src="${p.imageUrl || ''}" alt="${escapeHtml(p.name)}"/></td>
      <td>${escapeHtml(p.name)}</td>
      <td>${escapeHtml(p.categoryName || '')}</td>
      <td>
        <label class="checkbox">
          <input type="checkbox" data-toggle="${p.id}" ${p.active ? 'checked' : ''} />
          <span>${p.active ? 'On' : 'Off'}</span>
        </label>
      </td>
      <td>
        <button class="btn-secondary" data-delete="${p.id}">Delete</button>
      </td>
    </tr>
  `).join('');

  // Toggle active
  productsTableBody.querySelectorAll('[data-toggle]').forEach(chk=>{
    chk.addEventListener('change', ()=>{
      const id = chk.getAttribute('data-toggle');
      const isOn = chk.checked;
      let products = getData(KEYS.PRODUCTS, []);
      products = products.map(p => p.id === id ? ({...p, active: isOn}) : p);
      setData(KEYS.PRODUCTS, products);
      const span = chk.parentElement?.querySelector('span');
      if (span) span.textContent = isOn ? 'On' : 'Off';
      notify(`Product ${isOn ? 'activated' : 'deactivated'}`);
      localStorage.setItem('_ping', String(Math.random()));
    });
  });

  productsTableBody.querySelectorAll('[data-delete]').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      const id = btn.getAttribute('data-delete');
      let products = getData(KEYS.PRODUCTS, []);
      products = products.filter(p => p.id !== id);
      setData(KEYS.PRODUCTS, products);
      bindProductsTable();
      notify('Product deleted');
      localStorage.setItem('_ping', String(Math.random()));
    });
  });
}

/* ===== Init ===== */
updateUIAuth();

window.addEventListener('storage', (e) => {
  if ([KEYS.CATEGORIES, KEYS.PRODUCTS, KEYS.AUTH].includes(e.key)) {
    if (e.key === KEYS.AUTH) updateUIAuth();
    fillCategoriesSelect();
    bindCategoriesList();
    bindProductsTable();
  }
});
