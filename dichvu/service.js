// ===== DỮ LIỆU =====
const SERVICES = [
  {
    id: 'implant',
    title: 'Cấy ghép Implant',
    desc: 'Phục hồi răng đã mất với trụ Titanium chuẩn quốc tế, tích hợp xương tối ưu, ăn nhai như răng thật.',
    img: '../image/1.jpg'
  },
  {
    id: 'ortho',
    title: 'Niềng răng – Chỉnh nha',
    desc: 'Điều chỉnh khớp cắn & thẩm mỹ khuôn mặt với mắc cài hoặc Invisalign, lộ trình rõ ràng.',
    img: '../image/2.jpg'
  },
  {
    id: 'veneer',
    title: 'Bọc sứ / Veneer',
    desc: 'Thay đổi màu sắc & hình thể răng, bảo tồn mô răng tối đa, nụ cười tự tin lâu dài.',
    img: '../image/3.jpg'
  },
  {
    id: 'whiten',
    title: 'Tẩy trắng răng',
    desc: 'Công nghệ an toàn, giảm ê buốt, trắng sáng nhanh chỉ trong 45–60 phút.',
    img: '../image/kh1.jpg'
  }
];

const STATS = [
  { label: 'Ca điều trị', value: 69000, suffix: '+' },
  { label: 'Khách hàng hài lòng', value: 98, suffix: '%'},
  { label: 'Bác sĩ & phụ tá', value: 486, suffix: '+' },
  { label: 'Chi nhánh toàn quốc', value: 32, suffix: '+' },
];

// Thêm 6–10 logo để marquee mượt
const BRANDS = [
  '../image/c1.png',
  '../image/c2.png',
  '../image/c3.png',
  '../image/c4.png',
  '../image/c5.png',
  '../image/c6.png',
  '../image/c7.png',
  '../image/c8.png'
];

// Gallery sử dụng luôn ảnh dịch vụ (có thể thêm ảnh khác)
const GALLERY = [
  '../image/1.jpg',
  '../image/2.jpg',
  '../image/3.jpg',
  '../image/kh1.jpg',
  '../image/kh2.jpg',
  '../image/kh3.jpg'
];

// ===== RENDER TABS + NỘI DUNG =====
function renderServices(activeId = SERVICES[0].id){
  const pills = document.getElementById('svcPills');
  const content = document.getElementById('svcContent');

  pills.innerHTML = '';
  SERVICES.forEach(s=>{
    const btn = document.createElement('button');
    btn.className = 'pill' + (s.id === activeId ? ' active' : '');
    btn.textContent = s.title;
    btn.onclick = ()=> renderServices(s.id);
    pills.appendChild(btn);
  });

  const svc = SERVICES.find(x=>x.id===activeId);
  content.innerHTML = `
    <div class="svc-card">
      <h3>${svc.title}</h3>
      <p>${svc.desc}</p>
      <a class="btn-apt" href="../booking/auth.html" style="display:inline-block;margin-top:10px">Đặt hẹn tư vấn</a>
    </div>
    <img class="svc-img" src="${svc.img}" alt="${svc.title}">
  `;
}

// ===== COUNTERS (IntersectionObserver + rAF) =====
function formatCompact(n){
  return Intl.NumberFormat('vi-VN', {notation:'compact', maximumFractionDigits:1}).format(n);
}
function renderStats(){
  const wrap = document.querySelector('.stat-grid');
  wrap.innerHTML = STATS.map((s,i)=>`
    <div class="stat">
      <div class="num" data-target="${s.value}" data-suffix="${s.suffix||''}">0</div>
      <div class="label">${s.label}</div>
    </div>
  `).join('');

  const io = new IntersectionObserver((entries)=>{
    entries.forEach(entry=>{
      if(entry.isIntersecting){
        animateNums(entry.target.querySelectorAll('.num'));
        io.unobserve(entry.target);
      }
    });
  }, {threshold:.35});
  io.observe(document.getElementById('stats'));
}

function animateNums(nodes){
  nodes.forEach(numEl=>{
    const target = +numEl.dataset.target;
    const suffix = numEl.dataset.suffix || '';
    const duration = 1600;
    const t0 = performance.now();
    function tick(now){
      const p = Math.min(1, (now - t0)/duration);
      const val = Math.floor(target * p);
      // Nếu là % thì không compact
      const text = suffix === '%' ? val + suffix : `${formatCompact(val)}${suffix}`;
      numEl.textContent = text;
      if(p < 1) requestAnimationFrame(tick);
      else numEl.textContent = (suffix === '%') ? `${target}${suffix}` : `${formatCompact(target)}${suffix}`;
    }
    requestAnimationFrame(tick);
  });
}

// ===== BRAND MARQUEE (liên tục phải → trái) =====
function renderBrands(){
  const track = document.getElementById('brandTrack');
  function imgTag(src){ return `<img class="brand" src="${src}" alt="brand">`; }
  track.innerHTML = BRANDS.map(imgTag).join('');

  // nhân đôi để cuộn vô hạn
  track.innerHTML += BRANDS.map(imgTag).join('');

  // tính tốc độ theo chiều rộng (mượt trên mọi màn)
  let start = null;
  const speed = 60; // px/s
  const step = (ts)=>{
    if(!start) start = ts;
    const elapsed = ts - start;
    const dist = (elapsed/1000) * speed;
    track.style.transform = `translateX(${-dist % (track.scrollWidth/2)}px)`;
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

// ===== GALLERY =====
function renderGallery(){
  const grid = document.getElementById('galleryGrid');
  grid.innerHTML = GALLERY.map(src=>`<img src="${src}" alt="">`).join('');
}

// ===== INIT =====
document.addEventListener('DOMContentLoaded', ()=>{
  renderServices();
  renderStats();
  renderBrands();
  renderGallery();
});
