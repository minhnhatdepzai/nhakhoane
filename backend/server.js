// server.js
require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const clinicRoutes = require('./routes/clinicRoutes');

const app = express();

// middleware
app.use(cors());
app.use(express.json());

// connect Mongo
mongoose
  .connect(process.env.MONGO_URI, {
    dbName: 'nhakhoadatabase',
  })
  .then(() => {
    console.log('✅ Đã kết nối MongoDB');
  })
  .catch((err) => {
    console.error('❌ Lỗi kết nối MongoDB:', err.message);
  });

// routes
app.use('/api', clinicRoutes);

// simple root
app.get('/', (req, res) => {
  res.json({ ok: true, message: 'Nha Khoa Nhật API running' });
});

// error handler
app.use((err, req, res, next) => {
  console.error('Server error:', err);
  res.status(500).json({ ok: false, message: 'Lỗi server' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server chạy ở cổng ${PORT}`);
});
