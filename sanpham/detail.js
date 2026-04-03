/* ========= Helpers ========= */
function qs(k){ return new URLSearchParams(location.search).get(k); }
function fmt(n){ return (n||0).toLocaleString('vi-VN') + ' đ'; }

/* ========= Data ========= */
const id = qs('id');
const data = PRODUCTS.find(p => p.id === id) || PRODUCTS[0];
document.title = data.name + ' - Nha Khoa Nhật';

const $detail = document.getElementById('detail');
const images = data.images?.length ? data.images : ['../image/1.jpg'];

/* ========= Cart (localStorage) ========= */
const CART_KEY = 'nk_cart';
function readCart(){
  try{ return JSON.parse(localStorage.getItem(CART_KEY)) || []; }catch{ return []; }
}
function writeCart(arr){ localStorage.setItem(CART_KEY, JSON.stringify(arr)); }
function cartCount(){ return readCart().reduce((s,it)=>s+it.qty,0); }
function subtotal(){ return readCart().reduce((s,it)=>s + it.price*it.qty,0); }

function upBadge(){
  const n = cartCount();
  const badge = document.getElementById('cartBadge');
  if(n>0){ badge.hidden = false; badge.textContent = n; }
  else { badge.hidden = true; badge.textContent = 0; }
}

function addToCart(prod, qty=1){
  const cart = readCart();
  const idx = cart.findIndex(x=>x.id===prod.id);
  if(idx>-1) cart[idx].qty += qty;
  else cart.push({
    id: prod.id, name: prod.name, price: prod.price, oldPrice: prod.oldPrice||null,
    img: (prod.images?.[0] || '../image/1.jpg'), qty: qty
  });
  writeCart(cart);
  upBadge();
}

/* ========= Drawer (mini-cart) ========= */
const drawer = document.getElementById('cartDrawer');
const listEl = document.getElementById('drawerList');
const totalEl = document.getElementById('drawerTotal');
const shipBar = document.getElementById('shipBar');
const shipText = document.getElementById('shipText');

const FREE_SHIP_THRESHOLD = 0; // giống ảnh: luôn “đã được miễn phí”, để 0 cho đơn giản

function renderDrawer(){
  const cart = readCart();
  listEl.innerHTML = cart.map(it=>`
    <div class="d-item" data-id="${it.id}">
      <img src="${it.img}" alt="">
      <div>
        <div class="name">${it.name}</div>
        <div class="qty" style="margin-top:6px">
          <button class="btn-minus">−</button>
          <input class="ipt-qty" value="${it.qty}" type="number" min="1"
                 style="width:64px;text-align:center;background:#0e1116;border:1px solid #303646;color:#e9eefc;border-radius:8px;padding:8px">
          <button class="btn-plus">+</button>
        </div>
      </div>
      <div style="display:grid;gap:4px;justify-items:end">
        <button class="d-remove" title="Xóa">✕</button>
        <div class="price">${fmt(it.price*it.qty)}</div>
      </div>
    </div>
  `).join('') || `<div style="padding:12px;color:#aeb7cc">Chưa có sản phẩm trong giỏ hàng.</div>`;

  totalEl.textContent = fmt(subtotal());
  // Thanh miễn ship (đầy)
  const sub = subtotal();
  const p = Math.min(1, FREE_SHIP_THRESHOLD ? sub/FREE_SHIP_THRESHOLD : 1);
  shipBar.style.width = (p*100) + '%';
  shipText.innerHTML = `<strong>Bạn đã được MIỄN PHÍ VẬN CHUYỂN</strong>`;
}

function openDrawer(){
  renderDrawer();
  drawer.classList.add('show');
  drawer.setAttribute('aria-hidden','false');
}
function closeDrawer(){
  drawer.classList.remove('show');
  drawer.setAttribute('aria-hidden','true');
}

/* ========= Render DETAIL ========= */
$detail.innerHTML = `
  <section class="d-media">
    <img id="mainImg" class="d-main" src="${images[0]}" alt="${data.name}">
    <div class="thumbs" id="thumbs">
      ${images.map((src,i)=>`<img data-i="${i}" src="${src}" class="${i===0?'active':''}" alt="">`).join('')}
    </div>
  </section>

  <aside class="d-info">
    <h1 class="d-name">${data.name}</h1>

    <div class="p-prices" style="margin:.2em 0 .6em">
      <span class="p-price">${fmt(data.price)}</span>
      ${data.oldPrice ? `<span class="p-old">${fmt(data.oldPrice)}</span>` : ''}
    </div>

    <div class="d-table">
      <div class="d-row"><div class="d-label">Lượt xem</div><div>${(data.views||0).toLocaleString('vi-VN')}</div></div>
      <div class="d-row"><div class="d-label">Mã</div><div>${data.code}</div></div>
      <div class="d-row"><div class="d-label">Giá</div><div><strong>${fmt(data.price)}</strong> ${data.oldPrice?`<span class="p-old">${fmt(data.oldPrice)}</span>`:''}</div></div>
      <div class="d-row"><div class="d-label">Bảo hành</div><div>${data.warranty}</div></div>
      <div class="d-row"><div class="d-label">Tình trạng</div><div>${data.status}</div></div>
      <div class="d-row"><div class="d-label">Hãng sản xuất</div><div>${data.brand}</div></div>
      <div class="d-row"><div class="d-label">Xuất xứ</div><div>${data.origin}</div></div>
      <div class="d-row"><div class="d-label">Số lượng</div>
        <div class="qty">
          <button id="minus">−</button>
          <input id="qty" value="1" type="number" min="1" style="width:64px;text-align:center;background:#0e1116;border:1px solid #303646;color:#e9eefc;border-radius:8px;padding:8px">
          <button id="plus">+</button>
        </div>
      </div>
    </div>

    <div class="d-cta">
      <button class="add" id="btnAdd">Thêm giỏ hàng</button>
      <button class="buy" id="btnBuy">MUA NGAY</button>
      <button class="call" id="btnCall">GỌI NGAY 0966.67.60.69</button>
    </div>

    <div class="tabs" id="tabs">
      <button class="tab active" data-tab="info">Thông tin sản phẩm</button>
      <button class="tab" data-tab="spec">Thông số kỹ thuật</button>
      <button class="tab" data-tab="feat">Tính năng nổi bật</button>
      <button class="tab" data-tab="cmt">Đánh giá</button>
    </div>
    <div id="panel" class="tabpanel"></div>
  </aside>
`;

/* Gallery */
const mainImg = document.getElementById('mainImg');
document.getElementById('thumbs').addEventListener('click', e=>{
  const t = e.target.closest('img'); if(!t) return;
  document.querySelectorAll('.thumbs img').forEach(x=>x.classList.remove('active'));
  t.classList.add('active'); mainImg.src = t.src;
});

/* Qty */
const qty = document.getElementById('qty');
document.getElementById('minus').onclick = ()=> qty.value = Math.max(1, (+qty.value||1)-1);
document.getElementById('plus').onclick  = ()=> qty.value = (+qty.value||1)+1;

/* Tabs */
const panel = document.getElementById('panel');
function renderTab(which){
  if(which==='info'){ panel.innerHTML = `<p>${data.desc||'Đang cập nhật mô tả sản phẩm.'}</p>`; }
  else if(which==='spec'){ panel.innerHTML = `<ul style="margin:0;padding-left:18px">${(data.specs||[]).map(s=>`<li>${s}</li>`).join('')||'<li>Đang cập nhật</li>'}</ul>`; }
  else if(which==='feat'){ panel.innerHTML = `<p>Thiết kế bền bỉ, dễ vệ sinh, phù hợp môi trường phòng khám.</p>`; }
  else { panel.innerHTML = `<p>Chưa có đánh giá. Hãy là người đầu tiên nhận xét!</p>`; }
}
renderTab('info');
document.getElementById('tabs').addEventListener('click', e=>{
  const b = e.target.closest('.tab'); if(!b) return;
  document.querySelectorAll('.tab').forEach(x=>x.classList.remove('active'));
  b.classList.add('active'); renderTab(b.dataset.tab);
});

/* CTA buttons */
document.getElementById('btnAdd').onclick = ()=>{
  addToCart(data, Math.max(1, +qty.value||1));
  openDrawer(); // mở drawer như hình 2
};
document.getElementById('btnBuy').onclick = ()=>{
  addToCart(data, Math.max(1, +qty.value||1));
  location.href = 'cart.html';
};
document.getElementById('btnCall').onclick = ()=> location.href = 'tel:0966676069';

/* Topbar cart button */
document.getElementById('cartBtn').onclick = ()=>{
  if(cartCount()>0) openDrawer();
};

/* Drawer events */
document.getElementById('closeDrawer').onclick = closeDrawer;
document.getElementById('drawerBackdrop').onclick = closeDrawer;
document.getElementById('toCheckout').onclick = ()=> location.href = 'cart.html';

listEl.addEventListener('click', e=>{
  const row = e.target.closest('.d-item'); if(!row) return;
  const id = row.dataset.id;
  let cart = readCart();
  const idx = cart.findIndex(x=>x.id===id);
  if(idx<0) return;

  if(e.target.classList.contains('d-remove')){
    cart.splice(idx,1);
  }else if(e.target.classList.contains('btn-minus')){
    cart[idx].qty = Math.max(1, cart[idx].qty-1);
  }else if(e.target.classList.contains('btn-plus')){
    cart[idx].qty += 1;
  }
  writeCart(cart); upBadge(); renderDrawer();
});

listEl.addEventListener('change', e=>{
  const ipt = e.target.closest('.ipt-qty'); if(!ipt) return;
  const row = e.target.closest('.d-item'); const id = row.dataset.id;
  let cart = readCart(); const idx = cart.findIndex(x=>x.id===id);
  if(idx>-1){ cart[idx].qty = Math.max(1, +ipt.value||1); writeCart(cart); upBadge(); renderDrawer(); }
});

/* Other products */
const other = PRODUCTS.filter(p=>p.id!==data.id);
document.getElementById('otherRow').innerHTML = other.map(p=>{
  const img = p.images?.[0] || '../image/1.jpg';
  return `
    <article class="p-card">
      <div class="p-media"><img src="${img}" alt="${p.name}"></div>
      <div class="p-info">
        <h3 class="p-name">${p.name}</h3>
        <div class="p-prices"><span class="p-price">${fmt(p.price)}</span>
          ${p.oldPrice?`<span class="p-old">${fmt(p.oldPrice)}</span>`:''}
        </div>
        <a class="p-btn" style="margin-top:8px;display:inline-block" href="detail.html?id=${p.id}">Xem chi tiết</a>
      </div>
    </article>`;
}).join('');

/* Init */
upBadge();
