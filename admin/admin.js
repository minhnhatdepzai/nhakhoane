// admin/admin.js
'use strict';

// ================== CONSTANTS & HELPERS ==================
const API_BASE = 'http://127.0.0.1:5000';

// localStorage dùng chung với auth.html
const USERS_KEY = 'nk_users';
const TOKEN_KEY = 'nk_token';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

async function apiGet(path) {
  const res = await fetch(API_BASE + path);
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.ok === false) {
    throw new Error(data.message || 'Lỗi ' + res.status);
  }
  return data;
}

async function apiSend(method, path, payload) {
  const res = await fetch(API_BASE + path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: payload ? JSON.stringify(payload) : null,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.ok === false) {
    throw new Error(data.message || 'Lỗi ' + res.status);
  }
  return data;
}

// ================== TABS ==================
function initTabs() {
  const tabs = {
    apt: $('#tabApt'),
    svc: $('#tabSvc'),
    news: $('#tabNews'),
    users: $('#tabUsers'),
  };

  const panels = {
    apt: $('#panelApt'),
    svc: $('#panelSvc'),
    news: $('#panelNews'),
    users: $('#panelUsers'),
  };

  function show(key) {
    Object.keys(panels).forEach((k) => {
      const p = panels[k];
      if (!p) return;
      p.classList.toggle('show', k === key);
    });

    Object.keys(tabs).forEach((k) => {
      const b = tabs[k];
      if (!b) return;
      b.classList.toggle('active', k === key);
    });
  }

  if (tabs.apt) tabs.apt.onclick = () => show('apt');
  if (tabs.svc) tabs.svc.onclick = () => show('svc');
  if (tabs.news) tabs.news.onclick = () => show('news');
  if (tabs.users) tabs.users.onclick = () => show('users');

  show('apt');
}

// ================== LỊCH HẸN ==================
async function loadAppointments() {
  const tbody = $('#aptTable tbody');
  if (!tbody) return;

  tbody.innerHTML = '<tr><td colspan="8">Đang tải...</td></tr>';
  try {
    const data = await apiGet('/api/appointments');
    const items = data.items || [];

    if (!items.length) {
      tbody.innerHTML = '<tr><td colspan="8">Chưa có lịch hẹn.</td></tr>';
      return;
    }

    tbody.innerHTML = items
      .sort((a, b) => (String(a.id || '').localeCompare(String(b.id || ''))))
      .map((ap) => {
        const timeLabel = (ap.date || '') + ' ' + (ap.time || '');
        const fee = (ap.fee || 0).toLocaleString('vi-VN');
        return `
          <tr data-id="${ap.id}">
            <td>${ap.id}</td>
            <td>${ap.name || ''}<br/><span style="font-size:11px;color:#9ca3af;">${ap.phone || ''}</span></td>
            <td>${ap.service || ''}</td>
            <td>${(ap.city || '') + ' ' + (ap.branch || '')}</td>
            <td>${timeLabel}</td>
            <td>${ap.doctor || ''}</td>
            <td>${fee}</td>
            <td class="admin-actions">
              <button type="button" data-act="edit">Sửa</button>
              <button type="button" data-act="del">Xóa</button>
            </td>
          </tr>
        `;
      })
      .join('');
  } catch (err) {
    console.error(err);
    tbody.innerHTML = `<tr><td colspan="8">Lỗi tải lịch: ${err.message}</td></tr>`;
  }
}

function initAptForm() {
  const form = $('#aptForm');
  const table = $('#aptTable');

  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();

      const payload = {
        name: $('#aptName')?.value || '',
        phone: $('#aptPhone')?.value || '',
        email: $('#aptEmail')?.value || '',
        service: $('#aptService')?.value || '',
        format: $('#aptFormat')?.value || '',
        branch: $('#aptBranch')?.value || '',
        city: '',
        date: $('#aptDate')?.value || '',
        time: $('#aptTime')?.value || '',
        doctor: $('#aptDoctor')?.value || '',
        fee: Number($('#aptFee')?.value || 0),
      };

      try {
        await apiSend('POST', '/api/appointments', payload);
        alert('Đã thêm lịch mới.');
        form.reset();
        loadAppointments();
      } catch (err) {
        alert('Lỗi thêm lịch: ' + err.message);
      }
    });
  }

  if (!table) return;

  table.addEventListener('click', async (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;

    const tr = btn.closest('tr');
    if (!tr) return;

    const id = (tr.dataset.id || '').toString();
    const act = btn.dataset.act;

    if (act === 'del') {
      if (!confirm('Xóa lịch ID ' + id + '?')) return;
      try {
        await apiSend('DELETE', '/api/appointments/' + encodeURIComponent(id));
        loadAppointments();
      } catch (err) {
        alert('Lỗi xóa lịch: ' + err.message);
      }
    }

    if (act === 'edit') {
      const currentService = (tr.children[2]?.textContent || '').trim();
      const currentTime = (tr.children[4]?.textContent || '').trim();

      const newService = prompt('Sửa tên dịch vụ:', currentService);
      if (newService == null) return;

      const newTime = prompt('Sửa ngày giờ (vd: 2025-12-01 09:00):', currentTime);
      if (newTime == null) return;

      const parts = newTime.trim().split(/\s+/);
      const date = parts[0] || '';
      const time = parts[1] || '';

      try {
        await apiSend('PATCH', '/api/appointments/' + encodeURIComponent(id), {
          service: newService,
          date,
          time,
        });
        loadAppointments();
      } catch (err) {
        alert('Lỗi sửa lịch: ' + err.message);
      }
    }
  });
}

// ================== DỊCH VỤ ==================
async function loadServices() {
  const tbody = $('#svcTable tbody');
  if (!tbody) return;

  tbody.innerHTML = '<tr><td colspan="7">Đang tải...</td></tr>';
  try {
    const data = await apiGet('/api/services');
    const items = data.items || [];

    if (!items.length) {
      tbody.innerHTML = '<tr><td colspan="7">Chưa có dịch vụ.</td></tr>';
      return;
    }

    items.sort((a, b) => (a.order || a.id || 0) - (b.order || b.id || 0));

    tbody.innerHTML = items
      .map((s) => {
        const price = (s.base_price || 0).toLocaleString('vi-VN');
        return `
          <tr data-id="${s.id}">
            <td>${s.id}</td>
            <td>${s.name || ''}</td>
            <td>${s.category || ''}</td>
            <td>${price}</td>
            <td>${s.unit || ''}</td>
            <td>${s.tag || ''}</td>
            <td class="admin-actions">
              <button type="button" data-act="edit">Sửa</button>
              <button type="button" data-act="del">Xóa</button>
            </td>
          </tr>
        `;
      })
      .join('');
  } catch (err) {
    console.error(err);
    tbody.innerHTML = `<tr><td colspan="7">Lỗi tải dịch vụ: ${err.message}</td></tr>`;
  }
}

function initSvcForm() {
  const form = $('#svcForm');
  const table = $('#svcTable');

  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();

      const payload = {
        name: $('#svcName')?.value || '',
        category: $('#svcCategory')?.value || '',
        short_desc: $('#svcDesc')?.value || '',
        base_price: Number($('#svcPrice')?.value || 0),
        unit: $('#svcUnit')?.value || '',
        tag: $('#svcTag')?.value || '',
        order: Number($('#svcOrder')?.value || 0),
        active: true,
      };

      try {
        await apiSend('POST', '/api/services', payload);
        alert('Đã thêm dịch vụ.');
        form.reset();
        loadServices();
      } catch (err) {
        alert('Lỗi thêm dịch vụ: ' + err.message);
      }
    });
  }

  if (!table) return;

  table.addEventListener('click', async (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    const tr = btn.closest('tr');
    if (!tr) return;

    const id = (tr.dataset.id || '').toString();
    const act = btn.dataset.act;

    if (act === 'del') {
      if (!confirm('Xóa dịch vụ ID ' + id + '?')) return;
      try {
        await apiSend('DELETE', '/api/services/' + id);
        loadServices();
      } catch (err) {
        alert('Lỗi xóa dịch vụ: ' + err.message);
      }
    }

    if (act === 'edit') {
      const curName = (tr.children[1]?.textContent || '').trim();
      const curPriceText = (tr.children[3]?.textContent || '').trim();
      const name = prompt('Tên dịch vụ mới:', curName);
      if (name == null) return;

      const priceStr = prompt(
        'Giá mới (đ):',
        curPriceText.replace(/\./g, '').replace(/[^\d]/g, '').trim()
      );
      if (priceStr == null) return;

      const price = Number(priceStr) || 0;

      try {
        await apiSend('PATCH', '/api/services/' + id, { name, base_price: price });
        loadServices();
      } catch (err) {
        alert('Lỗi sửa dịch vụ: ' + err.message);
      }
    }
  });
}

// ================== BẢNG GIÁ ==================
async function loadPrices() {
  const tbody = $('#priceTable tbody');
  if (!tbody) return;

  tbody.innerHTML = '<tr><td colspan="7">Đang tải...</td></tr>';
  try {
    const data = await apiGet('/api/prices');
    const items = data.items || [];

    if (!items.length) {
      tbody.innerHTML = '<tr><td colspan="7">Chưa có dữ liệu bảng giá.</td></tr>';
      return;
    }

    items.sort((a, b) => (a.order || a.id || 0) - (b.order || b.id || 0));

    tbody.innerHTML = items
      .map((r) => {
        return `
          <tr data-id="${r.id}">
            <td>${r.id}</td>
            <td>${r.group || ''}</td>
            <td>${r.service_name || ''}</td>
            <td>${(r.price_min || 0).toLocaleString('vi-VN')}</td>
            <td>${(r.price_max || 0).toLocaleString('vi-VN')}</td>
            <td>${r.note || ''}</td>
            <td class="admin-actions">
              <button type="button" data-act="edit">Sửa</button>
              <button type="button" data-act="del">Xóa</button>
            </td>
          </tr>
        `;
      })
      .join('');
  } catch (err) {
    console.error(err);
    tbody.innerHTML = `<tr><td colspan="7">Lỗi tải bảng giá: ${err.message}</td></tr>`;
  }
}

function initPriceForm() {
  const form = $('#priceForm');
  const table = $('#priceTable');

  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();

      const payload = {
        group: $('#prGroup')?.value || '',
        service_name: $('#prName')?.value || '',
        price_min: Number($('#prMin')?.value || 0),
        price_max: Number($('#prMax')?.value || 0),
        note: $('#prNote')?.value || '',
        order: Number($('#prOrder')?.value || 0),
      };

      try {
        await apiSend('POST', '/api/prices', payload);
        alert('Đã thêm dòng bảng giá.');
        form.reset();
        loadPrices();
      } catch (err) {
        alert('Lỗi thêm bảng giá: ' + err.message);
      }
    });
  }

  if (!table) return;

  table.addEventListener('click', async (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    const tr = btn.closest('tr');
    if (!tr) return;

    const id = (tr.dataset.id || '').toString();
    const act = btn.dataset.act;

    if (act === 'del') {
      if (!confirm('Xóa dòng bảng giá ID ' + id + '?')) return;
      try {
        await apiSend('DELETE', '/api/prices/' + id);
        loadPrices();
      } catch (err) {
        alert('Lỗi xóa: ' + err.message);
      }
    }

    if (act === 'edit') {
      const currentNote = (tr.children[5]?.textContent || '').trim();
      const note = prompt('Ghi chú mới:', currentNote);
      if (note == null) return;

      try {
        await apiSend('PATCH', '/api/prices/' + id, { note });
        loadPrices();
      } catch (err) {
        alert('Lỗi sửa: ' + err.message);
      }
    }
  });
}

// ================== TIN TỨC ==================
async function loadNews() {
  const tbody = $('#newsTable tbody');
  if (!tbody) return;

  tbody.innerHTML = '<tr><td colspan="5">Đang tải...</td></tr>';
  try {
    const data = await apiGet('/api/news');
    let items = data.items || [];
    items = items.sort((a, b) => (b.id || 0) - (a.id || 0));

    if (!items.length) {
      tbody.innerHTML = '<tr><td colspan="5">Chưa có tin tức.</td></tr>';
      return;
    }

    tbody.innerHTML = items
      .map((n) => {
        return `
          <tr data-id="${n.id}">
            <td>${n.id}</td>
            <td>${n.title || ''}</td>
            <td>${n.summary || ''}</td>
            <td>${n.created_at || ''}</td>
            <td class="admin-actions">
              <button type="button" data-act="edit">Sửa</button>
              <button type="button" data-act="del">Xóa</button>
            </td>
          </tr>
        `;
      })
      .join('');
  } catch (err) {
    console.error(err);
    tbody.innerHTML = `<tr><td colspan="5">Lỗi tải tin tức: ${err.message}</td></tr>`;
  }
}

function initNewsForm() {
  const form = $('#newsForm');
  const table = $('#newsTable');

  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();

      const payload = {
        title: $('#newsTitle')?.value || '',
        summary: $('#newsSummary')?.value || '',
        content: $('#newsContent')?.value || '',
        image_url: $('#newsImage')?.value || '',
      };

      try {
        await apiSend('POST', '/api/news', payload);
        alert('Đã đăng tin mới.');
        form.reset();
        loadNews();
      } catch (err) {
        alert('Lỗi đăng tin: ' + err.message);
      }
    });
  }

  if (!table) return;

  table.addEventListener('click', async (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;

    const tr = btn.closest('tr');
    if (!tr) return;

    const id = (tr.dataset.id || '').toString();
    const act = btn.dataset.act;

    if (act === 'del') {
      if (!confirm('Xóa tin ID ' + id + '?')) return;
      try {
        await apiSend('DELETE', '/api/news/' + id);
        loadNews();
      } catch (err) {
        alert('Lỗi xóa tin: ' + err.message);
      }
    }

    if (act === 'edit') {
      const curTitle = (tr.children[1]?.textContent || '').trim();
      const newTitle = prompt('Tiêu đề mới:', curTitle);
      if (newTitle == null) return;

      try {
        await apiSend('PATCH', '/api/news/' + id, { title: newTitle });
        loadNews();
      } catch (err) {
        alert('Lỗi sửa tin: ' + err.message);
      }
    }
  });
}

// ================== QUẢN LÝ TÀI KHOẢN (LOCALSTORAGE) ==================
function normalizeUser(u) {
  return {
    ...u,
    id: Number(u.id || 0) || 0,
    email: (u.email || '').toLowerCase().trim(),
    pass: (u.pass || '').toString().trim(),
    name: (u.name || '').toString().trim(),
    phone: (u.phone || '').toString().trim(),
    role: (u.role || 'user').toString().trim(),
    canManageApt: !!u.canManageApt,
  };
}

class AccountUser {
  constructor({ id, name, email, phone, pass, role = 'user', canManageApt = false }) {
    this.id = Number(id || 0) || null;
    this.name = name || '';
    this.email = (email || '').toLowerCase().trim();
    this.phone = phone || '';
    this.pass = pass || '';
    this.role = role || 'user';
    this.canManageApt = !!canManageApt;
  }
}

class AccountStore {
  static _readRaw() {
    try {
      const arr = JSON.parse(localStorage.getItem(USERS_KEY)) || [];
      return arr.map(normalizeUser);
    } catch {
      return [];
    }
  }

  static _saveAll(list) {
    const plain = list.map((u, idx) => ({
      id: idx + 1,
      name: u.name,
      email: u.email,
      phone: u.phone,
      pass: u.pass,
      role: u.role || 'user',
      canManageApt: !!u.canManageApt,
    }));
    localStorage.setItem(USERS_KEY, JSON.stringify(plain));
  }

  static getAll() {
    const raw = this._readRaw();
    const sorted = raw.sort((a, b) => (a.id || 0) - (b.id || 0));
    return sorted.map(
      (u, idx) =>
        new AccountUser({
          id: u.id || idx + 1,
          name: u.name,
          email: u.email,
          phone: u.phone,
          pass: u.pass,
          role: u.role || 'user',
          canManageApt: !!u.canManageApt,
        })
    );
  }

  // ✅ FIX: id có thể là string => ép Number
  static findById(id) {
    const nid = Number(id);
    return this.getAll().find((u) => u.id === nid) || null;
  }

  static upsert(user) {
    const list = this.getAll();

    const dup = list.find((u) => u.email === user.email && u.id !== user.id);
    if (dup) throw new Error('Email đã tồn tại ở ID ' + dup.id);

    if (user.id) {
      const idx = list.findIndex((u) => u.id === user.id);
      if (idx !== -1) list[idx] = user;
      else list.push(user);
    } else {
      list.push(user);
    }

    this._saveAll(list);
  }

  // ✅ FIX: id có thể là string => ép Number
  static deleteById(id) {
    const nid = Number(id);
    const list = this.getAll().filter((u) => u.id !== nid);
    this._saveAll(list);
  }
}

class AccountUI {
  constructor() {
    this.form = $('#userForm');
    this.tableBody = $('#userTable tbody');

    if (!this.form || !this.tableBody) return;

    this.nameInput = $('#userName');
    this.emailInput = $('#userEmail');
    this.phoneInput = $('#userPhone');
    this.passInput = $('#userPass');
    this.roleSelect = $('#userRole');
    this.canManageCheckbox = $('#userCanApt');

    this.editingId = null;

    this._bindEvents();
    this.renderTable();
  }

  _safeChecked() {
    return this.canManageCheckbox ? this.canManageCheckbox.checked : false;
  }

  _safeSetChecked(v) {
    if (this.canManageCheckbox) this.canManageCheckbox.checked = !!v;
  }

  _bindEvents() {
    this.form.addEventListener('submit', (e) => {
      e.preventDefault();

      const user = new AccountUser({
        id: this.editingId,
        name: this.nameInput?.value.trim() || '',
        email: this.emailInput?.value.trim() || '',
        phone: this.phoneInput?.value.trim() || '',
        pass: this.passInput?.value.trim() || '',
        role: this.roleSelect?.value || 'user',
        canManageApt: this._safeChecked(),
      });

      if (!user.email) {
        alert('Email không được để trống');
        return;
      }

      if (this.editingId) {
        const old = AccountStore.findById(this.editingId);
        if (old && !user.pass) user.pass = old.pass;
      }

      try {
        AccountStore.upsert(user);
        alert('Đã lưu tài khoản');
        this.editingId = null;
        this.form.reset();
        this._safeSetChecked(false);
        this.renderTable();
      } catch (err) {
        alert('Lỗi: ' + err.message);
      }
    });

    this.tableBody.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-act]');
      if (!btn) return;
      const tr = btn.closest('tr');
      if (!tr) return;

      const id = (tr.dataset.id || '').toString();
      const act = btn.dataset.act;

      if (act === 'edit') {
        const user = AccountStore.findById(id);
        if (!user) return;

        this.editingId = user.id;
        if (this.nameInput) this.nameInput.value = user.name;
        if (this.emailInput) this.emailInput.value = user.email;
        if (this.phoneInput) this.phoneInput.value = user.phone;
        if (this.passInput) this.passInput.value = '';
        if (this.roleSelect) this.roleSelect.value = user.role || 'user';
        this._safeSetChecked(!!user.canManageApt);

        if (this.nameInput) this.nameInput.focus();
        return;
      }

      if (act === 'del') {
        if (!confirm('Xóa tài khoản ID ' + id + '?')) return;

        AccountStore.deleteById(id);
        this.editingId = null;
        this.form.reset();
        this._safeSetChecked(false);
        this.renderTable();
      }
    });
  }

  renderTable() {
    const list = AccountStore.getAll();

    if (!list.length) {
      this.tableBody.innerHTML = '<tr><td colspan="7">Chưa có tài khoản nào.</td></tr>';
      return;
    }

    this.tableBody.innerHTML = list
      .map(
        (u) => `
        <tr data-id="${u.id}">
          <td>${u.id}</td>
          <td>${u.name}</td>
          <td>${u.email}</td>
          <td>${u.phone}</td>
          <td>${u.role}</td>
          <td>${u.canManageApt ? 'Có quyền' : '-'}</td>
          <td class="admin-actions">
            <button type="button" data-act="edit">Sửa</button>
            <button type="button" data-act="del">Xóa</button>
          </td>
        </tr>
      `
      )
      .join('');
  }
}

// ================== ADMIN INFO (HIỂN THỊ GÓC PHẢI TRÊN) ==================
function initAdminInfo() {
  const infoEl = $('#adminInfo');
  if (!infoEl) return;

  try {
    const tokenRaw = localStorage.getItem(TOKEN_KEY);
    if (tokenRaw) {
      const token = JSON.parse(tokenRaw);
      infoEl.textContent = 'Đang đăng nhập: ' + (token.name || token.email || 'Admin');
    } else {
      infoEl.textContent = 'Đang đăng nhập: Admin';
    }
  } catch {
    infoEl.textContent = 'Đang đăng nhập: Admin';
  }
}

// ================== INIT ==================
document.addEventListener('DOMContentLoaded', () => {
  initTabs();
  initAdminInfo();

  initAptForm();
  initSvcForm();
  initPriceForm();
  initNewsForm();

  loadAppointments();
  loadServices();
  loadPrices();
  loadNews();

  new AccountUI();
});
