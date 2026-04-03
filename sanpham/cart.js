const CART_KEY = 'nk_cart';
const COUPON_KEY = 'nk_coupon'; // lưu mã áp dụng (demo)

function readCart(){ try{ return JSON.parse(localStorage.getItem(CART_KEY)) || []; }catch{ return []; } }
function writeCart(a){ localStorage.setItem(CART_KEY, JSON.stringify(a)); }
function fmt(n){ return (n||0).toLocaleString('vi-VN') + ' đ'; }
function subtotal(){ return readCart().reduce((s,it)=>s + it.price*it.qty,0); }

// Các mã khuyến mãi
const COUPONS = [
  {code:'FREESHIP', title:'Freeship toàn quốc', type:'freeship', min:0},
  {code:'GIAM20K', title:'Giảm 20k cho đơn từ 100k', type:'flat', amount:20000, min:100000},
  {code:'GIAM10',  title:'Giảm 10% (tối đa 50k)', type:'percent', amount:0.10, cap:50000, min:0},
  // mã bạn yêu cầu
  {code:'KHUYENMAI10PHANTRAM', title:'Giảm 10% tối đa 150k', type:'percent', amount:0.10, cap:150000, min:0},
  {code:'KHUYENMAI2PHANTRAM',  title:'Giảm 2% cho đơn từ 300k', type:'percent', amount:0.02, cap:50000, min:300000},
  {code:'KHUYENMAI50K',        title:'Giảm 50k cho đơn từ 300k', type:'flat', amount:50000, min:300000}
];

function computeDiscount(sub, cp){
  if(!cp) return 0;
  if(sub < (cp.min||0)) return 0;
  if(cp.type==='flat') return Math.min(cp.amount, sub);
  if(cp.type==='percent') return Math.min(Math.round(sub*cp.amount), cp.cap||Infinity);
  return 0; // freeship không trừ vào tổng (demo)
}

const list = document.getElementById('cartList');
const sumTotal = document.getElementById('sumTotal');
const sumSub   = document.getElementById('sumSub');
const discountLine = document.getElementById('discountLine');
const sumDiscount  = document.getElementById('sumDiscount');

function render(){
  const cart = readCart();
  list.querySelectorAll('.row').forEach(r=>r.remove());

  if(!cart.length){
    const empty = document.createElement('div');
    empty.className='muted'; empty.style.padding='10px 0';
    empty.textContent = 'Chưa có sản phẩm trong giỏ hàng.';
    list.appendChild(empty);
  }else{
    cart.forEach(it=>{
      const row = document.createElement('div');
      row.className='row'; row.dataset.id = it.id;
      row.innerHTML = `
        <img src="${it.img}" alt="">
        <div>
          <div style="font-weight:800">${it.name}</div>
          <div class="rm">Xóa</div>
        </div>
        <div class="qty">
          <button class="minus">−</button>
          <input class="ipt" type="number" min="1" value="${it.qty}"
                 style="width:64px;text-align:center;background:#0e1116;border:1px solid #303646;color:#e9eefc;border-radius:8px;padding:8px">
          <button class="plus">+</button>
        </div>
        <div style="font-weight:800">${fmt(it.price*it.qty)}</div>
      `;
      list.appendChild(row);
    });
  }

  // Tổng tiền + coupon
  const sub = subtotal();
  const applied = getAppliedCoupon();
  const discount = computeDiscount(sub, applied);

  sumSub.textContent = fmt(sub);
  sumTotal.textContent = fmt(sub - discount);
  if(discount > 0){
    sumDiscount.textContent = '- ' + fmt(discount);
    discountLine.style.display = 'flex';
  }else{
    discountLine.style.display = 'none';
    sumDiscount.textContent = '';
  }

  // cập nhật note nếu đang có mã
  const noteEl = document.getElementById('couponNote');
  if(applied){
    noteEl.textContent = `Đang áp dụng mã: ${applied.code}`;
  }else{
    noteEl.textContent = '';
  }
}

list.addEventListener('click', e=>{
  const row = e.target.closest('.row'); if(!row) return;
  const id = row.dataset.id;
  const cart = readCart();
  const idx = cart.findIndex(x=>x.id===id);
  if(idx<0) return;

  if(e.target.classList.contains('rm')){
    cart.splice(idx,1);
  }else if(e.target.classList.contains('minus')){
    cart[idx].qty = Math.max(1, cart[idx].qty-1);
  }else if(e.target.classList.contains('plus')){
    cart[idx].qty += 1;
  }else return;

  writeCart(cart); render();
});

list.addEventListener('change', e=>{
  const ipt = e.target.closest('.ipt'); if(!ipt) return;
  const row = e.target.closest('.row');
  const cart = readCart();
  const idx = cart.findIndex(x=>x.id===row.dataset.id);
  if(idx>-1){ cart[idx].qty = Math.max(1, +ipt.value||1); writeCart(cart); render(); }
});

/* Coupons lưu trong localStorage */
function getAppliedCoupon(){ try{ return JSON.parse(localStorage.getItem(COUPON_KEY)) || null; }catch{ return null; } }
function setAppliedCoupon(c){
  if(c) localStorage.setItem(COUPON_KEY, JSON.stringify(c));
  else localStorage.removeItem(COUPON_KEY);
  renderCouponList();
  render();
}

/* danh sách coupon gợi ý */
const couponList = document.getElementById('couponList');
function renderCouponList(){
  const sub = subtotal();
  const applied = getAppliedCoupon();
  couponList.innerHTML = COUPONS.map(c=>{
    const ok = sub >= (c.min||0);
    const note = c.type==='freeship' ? 'Miễn phí vận chuyển'
      : c.type==='flat' ? `Giảm ${fmt(c.amount)}`
      : `Giảm ${Math.round((c.amount||0)*100)}% ${c.cap?'(tối đa '+fmt(c.cap)+')':''}`;
    return `
      <div class="coupon">
        <div>
          <div class="c-title">${c.code}</div>
          <div class="muted">${note}${c.min?` • Áp dụng từ ${fmt(c.min)}`:''}</div>
        </div>
        ${
          applied && applied.code===c.code
          ? `<span class="muted">Đã áp dụng</span>`
          : `<button class="btn-apply" data-code="${c.code}" ${ok?'':'disabled'}>Áp dụng</button>`
        }
      </div>`;
  }).join('');
}

couponList.addEventListener('click', e=>{
  const btn = e.target.closest('.btn-apply'); if(!btn) return;
  const code = btn.dataset.code;
  const c = COUPONS.find(x=>x.code===code);
  setAppliedCoupon(c);
});

/* Ô nhập mã khuyến mãi */
const couponInput = document.getElementById('couponInput');
const couponApplyBtn = document.getElementById('couponApply');

couponApplyBtn.onclick = ()=>{
  const raw = (couponInput.value || '').trim();
  if(!raw) return;
  const codeUpper = raw.toUpperCase();
  const c = COUPONS.find(x => x.code.toUpperCase() === codeUpper);
  if(!c){
    alert('Mã khuyến mãi không hợp lệ.');
    return;
  }
  setAppliedCoupon(c);
  alert('Đã áp dụng mã: ' + c.code);
};

/* You may like */
const youMay = document.getElementById('youMay');
youMay.innerHTML = PRODUCTS.slice(0,4).map(p=>{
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

/* Modal thanh toán */
const payModal   = document.getElementById('payModal');
const payClose   = document.getElementById('payClose');
const payConfirm = document.getElementById('payConfirm');

function openPayModal(){
  if(!readCart().length){
    alert('Giỏ hàng đang trống, hãy thêm sản phẩm trước.');
    return;
  }
  payModal.classList.add('show');
  payModal.setAttribute('aria-hidden','false');
}
function closePayModal(){
  payModal.classList.remove('show');
  payModal.setAttribute('aria-hidden','true');
}

document.getElementById('btnCheckout').onclick = openPayModal;

payClose.onclick = closePayModal;
payModal.addEventListener('click', e=>{
  if(e.target === payModal) closePayModal();
});

payConfirm.onclick = ()=>{
  const chosen = document.querySelector('input[name="payMethod"]:checked');
  if(!chosen){
    alert('Vui lòng chọn 1 hình thức thanh toán.');
    return;
  }
  const method = chosen.value;
  alert(
    'Đơn hàng đã được ghi nhận (demo).\n' +
    'Hình thức thanh toán: ' + method +
    '\nBạn có thể dùng slide / video mô tả bước tiếp theo.'
  );
  closePayModal();
};

/* Actions */
renderCouponList();
render();
