// routes/clinicRoutes.js
const express = require('express');
const router = express.Router();

const { BenhNhan, LichHen } = require('../models/clinicModels');

// Helper: async wrapper
const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

/* ===========================
   BENH NHÂN (PATIENTS)
   /api/patients ...
   =========================== */

// Lấy danh sách tất cả bệnh nhân
router.get(
  '/patients',
  asyncHandler(async (req, res) => {
    const patients = await BenhNhan.find().sort({ createdAt: -1 });
    res.json({ ok: true, items: patients });
  })
);

// Lấy chi tiết 1 bệnh nhân
router.get(
  '/patients/:id',
  asyncHandler(async (req, res) => {
    const p = await BenhNhan.findById(req.params.id);
    if (!p) return res.status(404).json({ ok: false, message: 'Không tìm thấy bệnh nhân' });
    res.json({ ok: true, item: p });
  })
);

// Tạo mới bệnh nhân
router.post(
  '/patients',
  asyncHandler(async (req, res) => {
    const body = req.body;
    const doc = await BenhNhan.create({
      ho_ten: body.ho_ten,
      ngay_sinh: body.ngay_sinh,
      gioi_tinh: body.gioi_tinh,
      dia_chi: body.dia_chi,
      so_dien_thoai: body.so_dien_thoai,
      email: body.email,
      password: body.password,
    });
    res.status(201).json({ ok: true, item: doc });
  })
);

// Cập nhật bệnh nhân
router.put(
  '/patients/:id',
  asyncHandler(async (req, res) => {
    const body = req.body;
    const updated = await BenhNhan.findByIdAndUpdate(
      req.params.id,
      {
        ho_ten: body.ho_ten,
        ngay_sinh: body.ngay_sinh,
        gioi_tinh: body.gioi_tinh,
        dia_chi: body.dia_chi,
        so_dien_thoai: body.so_dien_thoai,
        email: body.email,
      },
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({ ok: false, message: 'Không tìm thấy bệnh nhân' });
    }
    res.json({ ok: true, item: updated });
  })
);

// Xóa bệnh nhân + các lịch hẹn của bệnh nhân đó
router.delete(
  '/patients/:id',
  asyncHandler(async (req, res) => {
    const id = req.params.id;
    const deleted = await BenhNhan.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ ok: false, message: 'Không tìm thấy bệnh nhân' });
    }

    // xóa hết lịch hẹn liên quan
    await LichHen.deleteMany({ benh_nhan: id });

    res.json({ ok: true, message: 'Đã xóa bệnh nhân và các lịch hẹn liên quan' });
  })
);

/* ===========================
   LỊCH HẸN (APPOINTMENTS)
   /api/appointments ...
   =========================== */

// Lấy tất cả lịch hẹn (có kèm thông tin bệnh nhân)
router.get(
  '/appointments',
  asyncHandler(async (req, res) => {
    const { benh_nhan_id } = req.query;

    const query = {};
    if (benh_nhan_id) {
      query.benh_nhan = benh_nhan_id;
    }

    const items = await LichHen.find(query)
      .populate('benh_nhan')
      .sort({ thoi_gian_hen: 1 });

    res.json({ ok: true, items });
  })
);

// Lấy chi tiết 1 lịch hẹn
router.get(
  '/appointments/:id',
  asyncHandler(async (req, res) => {
    const item = await LichHen.findById(req.params.id).populate('benh_nhan');
    if (!item) {
      return res.status(404).json({ ok: false, message: 'Không tìm thấy lịch hẹn' });
    }
    res.json({ ok: true, item });
  })
);

// Tạo mới lịch hẹn
router.post(
  '/appointments',
  asyncHandler(async (req, res) => {
    const body = req.body;

    // body.benh_nhan (ObjectId bệnh nhân)
    const doc = await LichHen.create({
      benh_nhan: body.benh_nhan,
      id_bac_si: body.id_bac_si,
      thoi_gian_hen: body.thoi_gian_hen,
      ly_do_kham: body.ly_do_kham,
      trang_thai: body.trang_thai,
    });

    const populated = await doc.populate('benh_nhan');
    res.status(201).json({ ok: true, item: populated });
  })
);

// Cập nhật lịch hẹn
router.put(
  '/appointments/:id',
  asyncHandler(async (req, res) => {
    const body = req.body;

    const updated = await LichHen.findByIdAndUpdate(
      req.params.id,
      {
        benh_nhan: body.benh_nhan,
        id_bac_si: body.id_bac_si,
        thoi_gian_hen: body.thoi_gian_hen,
        ly_do_kham: body.ly_do_kham,
        trang_thai: body.trang_thai,
      },
      { new: true }
    ).populate('benh_nhan');

    if (!updated) {
      return res.status(404).json({ ok: false, message: 'Không tìm thấy lịch hẹn' });
    }

    res.json({ ok: true, item: updated });
  })
);

// Xóa lịch hẹn
router.delete(
  '/appointments/:id',
  asyncHandler(async (req, res) => {
    const deleted = await LichHen.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ ok: false, message: 'Không tìm thấy lịch hẹn' });
    }
    res.json({ ok: true, message: 'Đã xóa lịch hẹn' });
  })
);

module.exports = router;
