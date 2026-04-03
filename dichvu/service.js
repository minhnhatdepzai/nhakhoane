// ===== DỮ LIỆU =====
const SERVICES = [
  {
    id: 'general',
    title: 'Khám & tư vấn tổng quát',
    desc: 'Khám răng, nướu, khớp thái dương hàm, chụp hình trong miệng và lên phác đồ điều trị chi tiết.',
    img: '../image/1.jpg',
    price: 'Miễn phí – 100.000 đ'
  },
  {
    id: 'scaling',
    title: 'Lấy cao răng & đánh bóng',
    desc: 'Làm sạch cao răng, mảng bám bằng sóng siêu âm, hạn chế viêm nướu và hôi miệng.',
    img: '../image/kh1.jpg',
    price: 'Từ 250.000 đ / 2 hàm'
  },
  {
    id: 'filling',
    title: 'Trám răng sâu thẩm mỹ',
    desc: 'Điều trị sâu răng và phục hồi mô răng bằng vật liệu composite màu giống răng thật.',
    img: '../image/2.jpg',
    price: 'Từ 300.000 – 600.000 đ / răng'
  },
  {
    id: 'root',
    title: 'Điều trị tủy răng',
    desc: 'Lấy sạch tủy viêm, tạo hình & trám bít ống tủy, giúp bảo tồn răng thật tối đa.',
    img: '../image/3.jpg',
    price: 'Từ 800.000 – 2.000.000 đ / răng'
  },
  {
    id: 'wisdom',
    title: 'Nhổ răng khôn an toàn',
    desc: 'Nhổ răng khôn mọc lệch, mọc ngầm với kỹ thuật ít xâm lấn, hạn chế sưng đau.',
    img: '../image/kh2.jpg',
    price: 'Từ 1.000.000 – 3.000.000 đ / răng'
  },
  {
    id: 'kids',
    title: 'Chăm sóc răng trẻ em',
    desc: 'Khám – làm sạch – trám bít hố rãnh, hướng dẫn bé chải răng đúng cách trong không gian thân thiện.',
    img: '../image/kh3.jpg',
    price: 'Từ 300.000 – 800.000 đ'
  },
  {
    id: 'combo-clean',
    title: 'Combo cạo vôi + tẩy trắng',
    desc: 'Kết hợp lấy cao răng và tẩy trắng tại phòng khám, giúp răng sạch và sáng rõ rệt.',
    img: '../image/kh4.jpg',
    price: 'Từ 1.500.000 – 2.500.000 đ'
  },
  {
    id: 'whiten',
    title: 'Tẩy trắng răng',
    desc: 'Công nghệ tẩy trắng an toàn, giảm ê buốt, trắng sáng nhanh chỉ trong 45–60 phút.',
    img: '../image/kh1.jpg',
    price: 'Từ 1.000.000 đ / liệu trình'
  },
  {
    id: 'veneer',
    title: 'Bọc sứ / Veneer',
    desc: 'Thay đổi màu sắc & hình thể răng, che khuyết điểm, bảo tồn mô răng tối đa.',
    img: '../image/3.jpg',
    price: 'Từ 3.000.000 – 7.000.000 đ / răng'
  },
  {
    id: 'ortho',
    title: 'Niềng răng – Chỉnh nha',
    desc: 'Điều chỉnh khớp cắn và thẩm mỹ khuôn mặt bằng mắc cài kim loại / sứ, lộ trình rõ ràng.',
    img: '../image/2.jpg',
    price: 'Từ 25.000.000 – 45.000.000 đ / ca'
  },
  {
    id: 'clear-aligner',
    title: 'Niềng răng trong suốt',
    desc: 'Chỉnh nha bằng khay trong suốt, tháo lắp dễ, phù hợp người đi làm và giao tiếp nhiều.',
    img: '../image/1.jpg',
    price: 'Từ 55.000.000 – 90.000.000 đ / ca'
  },
  {
    id: 'implant',
    title: 'Cấy ghép Implant',
    desc: 'Phục hồi răng đã mất với trụ Titanium chuẩn quốc tế, tích hợp xương tối ưu, ăn nhai như răng thật.',
    img: '../image/1.jpg',
    price: 'Từ 16.000.000 – 25.000.000 đ / răng'
  }
];

const STATS = [
  { label: 'Ca điều trị', value: 69000, suffix: '+' },
  { label: 'Khách hàng hài lòng', value: 98, suffix: '%'},
  { label: 'Bác sĩ & phụ tá', value: 486, suffix: '+' },
  { label: 'Chi nhánh toàn quốc', value: 32, suffix: '+' },
];

// logo quay vòng vòng nè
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

// thư viện dịch vụ
const GALLERY = [
  '../image/1.jpg',
  '../image/2.jpg',
  '../image/3.jpg',
  '../image/kh1.jpg',
  '../image/kh2.jpg',
  '../image/kh3.jpg'
];

// service
function renderServices(activeId = SERVICES[0].id){  //mặc định đầu tiên
  const pills = document.getElementById('svcPills');  //nơi chứa các nút dịch vụ(tab)
  const content = document.getElementById('svcContent'); //nội dung+ảnh

  pills.innerHTML = '';
  SERVICES.forEach(s=>{
    const btn = document.createElement('button');
    btn.className = 'pill' + (s.id === activeId ? ' active' : '');  //nếu nút nào được chọn thì thêm active
    btn.textContent = s.title;
    btn.onclick = ()=> renderServices(s.id);
    pills.appendChild(btn);
  });

  const svc = SERVICES.find(x=>x.id===activeId);
  content.innerHTML = `
    <div class="svc-card">
      <span class="svc-chip">Dịch vụ nổi bật</span>
      <h3>${svc.title}</h3>
      <p>${svc.desc}</p>
      ${svc.price ? `<p class="svc-price">Giá từ: <strong>${svc.price}</strong></p>` : ''}
      <a class="btn-apt glow" href="../booking/auth.html" style="display:inline-block;margin-top:10px">Đặt hẹn tư vấn</a>
    </div>
    <div class="svc-img-wrap">
      <img class="svc-img" src="${svc.img}" alt="${svc.title}">
    </div>
  `;
}

// hàm hiệu ứng tăng số
function formatCompact(n){
  return Intl.NumberFormat('vi-VN', {notation:'compact', maximumFractionDigits:1}).format(n); //hàm rút gon vd 10000 thành 1N
}
function renderStats(){ //Tạo 4 ô thống kê
  const wrap = document.querySelector('.stat-grid');
  wrap.innerHTML = STATS.map((s,i)=>`
    <div class="stat">
      <div class="num" data-target="${s.value}" data-suffix="${s.suffix||''}">0</div>
      <div class="label">${s.label}</div>
    </div>
  `).join('');

  const io = new IntersectionObserver((entries)=>{  //khi người dùng cuộn xuống phần tống kê số liệu sẽ chạy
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
    const duration = 1600;                 //thời gian chạy hiệu ứng
    const t0 = performance.now();
    function tick(now){              //mỗi khung tăng lên 1 chút
      const p = Math.min(1, (now - t0)/duration);
      const val = Math.floor(target * p);
      // Nếu là % thì không compact
      const text = suffix === '%' ? val + suffix : `${formatCompact(val)}${suffix}`;
      numEl.textContent = text;
      if(p < 1) requestAnimationFrame(tick);
      else numEl.textContent = (suffix === '%') ? `${target}${suffix}` : `${formatCompact(target)}${suffix}`;
    }
    requestAnimationFrame(tick); //chạy mượt theo tốc độ khung hình
  });
}

// hàm chạy logo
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
    if(!start) start = ts;   //Lần đầu chạy, start vẫn là null, nên gán start = ts
    //tính time trôi qua
    const elapsed = ts - start;
    const dist = (elapsed/1000) * speed;
    //Di chuyển dải logo sang trái
    track.style.transform = `translateX(${-dist % (track.scrollWidth/2)}px)`; //translateX là dịch chuyển theo trục ngang X
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

// Thư viện dịch vụ
function renderGallery(){
  const grid = document.getElementById('galleryGrid');
  grid.innerHTML = GALLERY.map(src=>`<img src="${src}" alt="">`).join('');
}

// INIT
document.addEventListener('DOMContentLoaded', ()=>{
  renderServices();
  renderStats();
  renderBrands();
  renderGallery();
});
