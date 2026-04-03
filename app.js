// banner
const sliderImages = [
  {src: "image/1.jpg", alt: "Trồng răng Implant"},
  {src: "image/2.jpg", alt: "Niềng răng thẩm mỹ"},
  {src: "image/3.jpg", alt: "Chăm sóc định kỳ"}
];


// tin tức
const newsData = [
  {
    id: 1,
    title: "An toàn trên ghế nha khoa – An tâm trên mọi chặng đường",
    date: "2025-09-24",
    img: "image/kh1.jpg",
    href: "#"
  },
  {
    id: 2,
    title: "Nha Khoa Kim – Y tế tư nhân Việt Nam",
    date: "2025-09-11",
    img: "image/kh2.jpg",
    href: "#"
  },
  {
    id: 3,
    title: "Chương trình khuyến mãi “Vòng quay may mắn”",
    date: "2025-09-03",
    img: "image/kh3.jpg",
    href: "#"
  },
  {
    id: 4,
    title: "Tri ân 15% dịch vụ Niềng răng mắc cài",
    date: "2025-06-30",
    img: "image/kh4.jpg",
    href: "#"
  },
  {
    id: 5,
    title: "Tri ân 15% dịch vụ Niềng răng Invisalign",
    date: "2025-06-30",
    img: "image/1.jpg",
    href: "#"
  }
];


// sự khác biệt
const differences = [
  {
    img: "image/diff-1.jpg",
    title: "Đừng để lây nhiễm chéo",
    desc: "Tuân thủ tiệt khuẩn một chiều, kiểm soát vô trùng nghiêm ngặt."
  },
  {
    img: "image/diff-2.jpg",
    title: "Đối tác toàn cầu",
    desc: "Hợp tác học thuật với các tổ chức uy tín quốc tế."
  },
  {
    img: "image/diff-3.jpg",
    title: "Bác sĩ chứng chỉ hành nghề",
    desc: "Đội ngũ chuyên môn giàu kinh nghiệm, quy trình tiêu chuẩn."
  }
];

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

// 
const sliderEl = $("#slider");// chỗ hiển thị các banner
let slideIndex = 0, timer = 3000;

// Tạo thẻ html ảnh gắn lên web (ở đây là banner)
function renderSlides(){
  sliderImages.forEach((item, i) => {   // duyệt qua từng item trong banner 
    const wrap = document.createElement("div");  //Tạo ra 1 hộp divtrong html
    wrap.className = "slide" + (i === 0 ? " active" : "");
    const img = document.createElement("img");
    img.src = item.src; img.alt = item.alt; img.loading = "lazy"; img.className = "zoom";// gắn đường dẫn, mô tả tải ảnh cần thiết và phóng to ảnh
    wrap.appendChild(img);
    sliderEl.appendChild(wrap); // đưa wrap vào slider trong web
  });
}

// hàm di chuyển ảnh trong banner
function go(n){
  const slides = $$(".slide", sliderEl); // lấy danh sách ảnh
  slideIndex = (n + slides.length) % slides.length;  //n là stt mik muốn chuyển đến, nếu đang ở ảnh cuối thì quay lại đầu và ngược lại
  slides.forEach((s,i)=> s.classList.toggle("active", i === slideIndex)); //bật active nếu bằng slideindex, còn lại ẩn
}
function next(){ go(slideIndex + 1); }
function prev(){ go(slideIndex - 1); }

function startAuto(){ stopAuto(); timer = setInterval(next, 15000); } // 15s
function stopAuto(){ if(timer){ clearInterval(timer); timer = null; } }
function resetAuto(){ startAuto(); }

// Buttons
$("#next").addEventListener("click", () => { next(); resetAuto(); });
$("#prev").addEventListener("click", () => { prev(); resetAuto(); });

// dùng keyboads để control buttons
window.addEventListener("keydown", e=>{
  if(e.key === "ArrowRight"){ next(); resetAuto(); }
  else if(e.key === "ArrowLeft"){ prev(); resetAuto(); }
});

// Sự khác biệt   
function renderDifferences(){
  const list = $("#diffList");
  differences.forEach(d => {
    const card = document.createElement("article");
    card.className = "card";
    card.innerHTML = `
      <img class="zoom" src="${d.img}" alt="${d.title}" loading="lazy">
      <div class="card-body">
        <h3>${d.title}</h3>
        <p>${d.desc}</p>
      </div>
    `;
    list.appendChild(card);
  });
}


function fmtDate(iso){ return new Date(iso).toLocaleDateString('vi-VN'); }// đổi ngày tháng theo chuẩn việt từ y-m-d thành d-m-y

function renderNews(){
  if(!newsData?.length) return;   //nếu danh sách trống thì không làm gì cả, ? để tránh lỗi không tồn tại biến

  // Tin tức
  const main = newsData[0];
  const mainHtml = `
    <a href="${main.href}">
      <div class="cover">
        <img class="zoom" src="${main.img}" alt="${main.title}" loading="lazy">
      </div>
      <div class="body">
        <h3 class="title">${main.title}</h3>
        <div class="news-date">${fmtDate(main.date)}</div>
      </div>
    </a>`;
  document.getElementById('newsMain').innerHTML = mainHtml;

  // Danh sách bên phải (các phần tử còn lại)
  const sideWrap = document.getElementById('newsList');
  sideWrap.innerHTML = '';   //xóa hết nội dung cũ trong newlist nếu có
  newsData.slice(1).forEach(n=>{     //slice(1) là bỏ qua phần tử đầu tiên 0 vì nó đã hiện bên trái
    const item = document.createElement('a');
    item.href = n.href;
    item.className = 'news-item';
    item.innerHTML = `
      <img class="zoom" src="${n.img}" alt="${n.title}" loading="lazy">
      <div class="meta">
        <h4>${n.title}</h4>
        <div class="news-date">${fmtDate(n.date)}</div>
      </div>`;
    sideWrap.appendChild(item);
  });
}


// ===== Music Autoplay (fallback nếu bị chặn) =====
const audio = $("#bgm");
const musicBtn = $("#musicToggle");

async function tryPlay(){
  try {
    await audio.play();
    musicBtn.textContent = "🔈 Tắt nhạc";
    musicBtn.classList.add("active");
  } catch (err) {
    // bị chặn bởi trình duyệt -> yêu cầu thao tác người dùng
    musicBtn.textContent = "🔊 Bật nhạc";
    musicBtn.classList.remove("active");
  }
}

musicBtn.addEventListener("click", async ()=>{
  if(audio.paused){ await tryPlay(); }
  else { audio.pause(); musicBtn.textContent = "🔊 Bật nhạc"; musicBtn.classList.remove("active"); }
});

// Thử phát khi tải trang (một số trình duyệt vẫn cho phép)
document.addEventListener("DOMContentLoaded", async ()=>{
  renderSlides();
  renderDifferences();
  renderNews();
  startAuto();
  tryPlay();
});

// Nếu bị chặn, phát khi có tương tác đầu tiên
["click","touchstart","keydown"].forEach(ev=>{
  window.addEventListener(ev, function once(){
    tryPlay();
    window.removeEventListener(ev, once, {capture:false});
  }, {capture:false, once:true});
});
