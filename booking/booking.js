// booking.js
'use strict';

/* ========== API BACKEND & TOKEN ========== */
const API_BASE = 'http://127.0.0.1:5000';
const TOKEN_KEY = 'nk_token';

function getToken() {
  try {
    return JSON.parse(localStorage.getItem(TOKEN_KEY)) || null;
  } catch {
    return null;
  }
}

async function apiPost(path, payload) {
  const res = await fetch(API_BASE + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload || {})
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.ok === false) {
    throw new Error(data.message || 'Lỗi ' + res.status);
  }
  return data;
}

/* ========== DỮ LIỆU GIẢ LẬP ========== */

// Dịch vụ
const SERVICES = [
  {
    id: 'kham-tong-quat',
    name: 'Khám & tư vấn tổng quát',
    desc: 'Khám răng, nướu, chụp hình trong miệng và tư vấn phác đồ điều trị.',
    badge: 'Phổ biến',
    duration: '20–30 phút',
    baseFee: 150000
  },
  {
    id: 'lay-cao-rang',
    name: 'Lấy cao răng + đánh bóng',
    desc: 'Làm sạch cao răng, mảng bám bằng sóng siêu âm, hạn chế viêm nướu.',
    badge: 'Đề xuất',
    duration: '30–40 phút',
    baseFee: 250000
  },
  {
    id: 'tram-rang',
    name: 'Trám răng sâu thẩm mỹ',
    desc: 'Điều trị sâu răng và trám phục hồi bằng Composite màu giống răng thật.',
    badge: 'Thẩm mỹ',
    duration: '40–60 phút',
    baseFee: 400000
  },
  {
    id: 'tay-trang',
    name: 'Tẩy trắng răng',
    desc: 'Công nghệ tẩy trắng giảm ê buốt, trắng sáng rõ rệt sau 45–60 phút.',
    badge: 'Ưa chuộng',
    duration: '45–60 phút',
    baseFee: 1000000
  },
  {
    id: 'nieng-rang',
    name: 'Niềng răng – Chỉnh nha',
    desc: 'Điều chỉnh khớp cắn, cải thiện thẩm mỹ khuôn mặt (mắc cài/khay trong suốt).',
    badge: 'Lộ trình dài',
    duration: 'Đánh giá 30–45 phút',
    baseFee: 300000
  },
  {
    id: 'implant',
    name: 'Cấy ghép Implant',
    desc: 'Phục hồi răng đã mất bằng trụ Titanium, ăn nhai chắc chắn như răng thật.',
    badge: 'Cao cấp',
    duration: '40–60 phút/Implant (khám)',
    baseFee: 500000
  }
];

// Hình thức khám
const FORMATS = [
  {
    id: 'offline',
    name: 'Khám trực tiếp tại phòng khám',
    desc: 'Đến trực tiếp tại chi nhánh, bác sĩ khám và điều trị tại chỗ.',
    tag: 'Khuyên dùng',
    extra: 'Theo dõi sát sao, phù hợp điều trị.'
  },
  {
    id: 'online',
    name: 'Tư vấn online (Video/Chat)',
    desc: 'Trao đổi với bác sĩ qua video hoặc chat, phù hợp tư vấn trước điều trị.',
    tag: 'Tiện lợi',
    extra: 'Không thay thế hoàn toàn khám trực tiếp.'
  },
  {
    id: 'emergency',
    name: 'Ưu tiên trường hợp đau nhức/cấp cứu',
    desc: 'Ưu tiên slot trống sớm nhất cho trường hợp đau nhức nhiều, chảy máu, sưng…',
    tag: 'Ưu tiên',
    extra: 'Hạn chế thời gian chờ.'
  }
];

// Thành phố & chi nhánh
const CITIES = [
  {
    id: 'hcm',
    name: 'Hồ Chí Minh',
    branches: [
      'Nha Khoa Nhật - Quận 1 (Nguyễn Thị Minh Khai)',
      'Nha Khoa Nhật - Quận 3 (CMT8)',
      'Nha Khoa Nhật - Thủ Đức (Kha Vạn Cân)'
    ]
  },
  {
    id: 'hn',
    name: 'Hà Nội',
    branches: [
      'Nha Khoa Nhật - Cầu Giấy',
      'Nha Khoa Nhật - Hai Bà Trưng'
    ]
  },
  {
    id: 'dn',
    name: 'Đà Nẵng',
    branches: [
      'Nha Khoa Nhật - Hải Châu',
      'Nha Khoa Nhật - Sơn Trà'
    ]
  }
];

const TOTAL_STEPS = 5;

/* ========== STATE ========== */

const STATE_KEY = 'nk_booking_state';

let state = {
  step: 1,
  serviceId: null,
  formatId: null,
  cityId: null,
  branch: null,
  date: null,       // 'YYYY-MM-DD'
  sessionId: null,
  name: null
};

function loadState() {
  try {
    const raw = localStorage.getItem(STATE_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw);
    state = { ...state, ...saved };
  } catch (e) {
    console.warn('Cannot load booking state', e);
  }
}

function saveState() {
  localStorage.setItem(STATE_KEY, JSON.stringify(state));
}

/* ========== CALENDAR CONSTANTS ========== */

const WEEK_SHORT = ['CN','T2','T3','T4','T5','T6','T7'];
const MONTH_NAMES = [
  'Tháng 1','Tháng 2','Tháng 3','Tháng 4','Tháng 5','Tháng 6',
  'Tháng 7','Tháng 8','Tháng 9','Tháng 10','Tháng 11','Tháng 12'
];

const today = new Date();
today.setHours(0, 0, 0, 0);

// tháng/năm đang hiển thị trên lịch
let calView = {
  year: today.getFullYear(),
  month: today.getMonth() // 0–11
};

/* ========== DOM ========== */

const panels = Array.from(document.querySelectorAll('.panel'));
const lrTitle = document.getElementById('lrTitle');
const lrDesc = document.getElementById('lrDesc');
const lrBar = document.getElementById('lrBar');
const lrStep = document.getElementById('lrStep');

const sumService = document.getElementById('sumService');
const sumFormat = document.getElementById('sumFormat');
const sumBranch = document.getElementById('sumBranch');
const sumDate = document.getElementById('sumDate');
const userNameEl = document.getElementById('userName');

const serviceList = document.getElementById('serviceList');
const formatList = document.getElementById('formatList');
const citySel = document.getElementById('citySel');
const branchSel = document.getElementById('branchSel');
const calendarWrap = document.getElementById('calendarWrap');
const sessionList = document.getElementById('sessionList');
const sortSel = document.getElementById('sortSel');

const backStepBtn = document.getElementById('backStep');
const editAllBtn = document.getElementById('editAll');
const toStep4Btn = document.getElementById('toStep4');
const findSessionsBtn = document.getElementById('findSessions');
const musicToggleBtn = document.getElementById('musicToggle');
const bgMusicEl = document.getElementById('bgMusic');

// Modal xác nhận
const confirmModal = document.getElementById('confirmModal');
const confirmText = document.getElementById('confirmText');
const confirmClose = document.getElementById('confirmClose');
const confirmOk = document.getElementById('confirmOk');

let currentSessions = [];

/* ========== HELPER ========== */

function smoothScrollTop() {
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function formatDateLabel(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  const weekday = ['CN','Th 2','Th 3','Th 4','Th 5','Th 6','Th 7'][d.getDay()];
  const dd = String(d.getDate()).padStart(2,'0');
  const mm = String(d.getMonth()+1).padStart(2,'0');
  return `${weekday}, ${dd}/${mm}`;
}

/* ========== RENDER SUMMARY & LEFT RAIL ========== */

function updateSummary() {
  const service = SERVICES.find(s => s.id === state.serviceId);
  const format = FORMATS.find(f => f.id === state.formatId);
  const city = CITIES.find(c => c.id === state.cityId);

  sumService.textContent = service ? service.name : 'Chưa chọn dịch vụ';
  sumFormat.textContent = format ? format.name : 'Chưa chọn hình thức';
  sumBranch.textContent = state.branch
    ? state.branch
    : 'Chưa chọn chi nhánh';
  sumDate.textContent = state.date
    ? formatDateLabel(state.date)
    : 'Chưa chọn ngày';

  if (state.name) {
    userNameEl.textContent = state.name;
  } else {
    userNameEl.textContent = 'Khách';
  }
}

function updateLeftRail() {
  const step = state.step;
  lrStep.textContent = step;
  const pct = (step - 1) / (TOTAL_STEPS - 1);
  lrBar.style.width = `${pct*100}%`;

  if (step === 1) {
    lrTitle.textContent = 'Chọn dịch vụ nha khoa';
    lrDesc.textContent = 'Hãy chọn loại dịch vụ bạn cần, hệ thống sẽ gợi ý chi phí & thời gian phù hợp.';
  } else if (step === 2) {
    lrTitle.textContent = 'Chọn hình thức khám';
    lrDesc.textContent = 'Bạn có thể khám trực tiếp, tư vấn online hoặc ưu tiên cấp cứu.';
  } else if (step === 3) {
    lrTitle.textContent = 'Chọn chi nhánh';
    lrDesc.textContent = 'Chọn thành phố, chi nhánh thuận tiện nhất cho việc di chuyển.';
  } else if (step === 4) {
    lrTitle.textContent = 'Chọn ngày khám';
    lrDesc.textContent = 'Hệ thống mở lịch nhiều ngày trong tương lai, có gợi ý ngày ít đông.';
  } else {
    lrTitle.textContent = 'Chọn khung giờ & bác sĩ';
    lrDesc.textContent = 'So sánh thời gian, chi phí, mức độ đông để chọn khung giờ phù hợp nhất.';
  }
}

/* ========== NAV BƯỚC ========== */

function showStep(step) {
  state.step = step;
  panels.forEach(p => {
    const s = Number(p.dataset.step);
    p.hidden = s !== step;
    p.classList.remove('panel-active');
    if (s === step) {
      requestAnimationFrame(() => p.classList.add('panel-active'));
    }
  });
  updateLeftRail();
  updateSummary();
  saveState();
  smoothScrollTop();
}

/* ========== RENDER STEP 1 – DỊCH VỤ ========== */

function renderServices() {
  serviceList.innerHTML = SERVICES.map(s => {
    const active = s.id === state.serviceId ? ' active' : '';
    return `
      <article class="card-opt${active}" data-id="${s.id}">
        <div class="title-row">
          <div class="title">${s.name}</div>
          <span class="tag">${s.badge}</span>
        </div>
        <p class="desc">${s.desc}</p>
        <div class="meta">
          <span>Thời lượng dự kiến: <strong>${s.duration}</strong></span>
          <span>Phí khám từ <strong>${s.baseFee.toLocaleString('vi-VN')} đ</strong></span>
        </div>
      </article>
    `;
  }).join('');
}

serviceList.addEventListener('click', e => {
  const card = e.target.closest('.card-opt');
  if (!card) return;
  const id = card.dataset.id;
  state.serviceId = id;
  state.sessionId = null;
  saveState();
  renderServices();
  updateSummary();
  showStep(2);
});

/* ========== RENDER STEP 2 – HÌNH THỨC ========== */

function renderFormats() {
  formatList.innerHTML = FORMATS.map(f => {
    const active = f.id === state.formatId ? ' active' : '';
    return `
      <article class="card-opt${active}" data-id="${f.id}">
        <div class="title-row">
          <div class="title">${f.name}</div>
          <span class="tag">${f.tag}</span>
        </div>
        <p class="desc">${f.desc}</p>
        <div class="meta">
          <span>${f.extra}</span>
        </div>
      </article>
    `;
  }).join('');
}

formatList.addEventListener('click', e => {
  const card = e.target.closest('.card-opt');
  if (!card) return;
  const id = card.dataset.id;
  state.formatId = id;
  state.sessionId = null;
  saveState();
  renderFormats();
  updateSummary();
  showStep(3);
});

/* ========== RENDER STEP 3 – CHI NHÁNH ========== */

function renderCitiesAndBranches() {
  citySel.innerHTML = CITIES.map(c => `
    <option value="${c.id}">${c.name}</option>
  `).join('');

  if (state.cityId && CITIES.some(c => c.id === state.cityId)) {
    citySel.value = state.cityId;
  } else {
    state.cityId = CITIES[0].id;
    citySel.value = state.cityId;
  }

  updateBranchesForCity();
}

function updateBranchesForCity() {
  const city = CITIES.find(c => c.id === citySel.value);
  if (!city) return;
  branchSel.innerHTML = city.branches.map(b => `
    <option value="${b}">${b}</option>
  `).join('');

  if (state.branch && city.branches.includes(state.branch)) {
    branchSel.value = state.branch;
  } else {
    state.branch = city.branches[0];
    branchSel.value = state.branch;
  }
  saveState();
  updateSummary();
}

citySel.addEventListener('change', () => {
  state.cityId = citySel.value;
  state.branch = null;
  updateBranchesForCity();
});

branchSel.addEventListener('change', () => {
  state.branch = branchSel.value;
  saveState();
  updateSummary();
});

toStep4Btn.addEventListener('click', () => {
  if (!state.branch) {
    alert('Vui lòng chọn chi nhánh trước khi tiếp tục.');
    return;
  }
  showStep(4);
});

/* ========== RENDER STEP 4 – LỊCH (CALENDAR) ========== */

function changeMonth(delta) {
  calView.month += delta;
  if (calView.month < 0) {
    calView.month = 11;
    calView.year--;
  } else if (calView.month > 11) {
    calView.month = 0;
    calView.year++;
  }
  renderCalendar();
}

function renderCalendar() {
  const year = calView.year;
  const month = calView.month;

  const first = new Date(year, month, 1);
  const firstWeekday = first.getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  let cells = '';

  for (let i = 0; i < firstWeekday; i++) {
    cells += `<div class="day empty"></div>`;
  }

  for (let d = 1; d <= daysInMonth; d++) {
    const dateObj = new Date(year, month, d);
    dateObj.setHours(0, 0, 0, 0);
    const weekdayIdx = dateObj.getDay();
    const dateStr = dateObj.toISOString().slice(0, 10);

    const isSelected = state.date === dateStr;
    const isWeekend = weekdayIdx === 0 || weekdayIdx === 6;
    const isPast = dateObj < today;
    const isToday = dateObj.getTime() === today.getTime();

    const classes = ['day'];
    if (isWeekend) classes.push('muted-weekend');
    if (isSelected) classes.push('sel');
    if (isPast) classes.push('disabled');
    if (isToday) classes.push('today');

    let chip = '';
    if (isToday) chip = '<span class="chip chip-soft">Hôm nay</span>';
    else if (isWeekend) chip = '<span class="chip">Ít đông</span>';

    cells += `
      <button class="${classes.join(' ')}" data-date="${dateStr}" ${isPast ? 'disabled' : ''}>
        <div>${d}</div>
        <small>${WEEK_SHORT[weekdayIdx]}</small>
        ${chip}
      </button>
    `;
  }

  const minStr = today.toISOString().slice(0, 10);

  calendarWrap.innerHTML = `
    <div class="cal calendar-main">
      <div class="cal-header">
        <div class="cal-nav">
          <button type="button" id="calPrev" class="icon-btn sm">‹</button>
          <div class="cal-monthyear">${MONTH_NAMES[month]} ${year}</div>
          <button type="button" id="calNext" class="icon-btn sm">›</button>
        </div>
        <div class="cal-quick">
          <span>Chọn nhanh:</span>
          <input type="date" id="dateInput" min="${minStr}">
        </div>
      </div>

      <div class="cal-weekdays">
        ${WEEK_SHORT.map(w => `<div>${w}</div>`).join('')}
      </div>

      <div class="cal-grid">
        ${cells}
      </div>
    </div>

    <div class="cal cal-note">
      <h3>Gợi ý thông minh</h3>
      <p class="muted" style="font-size:14px">
        • Các ngày cuối tuần thường <strong>ít đông hơn</strong>, phù hợp tẩy trắng, chỉnh nha.<br>
        • Các slot buổi sáng có xu hướng ít chờ hơn buổi tối.<br>
        • Bạn có thể dùng phần này để trình bày “AI gợi ý khung giờ ít đông” trong slide bảo vệ.
      </p>
    </div>
  `;

  const dateInput = document.getElementById('dateInput');
  if (state.date) {
    dateInput.value = state.date;
  }
  dateInput.addEventListener('change', () => {
    if (!dateInput.value) return;
    state.date = dateInput.value;
    saveState();
    const d = new Date(state.date);
    d.setHours(0, 0, 0, 0);
    calView.year = d.getFullYear();
    calView.month = d.getMonth();
    renderCalendar();
    updateSummary();
  });

  document.getElementById('calPrev').onclick = () => changeMonth(-1);
  document.getElementById('calNext').onclick = () => changeMonth(1);
}

calendarWrap.addEventListener('click', e => {
  const btn = e.target.closest('.day');
  if (!btn || !btn.dataset.date) return;
  if (btn.classList.contains('disabled')) return;

  const dateStr = btn.dataset.date;
  state.date = dateStr;
  saveState();
  renderCalendar();
  updateSummary();
});

/* ========== STEP 5 – TẠO & RENDER LỊCH HẸN ========== */

function buildSessionsForSelected() {
  if (!state.date) return [];

  const baseService = SERVICES.find(s => s.id === state.serviceId);
  const baseFee = baseService ? baseService.baseFee : 300000;
  const times = ['09:00','10:30','14:00','15:30','19:00'];
  const doctors = [
    { name: 'BS. Nhật', rating: 4.9 },
    { name: 'BS. Lan', rating: 4.8 },
    { name: 'BS. Minh', rating: 4.7 }
  ];

  const levels = [
    { label: 'Rất thoải mái', tag: 'Ít đông', score: 1 },
    { label: 'Vừa phải', tag: 'Trung bình', score: 2 },
    { label: 'Đông', tag: 'Đông khách', score: 3 }
  ];

  const result = times.map((t, idx) => {
    const dIndex = idx % doctors.length;
    const lv = idx === 0 ? levels[0] : (idx === times.length-1 ? levels[2] : levels[1]);
    const delta = idx === 0 ? -50000 : (idx === times.length-1 ? +50000 : 0);
    return {
      id: `${state.date}-${t}`,
      time: t,
      date: state.date,
      doctor: doctors[dIndex].name,
      rating: doctors[dIndex].rating,
      level: lv,
      fee: baseFee + delta
    };
  });

  return result;
}

function renderSessions(list) {
  if (!list.length) {
    sessionList.innerHTML = `
      <div class="session-card">
        <div>Chưa có lịch vì bạn chưa chọn ngày.</div>
      </div>
    `;
    return;
  }

  const sortVal = sortSel.value;
  const arr = [...list];
  if (sortVal === 'time') {
    arr.sort((a,b) => a.time.localeCompare(b.time));
  } else {
    arr.sort((a,b) => a.fee - b.fee);
  }

  sessionList.innerHTML = arr.map(s => {
    const selected = s.id === state.sessionId ? ' session-selected' : '';
    return `
      <article class="session-card${selected}" data-id="${s.id}">
        <div class="timebox">
          ${s.time}
          <div class="sm-muted">${formatDateLabel(s.date)}</div>
        </div>
        <div>
          <div><strong>${s.doctor}</strong> • ⭐ ${s.rating.toFixed(1)}</div>
          <div class="sm-muted">
            Mức độ: <strong>${s.level.label}</strong> – ${s.level.tag}
          </div>
          <div class="sm-muted">
            Ước tính phí: <strong>${s.fee.toLocaleString('vi-VN')} đ</strong>
          </div>
        </div>
        <div style="display:grid;gap:6px;justify-items:end">
          <span class="badge-ok">Còn chỗ</span>
          <button class="btn-ghost btn-book" data-id="${s.id}">Đặt lịch</button>
        </div>
      </article>
    `;
  }).join('');
}

findSessionsBtn.addEventListener('click', () => {
  if (!state.date) {
    alert('Vui lòng chọn ngày khám trước.');
    return;
  }
  currentSessions = buildSessionsForSelected();
  if (!currentSessions.length) {
    alert('Không tìm thấy lịch phù hợp (demo).');
  }
  showStep(5);
  renderSessions(currentSessions);
});

sortSel.addEventListener('change', () => {
  renderSessions(currentSessions);
});

sessionList.addEventListener('click', e => {
  const btn = e.target.closest('.btn-book');
  if (!btn) return;
  const id = btn.dataset.id;
  const session = currentSessions.find(s => s.id === id);
  if (!session) return;

  state.sessionId = id;
  saveState();
  renderSessions(currentSessions);

  const service = SERVICES.find(s => s.id === state.serviceId);
  const format = FORMATS.find(f => f.id === state.formatId);

  const text = `
    Bạn đang đặt lịch:
    \n• Dịch vụ: ${service ? service.name : 'Chưa chọn'}
    \n• Hình thức: ${format ? format.name : 'Chưa chọn'}
    \n• Chi nhánh: ${state.branch || 'Chưa chọn'}
    \n• Thời gian: ${formatDateLabel(session.date)} lúc ${session.time}
    \n• Bác sĩ dự kiến: ${session.doctor} (⭐ ${session.rating.toFixed(1)})
    \n• Ước tính phí: ${session.fee.toLocaleString('vi-VN')} đ
  `.trim();

  confirmText.textContent = text;
  openConfirmModal();
});

/* ========== MODAL XÁC NHẬN ========== */

function openConfirmModal() {
  confirmModal.classList.remove('hidden');
  confirmModal.setAttribute('aria-hidden','false');
}

function closeConfirmModal() {
  confirmModal.classList.add('hidden');
  confirmModal.setAttribute('aria-hidden','true');
}

confirmClose.addEventListener('click', closeConfirmModal);
confirmModal.addEventListener('click', e => {
  if (e.target === confirmModal) closeConfirmModal();
});

confirmOk.addEventListener('click', async () => {
  try {
    const session = currentSessions.find(s => s.id === state.sessionId);
    if (!session) {
      alert('Không tìm thấy thông tin khung giờ.');
      closeConfirmModal();
      return;
    }

    const service = SERVICES.find(s => s.id === state.serviceId);
    const format = FORMATS.find(f => f.id === state.formatId);
    const token = getToken();

    const payload = {
      name: state.name || (token && token.name) || 'Khách',
      email: token && token.email ? token.email : '',
      phone: '', // có thể bổ sung ở bước sau
      service: service ? service.name : '',
      format: format ? format.name : '',
      branch: state.branch || '',
      city: state.cityId || '',
      date: session.date,
      time: session.time,
      doctor: session.doctor,
      fee: session.fee
    };

    await apiPost('/api/appointments', payload);
    alert('Đã lưu lịch hẹn lên MongoDB Atlas.');

  } catch (err) {
    console.error(err);
    alert('Lưu lịch hẹn thất bại: ' + err.message);
  }

  closeConfirmModal();
});

/* ========== NAV NÚT TRÊN ========== */

backStepBtn.addEventListener('click', () => {
  if (state.step > 1) showStep(state.step - 1);
});

editAllBtn.addEventListener('click', () => {
  state = {
    ...state,
    step: 1,
    serviceId: null,
    formatId: null,
    cityId: null,
    branch: null,
    date: null,
    sessionId: null
  };
  saveState();
  renderServices();
  renderFormats();
  renderCitiesAndBranches();
  renderCalendar();
  currentSessions = [];
  showStep(1);
});

/* ========== USER NAME PILL ========== */

userNameEl.addEventListener('click', () => {
  const name = prompt('Nhập tên của bạn để hiển thị trên phiếu đặt lịch:', state.name || '');
  if (!name) return;
  state.name = name.trim();
  saveState();
  updateSummary();
});

/* ========== NHẠC THƯ GIÃN ========== */

let musicOn = false;

musicToggleBtn.addEventListener('click', () => {
  if (!bgMusicEl) return;
  if (!musicOn) {
    bgMusicEl.play().catch(() => {
      console.warn('Không thể autoplay, người dùng cần tương tác trước.');
    });
    musicOn = true;
    musicToggleBtn.textContent = '⏸';
  } else {
    bgMusicEl.pause();
    musicOn = false;
    musicToggleBtn.textContent = '♫';
  }
});

/* ========== INIT ========== */

function init() {
  loadState();

  // lấy tên từ token nếu có
  const token = getToken();
  if (token && !state.name) {
    state.name = token.name || 'Khách';
  }

  if (state.date) {
    const d = new Date(state.date);
    if (!isNaN(d)) {
      d.setHours(0, 0, 0, 0);
      calView.year = d.getFullYear();
      calView.month = d.getMonth();
    }
  } else {
    calView.year = today.getFullYear();
    calView.month = today.getMonth();
  }

  renderServices();
  renderFormats();
  renderCitiesAndBranches();
  renderCalendar();

  updateSummary();
  updateLeftRail();

  showStep(state.step || 1);
}

document.addEventListener('DOMContentLoaded', init);
