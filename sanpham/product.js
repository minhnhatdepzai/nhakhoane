const PRODUCTS = [
  {
    id: 'giac-khong-lua',
    name: 'Giác hơi không dùng lửa Duy Thành Đen',
    price: 400000, oldPrice: 590000,
    code: 'GH-DuyThanh',
    warranty: 'Không',
    brand: 'Duy Thành',
    origin: 'VN',
    images: ['../image/kh1.jpg','../image/kh2.jpg','../image/kh3.jpg','../image/1.jpg'],
    views: 2180,
    status: 'Còn hàng (Mới 100%)',
    specs: [
      'Chất liệu: nhựa + bơm tay',
      'Bộ 24 cốc giác',
      'Phụ kiện kèm theo đầy đủ'
    ],
    desc: 'Bộ giác hơi tiện dụng, an toàn khi sử dụng tại nhà.'
  },
  {
    id: 'ghe-xoay-inox',
    name: 'Ghế xoay inox phòng khám',
    price: 380000, oldPrice: 420000,
    code: 'GXI-01', warranty: 'Không', brand: 'Việt Nam', origin: 'VN',
    images: ['../image/kh2.jpg','../image/kh3.jpg','../image/2.jpg','../image/3.jpg'],
    views: 3611, status: 'Còn hàng (Mới 100%)',
    specs: ['Chiều cao tuỳ chỉnh', 'Mặt ghế inox dày', 'Chân chắc chắn'],
    desc: 'Ghế inox xoay cho nha sĩ hoặc phụ tá.'
  },
  {
    id: 'cay-treo-truyen-dich',
    name: 'Cây treo truyền dịch inox',
    price: 250000, oldPrice: 350000,
    code: 'TTD-02', warranty: 'Không', brand: 'VN', origin: 'VN',
    images: ['../image/kh3.jpg','../image/kh1.jpg','../image/1.jpg','../image/2.jpg'],
    views: 3611, status: 'Còn hàng (Mới 100%)',
    specs: [
      'Chiều cao 1.0–1.8 m (điều chỉnh được)',
      'Trụ inox φ 25.4 x 1.0 mm',
      '4 bánh xe nhựa φ 50 mm'
    ],
    desc: 'Giá treo truyền dịch cho bệnh viện/phòng khám.'
  },
  {
    id: 'buc-inox-1-tang',
    name: 'Bục Inox 1 tầng',
    price: 250000, oldPrice: 300000,
    code: 'BIN-01', warranty: 'Không', brand: 'VN', origin: 'VN',
    images: ['../image/kh4.jpg','../image/kh2.jpg','../image/3.jpg'],
    views: 1280, status: 'Còn hàng (Mới 100%)',
    specs: ['Kích thước tiêu chuẩn', 'Inox bền, dễ vệ sinh'],
    desc: 'Bục inox 1 tầng sử dụng trong phòng khám.'
  },
  {
    id: 'den-chieu-nha-khoa',
    name: 'Đèn chiếu sáng nha khoa LED',
    price: 3200000, oldPrice: 3800000,
    code: 'DEN-NK-LED', warranty: '12 tháng', brand: 'SmileLight', origin: 'VN',
    images: ['../image/1.jpg','../image/2.jpg'],
    views: 2100, status: 'Còn hàng',
    specs: ['Nguồn sáng LED trắng', 'Điều chỉnh cường độ', 'Gắn trần hoặc ghế'],
    desc: 'Đèn chiếu phẫu thuật/nha khoa ánh sáng chuẩn, ít toả nhiệt.'
  },
  {
    id: 'bo-khay-dung-cu',
    name: 'Bộ khay đựng dụng cụ inox',
    price: 450000, oldPrice: 520000,
    code: 'KHAY-INX-SET', warranty: 'Không', brand: 'InoxCare', origin: 'VN',
    images: ['../image/2.jpg','../image/3.jpg'],
    views: 1450, status: 'Còn hàng',
    specs: ['3 khay inox + nắp', 'Dễ tiệt trùng', 'Độ bền cao'],
    desc: 'Bộ khay inox phục vụ tiệt trùng và sắp xếp dụng cụ nha khoa.'
  },
  {
    id: 'bo-gang-tay-y-te',
    name: 'Găng tay y tế không bột (hộp 100 cái)',
    price: 120000, oldPrice: 150000,
    code: 'GANG-100', warranty: 'Không', brand: 'SafeGlove', origin: 'VN',
    images: ['../image/3.jpg','../image/1.jpg'],
    views: 5200, status: 'Còn hàng',
    specs: ['Chất liệu Nitrile', 'Không bột', 'Size S/M/L'],
    desc: 'Găng tay y tế dùng một lần, an toàn và tiện lợi.'
  },
  {
    id: 'goi-dung-cu-nha-khoa',
    name: 'Gói dụng cụ nha khoa cơ bản',
    price: 980000, oldPrice: 1200000,
    code: 'KIT-BASIC', warranty: '6 tháng', brand: 'NK-Tool', origin: 'VN',
    images: ['../image/kh1.jpg','../image/kh2.jpg'],
    views: 890, status: 'Còn hàng',
    specs: ['Gương, kẹp, thám trâm, nhíp,…', 'Hộp đựng bằng inox'],
    desc: 'Bộ dụng cụ khám tổng quát cho phòng nha quy mô nhỏ.'
  },
  {
    id: 'khau-trang-y-te',
    name: 'Khẩu trang y tế 4 lớp (hộp 50 cái)',
    price: 45000, oldPrice: 60000,
    code: 'MASK-4L', warranty: 'Không', brand: 'HealthMask', origin: 'VN',
    images: ['../image/kh2.jpg','../image/kh3.jpg'],
    views: 6400, status: 'Còn hàng',
    specs: ['4 lớp lọc', 'Thanh nẹp mũi', 'Đeo tai êm'],
    desc: 'Khẩu trang y tế phù hợp cho phòng khám, bệnh viện.'
  },
  {
    id: 'xe-day-dung-cu',
    name: 'Xe đẩy dụng cụ nha khoa 3 tầng',
    price: 1650000, oldPrice: 1950000,
    code: 'CART-3T', warranty: '12 tháng', brand: 'ClinicMove', origin: 'VN',
    images: ['../image/kh3.jpg','../image/kh4.jpg'],
    views: 1330, status: 'Còn hàng',
    specs: ['Khung inox', '3 tầng chứa đồ', 'Bánh xe khoá chốt'],
    desc: 'Xe đẩy dụng cụ tiện lợi, dễ di chuyển giữa các phòng.'
  },
  {
    id: 'vo-boc-ghe-nha-khoa',
    name: 'Vỏ bọc ghế nha khoa chống thấm',
    price: 220000, oldPrice: 260000,
    code: 'COVER-CHAIR', warranty: 'Không', brand: 'DentalCover', origin: 'VN',
    images: ['../image/kh4.jpg','../image/1.jpg'],
    views: 770, status: 'Còn hàng',
    specs: ['Chống thấm', 'Dễ lau chùi', 'Phù hợp nhiều loại ghế'],
    desc: 'Vỏ bọc ghế nha khoa giúp bảo vệ ghế và giữ vệ sinh.'
  }
];
