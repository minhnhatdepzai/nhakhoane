// ========== Guard: cần đăng nhập ==========
const TOKEN_KEY = 'nk_token';
const token = JSON.parse(localStorage.getItem(TOKEN_KEY) || 'null');
if(!token){ location.href = 'auth.html'; }
document.getElementById('userName').textContent = token?.name || 'Khách';

// ========== State + Data ==========
const state = { step:1, service:null, format:null, city:null, branch:null, date:null };

const services = [
  { id:'implant', title:'Cấy ghép Implant', desc:'Phục hồi răng đã mất, an toàn - chính xác.' },
  { id:'ortho',   title:'Niềng răng - Chỉnh nha', desc:'Định vị chuẩn, tối ưu thẩm mỹ khuôn mặt.' },
  { id:'veneer',  title:'Bọc răng sứ / Veneer', desc:'Cải thiện màu sắc, hình thể răng.' },
  { id:'whiten',  title:'Tẩy trắng răng', desc:'Sáng màu nhanh, ít ê buốt.' }
];
const formats = [
  { id:'clinic', title:'Khám tại phòng', desc:'Khám và tư vấn trực tiếp cùng bác sĩ.' },
  { id:'xray',   title:'Khám + Chụp X-quang', desc:'Đánh giá chi tiết để lên phác đồ điều trị.' },
  { id:'online', title:'Tư vấn trực tuyến', desc:'Kết nối video, giải đáp nhanh.' },
  { id:'follow', title:'Tái khám', desc:'Dành cho khách hàng đã điều trị.' }
];

const branches = {
  "Hà Nội": ["Kim – Ba Đình", "Kim – Hoàng Mai", "Kim – Cầu Giấy"],
  "TP.HCM": ["Kim – Quận 1", "Kim – Quận 7", "Kim – Bình Thạnh"],
  "Biên Hòa": ["Kim – Đồng Khởi"],
  "Bình Dương": ["Kim – Thủ Dầu Một"]
};

// ========== Helpers ==========
const $ = (s, r=document)=>r.querySelector(s);
const $$ = (s, r=document)=>[...r.querySelectorAll(s)];
const leftTitle = $('#lrTitle'), leftDesc = $('#lrDesc'), leftStep = $('#lrStep'), leftBar = $('#lrBar');
const summary = {
  service: $('#sumService'),
  format: $('#sumFormat'),
  branch: $('#sumBranch'),
  date: $('#sumDate')
};

function goto(step){
  state.step = step;
  $$('.panel').forEach(p=> p.hidden = p.dataset.step != step);
  leftStep.textContent = step <=4 ? step : 4;
  leftBar.style.width = (Math.min(step,4) / 4 * 100) + '%';

  if(step===1){
    leftTitle.textContent = 'Chọn dịch vụ nha khoa';
    leftDesc.textContent  = 'Hãy chọn loại dịch vụ bạn cần trước khi đặt lịch.';
  }else if(step===2){
    leftTitle.textContent = 'Chọn hình thức khám';
    leftDesc.textContent  = 'Khám tại phòng, có chụp X-quang, hoặc tư vấn trực tuyến.';
  }else if(step===3){
    leftTitle.textContent = 'Chọn chi nhánh';
    leftDesc.textContent  = 'Chọn Tỉnh/Thành và cơ sở Nha Khoa Kim gần bạn.';
  }else if(step===4){
    leftTitle.textContent = 'Chọn ngày khám';
    leftDesc.textContent  = 'Bạn có thể tìm lịch trong 6 tháng tới.';
  }else{
    leftTitle.textContent = 'Chọn khung giờ khám';
    leftDesc.textContent  = 'Danh sách khung giờ trống ở chi nhánh đã chọn.';
  }
}

function updateSummary(){
  summary.service.textContent = state.service?.title || 'Dịch vụ';
  summary.format.textContent  = state.format?.title  || 'Hình thức';
  const br = state.branch ? `${state.branch}, ${state.city}` : 'Chi nhánh';
  summary.branch.textContent  = br;
  summary.date.textContent    = state.date ? state.date.toLocaleDateString('vi-VN') : 'Ngày';
}

// ========== Step 1: service ==========
function renderServices(){
  const wrap = $('#serviceList'); wrap.innerHTML='';
  services.forEach(s=>{
    const card = document.createElement('div');
    card.className = 'card-opt';
    card.innerHTML = `<div class="title">${s.title}</div><div class="desc">${s.desc}</div>`;
    card.onclick = ()=>{ state.service = s; updateSummary(); goto(2); };
    wrap.appendChild(card);
  });
}

// ========== Step 2: format ==========
function renderFormats(){
  const wrap = $('#formatList'); wrap.innerHTML='';
  formats.forEach(f=>{
    const card = document.createElement('div');
    card.className = 'card-opt';
    card.innerHTML = `<div class="title">${f.title}</div><div class="desc">${f.desc}</div>`;
    card.onclick = ()=>{ state.format = f; updateSummary(); goto(3); };
    wrap.appendChild(card);
  });
}

// ========== Step 3: branch ==========
function renderBranches(){
  const citySel = $('#citySel'), branchSel = $('#branchSel');
  citySel.innerHTML = `<option value="" disabled selected>Chọn Tỉnh/Thành</option>` + 
    Object.keys(branches).map(c=>`<option>${c}</option>`).join('');
  branchSel.innerHTML = `<option value="" disabled selected>Chọn chi nhánh</option>`;

  citySel.onchange = ()=>{
    const list = branches[citySel.value] || [];
    branchSel.innerHTML = `<option value="" disabled selected>Chọn chi nhánh</option>` + 
      list.map(b=>`<option>${b}</option>`).join('');
  };
  $('#toStep4').onclick = ()=>{
    const city = citySel.value; const br = branchSel.value;
    if(!city || !br){ alert('Vui lòng chọn đủ Tỉnh/Thành và Chi nhánh.'); return; }
    state.city = city; state.branch = br; updateSummary(); goto(4);
    renderCalendar(); // chuẩn bị lịch
  };
}

// ========== Step 4: calendar (2 tháng) ==========
function renderCalendar(){
  const wrap = $('#calendarWrap'); wrap.innerHTML='';
  const now = new Date();
  [0,1].forEach(off=>{
    const d = new Date(now.getFullYear(), now.getMonth()+off, 1);
    wrap.appendChild(buildMonth(d));
  });
  $('#findSessions').onclick = ()=>{
    if(!state.date){ alert('Hãy chọn ngày khám.'); return; }
    goto(5); renderSessions();
  };
}
function buildMonth(firstOfMonth){
  const cal = document.createElement('div');
  cal.className = 'cal';
  const monthName = firstOfMonth.toLocaleString('vi-VN', { month:'long', year:'numeric' });
  cal.innerHTML = `<h3>${monthName}</h3>
    <div class="cal-grid">
      ${['T2','T3','T4','T5','T6','T7','CN'].map(d=>`<div class="day muted">${d}</div>`).join('')}
    </div>`;
  const grid = document.createElement('div'); grid.className = 'cal-grid';

  const startDay = (firstOfMonth.getDay()+6)%7; // Mon=0
  const daysInMonth = new Date(firstOfMonth.getFullYear(), firstOfMonth.getMonth()+1, 0).getDate();

  // leading blanks
  for(let i=0;i<startDay;i++){
    const m = document.createElement('div'); m.className='day muted'; m.textContent=''; grid.appendChild(m);
  }
  for(let d=1; d<=daysInMonth; d++){
    const btn = document.createElement('button');
    btn.type='button'; btn.className='day'; btn.textContent=d;
    const date = new Date(firstOfMonth.getFullYear(), firstOfMonth.getMonth(), d);
    btn.onclick = ()=>{
      $$('.day.sel').forEach(x=>x.classList.remove('sel'));
      btn.classList.add('sel'); state.date = date; updateSummary();
    };
    grid.appendChild(btn);
  }
  cal.appendChild(grid);
  return cal;
}

// ========== Step 5: sessions ==========
function renderSessions(){
  const list = $('#sessionList'); list.innerHTML='';
  // demo tạo 5 khung giờ
  const times = ['08:00','09:30','10:30','13:30','15:00'];
  const priceBase = { implant:4664000, ortho:3200000, veneer:2800000, whiten:1200000 };
  const base = priceBase[state.service.id] || 500000;

  times.forEach((t,i)=>{
    const row = document.createElement('div');
    row.className='session-card';
    row.innerHTML = `
      <div class="timebox">${t}</div>
      <div>
        <div><strong>${state.service.title}</strong> • ${state.branch}, ${state.city}</div>
        <div class="desc">Ngày ${state.date.toLocaleDateString('vi-VN')} •
          <span class="badge-ok">Còn chỗ</span> • Phí dự kiến: VND ${(base + i*120000).toLocaleString('vi-VN')}
        </div>
      </div>
      <button class="btn-ghost">Chọn và tiếp tục</button>
    `;
    row.querySelector('button').onclick = ()=>{
      alert('Giữ chỗ thành công!\nChúng tôi sẽ liên hệ xác nhận.');
      location.href = '../index.html';
    };
    list.appendChild(row);
  });
}

// ========== Navigation ==========
$('#backStep').onclick = ()=>{
  if(state.step<=1){ history.back(); return; }
  goto(Math.max(1, state.step-1));
};
$('#editAll').onclick = ()=> goto(1);

// Init
function init(){
  updateSummary();
  renderServices();
  renderFormats();
  renderBranches();
  goto(1);
}
init();
