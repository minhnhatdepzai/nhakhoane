// models/clinicModels.js
const mongoose = require('mongoose');

// ====== BENH NHÂN ======
const benhNhanSchema = new mongoose.Schema(
  {
    ho_ten: { type: String, required: true, trim: true },
    ngay_sinh: { type: Date },
    gioi_tinh: { type: String, enum: ['Nam', 'Nữ', 'Khác'], default: 'Nam' },
    dia_chi: { type: String, default: '' },
    so_dien_thoai: { type: String, default: '' },
    email: { type: String, lowercase: true, trim: true },
    password: { type: String }, // nếu cần login backend mới mã hóa
  },
  {
    timestamps: true,
  }
);

// để frontend dễ dùng
benhNhanSchema.virtual('id_benh_nhan').get(function () {
  return this._id.toHexString();
});
benhNhanSchema.set('toJSON', {
  virtuals: true,
});

// ====== LỊCH HẸN ======
const lichHenSchema = new mongoose.Schema(
  {
    // tham chiếu đến bệnh nhân
    benh_nhan: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'BenhNhan',
      required: true,
    },
    id_bac_si: { type: Number, default: null }, // nếu có bảng bác sĩ thì populate thêm
    thoi_gian_hen: { type: Date, required: true },
    ly_do_kham: { type: String, default: '' },
    trang_thai: {
      type: String,
      enum: ['cho-xac-nhan', 'da-xac-nhan', 'da-kham', 'huy'],
      default: 'cho-xac-nhan',
    },
  },
  {
    timestamps: true,
  }
);

lichHenSchema.virtual('id_lich_hen').get(function () {
  return this._id.toHexString();
});
lichHenSchema.set('toJSON', {
  virtuals: true,
});

// ====== EXPORT MODEL ======
const BenhNhan = mongoose.model('BenhNhan', benhNhanSchema);
const LichHen = mongoose.model('LichHen', lichHenSchema);

module.exports = {
  BenhNhan,
  LichHen,
};
