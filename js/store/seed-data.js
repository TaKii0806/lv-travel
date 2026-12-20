/**
 * Dữ liệu khởi tạo bám sát Chương 5 báo cáo LV Travel & lược đồ 14 bảng Mục 9.4.
 */

export const SCHEMA_VERSION = 1;

export function createSeedState() {
  return {
    version: SCHEMA_VERSION,
    session: {
      role: 'GUEST', // 'GUEST' | 'CUSTOMER' | 'STAFF'
      userId: null,
    },
    demoFlags: {
      simulateSoldOutOnConfirm: false,
      forceOfflineMap: false,
    },
    nextOrderSeq: 162,
    khach_hang: [
      {
        id: 'kh1',
        ho_ten: 'Nguyễn Thị Lan',
        email: 'lan.nguyen@gmail.com',
        so_dien_thoai: '0912 345 678',
        mat_khau: '123456',
      },
      {
        id: 'kh2',
        ho_ten: 'Nguyễn Mạnh Hùng',
        email: 'hung.nguyen@gmail.com',
        so_dien_thoai: '0988 112 233',
        mat_khau: '123456',
      },
    ],
    nhan_vien: [
      {
        id: 'nv1',
        ma_nhan_vien: 'NV03',
        ho_ten: 'Lê Văn Minh',
        email: 'minh.lv@lvtravel.vn',
        mat_khau: 'admin123',
      },
    ],
    diem_den: [
      { id: 'dd1', ten: 'Đà Nẵng', tinh_thanh: 'Đà Nẵng', image: 'assets/media/dn01-caurong.webp' },
      { id: 'dd2', ten: 'Sa Pa', tinh_thanh: 'Lào Cai', image: 'assets/media/sp01-sapa.webp' },
      { id: 'dd3', ten: 'Phú Quốc', tinh_thanh: 'Kiên Giang', image: 'assets/media/pq01-phuquoc.webp' },
      { id: 'dd4', ten: 'Hạ Long', tinh_thanh: 'Quảng Ninh', image: 'assets/media/hl01-halong.webp' },
      { id: 'dd5', ten: 'Nha Trang', tinh_thanh: 'Khánh Hòa', image: 'assets/media/dn04-culaocham.webp' },
    ],
    diem_tham_quan: [
      // Đà Nẵng - Hội An (đúng tọa độ Hình 5.2 & 5.5)
      { id: 'p1', ten: 'Cầu Rồng', diem_den_id: 'dd1', vi_do: 16.0611, kinh_do: 108.2272 },
      { id: 'p2', ten: 'Bà Nà Hills', diem_den_id: 'dd1', vi_do: 15.9977, kinh_do: 107.9881 },
      { id: 'p3', ten: 'Ngũ Hành Sơn', diem_den_id: 'dd1', vi_do: 16.004, kinh_do: 108.263 },
      { id: 'p4', ten: 'Phố cổ Hội An', diem_den_id: 'dd1', vi_do: 15.8801, kinh_do: 108.338 },
      { id: 'p5', ten: 'Cù Lao Chàm', diem_den_id: 'dd1', vi_do: 15.9533, kinh_do: 108.5113 },
      // Huế - Phong Nha (gắn tour DN02)
      { id: 'p6', ten: 'Kinh thành Huế', diem_den_id: 'dd1', vi_do: 16.4698, kinh_do: 107.5786 },
      { id: 'p7', ten: 'Động Phong Nha', diem_den_id: 'dd1', vi_do: 17.5899, kinh_do: 106.2836 },
      { id: 'p8', ten: 'Bãi biển Mỹ Khê', diem_den_id: 'dd1', vi_do: 16.0604, kinh_do: 108.2485 },
      // Sa Pa
      { id: 'p9', ten: 'Đỉnh Fansipan', diem_den_id: 'dd2', vi_do: 22.3033, kinh_do: 103.7751 },
      { id: 'p10', ten: 'Thung lũng Mường Hoa', diem_den_id: 'dd2', vi_do: 22.3095, kinh_do: 103.8891 },
      { id: 'p11', ten: 'Bản Cát Cát', diem_den_id: 'dd2', vi_do: 22.3279, kinh_do: 103.8336 },
      // Phú Quốc
      { id: 'p12', ten: 'Hòn Thơm', diem_den_id: 'dd3', vi_do: 9.9565, kinh_do: 104.0173 },
      { id: 'p13', ten: 'Bãi Sao', diem_den_id: 'dd3', vi_do: 10.0561, kinh_do: 104.0352 },
      { id: 'p14', ten: 'Chợ đêm Dương Đông', diem_den_id: 'dd3', vi_do: 10.2141, kinh_do: 103.9593 },
      // Hạ Long
      { id: 'p15', ten: 'Hang Sửng Sốt', diem_den_id: 'dd4', vi_do: 20.8469, kinh_do: 107.0919 },
      { id: 'p16', ten: 'Đảo Ti Tốp', diem_den_id: 'dd4', vi_do: 20.8588, kinh_do: 107.0772 },
    ],
    tour: [
      {
        id: 't1',
        ma_tour: 'DN01',
        ten: 'Đà Nẵng – Hội An – Bà Nà',
        loai_tour: 'Văn hóa',
        so_ngay: 4,
        so_dem: 3,
        diem_khoi_hanh: 'Hà Nội',
        phuong_tien: 'Máy bay',
        diem_noi_bat: 'Check-in Cầu Vàng Bà Nà Hills buổi sáng ít đông; dạo phố đèn lồng Hội An và thả hoa đăng sông Hoài; ngắm Cầu Rồng lên đèn bên sông Hàn.',
        dich_vu_bao_gom: [
          'Vé máy bay khứ hồi Hà Nội – Đà Nẵng (7kg xách tay + 20kg ký gửi)',
          'Khách sạn 4 sao gần biển Mỹ Khê (2 khách/phòng)',
          '7 bữa ăn chính theo thực đơn địa phương và 3 bữa sáng buffet',
          'Vé tham quan các điểm trong lịch trình (kèm cáp treo Bà Nà Hills)',
          'Hướng dẫn viên suốt tuyến, nước suối và bảo hiểm du lịch tối đa 50.000.000đ',
        ],
        dich_vu_khong_bao_gom: [
          'Chi tiêu cá nhân, mua sắm đặc sản và tiền tip tự nguyện',
          'Đồ uống gọi thêm trong bữa ăn (bia, nước ngọt, rượu)',
          'Phụ thu phòng đơn nếu khách ngủ riêng 1 mình',
          'Thuế VAT nếu khách yêu cầu xuất hóa đơn đỏ',
        ],
        phu_thu: [
          { id: 'pt-dn01-single', ten: 'Phòng đơn (ngủ riêng 3 đêm)', gia: 1200000 },
        ],
        chinh_sach_huy: [
          { moc: 'Trước 15 ngày khởi hành', phi: '10%', ghi_chu: 'Phí dịch vụ và hoàn giữ chỗ vé máy bay' },
          { moc: 'Từ 7 đến 14 ngày trước khởi hành', phi: '50%', ghi_chu: 'Đã chốt khách sạn và phương tiện vận chuyển' },
          { moc: 'Dưới 7 ngày trước khởi hành', phi: '100%', ghi_chu: 'Không hoàn tiền; hỗ trợ đổi tên khách nếu hãng bay cho phép' },
        ],
        trang_thai: 'DANG_HIEN_THI',
        thoi_diem_cap_nhat: '2026-10-30T14:20:00',
        diem_den_id: 'dd1',
        nhan_vien_id: 'nv1',
        // Nền thống kê lịch sử để khớp đúng 36 đánh giá / 4.7★ trong Chương 5
        base_review_stats: {
          distribution: { 5: 25, 4: 8, 3: 1, 2: 0, 1: 0 }, // 34 lượt nền + g1(5★) + g2(4★) = 36 lượt, TB 4.7
          avgCriteria: { hdv: 4.8, luu_tru: 4.6, an_uong: 4.5, lich_trinh: 4.8 },
        },
      },
      {
        id: 't2',
        ma_tour: 'DN02',
        ten: 'Đà Nẵng – Huế – Phong Nha',
        loai_tour: 'Văn hóa',
        so_ngay: 5,
        so_dem: 4,
        diem_khoi_hanh: 'Hà Nội',
        phuong_tien: 'Máy bay',
        diem_noi_bat: 'Hành trình di sản miền Trung: Đại Nội Huế, thuyền rồng sông Hương, động Phong Nha kỳ vĩ và đêm Hội An lung linh.',
        dich_vu_bao_gom: [
          'Vé máy bay khứ hồi Hà Nội – Đà Nẵng',
          'Khách sạn 4 sao tại Đà Nẵng và Huế (4 đêm)',
          '9 bữa chính đặc sản miền Trung và 4 bữa sáng buffet',
          'Vé tham quan Đại Nội, thuyền động Phong Nha và HDV suốt tuyến',
        ],
        dich_vu_khong_bao_gom: [
          'Chi tiêu cá nhân và đồ uống ngoài thực đơn',
          'Phụ thu phòng đơn (1.500.000đ)',
        ],
        phu_thu: [{ id: 'pt-dn02-single', ten: 'Phòng đơn (4 đêm)', gia: 1500000 }],
        chinh_sach_huy: [
          { moc: 'Trước 15 ngày khởi hành', phi: '10%', ghi_chu: 'Hỗ trợ giữ lại phần chi phí chưa xuất vé' },
          { moc: 'Từ 7 đến 14 ngày trước khởi hành', phi: '50%', ghi_chu: 'Theo chính sách đối tác khách sạn' },
          { moc: 'Dưới 7 ngày trước khởi hành', phi: '100%', ghi_chu: 'Không hoàn lại chi phí tour' },
        ],
        trang_thai: 'DANG_HIEN_THI',
        thoi_diem_cap_nhat: '2026-10-28T09:15:00',
        diem_den_id: 'dd1',
        nhan_vien_id: 'nv1',
        base_review_stats: {
          distribution: { 5: 12, 4: 8, 3: 1, 2: 0, 1: 0 }, // + 1 review 4★ = 22 lượt, 4.5★
          avgCriteria: { hdv: 4.6, luu_tru: 4.4, an_uong: 4.5, lich_trinh: 4.5 },
        },
      },
      {
        id: 't3',
        ma_tour: 'DN03',
        ten: 'Đà Nẵng nghỉ dưỡng 5 sao',
        loai_tour: 'Biển',
        so_ngay: 3,
        so_dem: 2,
        diem_khoi_hanh: 'Hà Nội',
        phuong_tien: 'Máy bay',
        diem_noi_bat: 'Trải nghiệm resort 5 sao trực diện biển Mỹ Khê, hồ bơi vô cực, trà chiều ngắm hoàng hôn và xe riêng đưa đón sân bay.',
        dich_vu_bao_gom: [
          'Vé máy bay khứ hồi hạng phổ thông linh hoạt',
          '2 đêm tại Resort 5 sao hướng biển kèm buffet sáng',
          '1 bữa tối hải sản cao cấp và set trà chiều',
          'Xe riêng đưa đón sân bay Đà Nẵng',
        ],
        dich_vu_khong_bao_gom: [
          'Dịch vụ spa và minibar trong phòng',
          'Các bữa ăn tự túc ngoài chương trình',
        ],
        phu_thu: [{ id: 'pt-dn03-ocean', ten: 'Nâng cấp phòng Ocean Suite', gia: 1800000 }],
        chinh_sach_huy: [
          { moc: 'Trước 15 ngày khởi hành', phi: '15%', ghi_chu: 'Phí giữ phòng resort 5 sao' },
          { moc: 'Từ 7 đến 14 ngày trước khởi hành', phi: '50%', ghi_chu: 'Chốt quỹ phòng nghỉ dưỡng' },
          { moc: 'Dưới 7 ngày trước khởi hành', phi: '100%', ghi_chu: 'Không hoàn tiền' },
        ],
        trang_thai: 'DANG_HIEN_THI',
        thoi_diem_cap_nhat: '2026-10-29T16:00:00',
        diem_den_id: 'dd1',
        nhan_vien_id: 'nv1',
        base_review_stats: {
          distribution: { 5: 14, 4: 3, 3: 0, 2: 0, 1: 0 }, // 17 lượt, 4.8★
          avgCriteria: { hdv: 4.8, luu_tru: 4.9, an_uong: 4.7, lich_trinh: 4.8 },
        },
      },
      {
        id: 't4',
        ma_tour: 'SP01',
        ten: 'Sa Pa – Fansipan – Bản Cát Cát',
        loai_tour: 'Núi',
        so_ngay: 3,
        so_dem: 2,
        diem_khoi_hanh: 'Hà Nội',
        phuong_tien: 'Xe giường nằm',
        diem_noi_bat: 'Săn mây đỉnh Fansipan 3.143m, dạo bước ruộng bậc thang Mường Hoa và tìm hiểu văn hóa người H’Mông tại bản Cát Cát.',
        dich_vu_bao_gom: [
          'Xe giường nằm khứ hồi Hà Nội – Sa Pa',
          'Khách sạn 3 sao trung tâm thị xã Sa Pa (2 đêm)',
          '5 bữa chính ẩm thực Tây Bắc và 2 bữa sáng',
          'Vé tham quan bản Cát Cát và HDV bản địa',
        ],
        dich_vu_khong_bao_gom: [
          'Vé cáp treo Fansipan (phụ thu tùy chọn)',
          'Chi tiêu cá nhân và đồ uống',
        ],
        phu_thu: [{ id: 'pt-sp01-fan', ten: 'Vé cáp treo Fansipan khứ hồi', gia: 850000 }],
        chinh_sach_huy: [
          { moc: 'Trước 10 ngày khởi hành', phi: '10%', ghi_chu: 'Phí giữ chỗ xe và phòng' },
          { moc: 'Từ 3 đến 9 ngày trước khởi hành', phi: '50%', ghi_chu: 'Đã xác nhận dịch vụ' },
          { moc: 'Dưới 3 ngày trước khởi hành', phi: '100%', ghi_chu: 'Không hoàn tiền' },
        ],
        trang_thai: 'DANG_HIEN_THI',
        thoi_diem_cap_nhat: '2026-10-25T11:30:00',
        diem_den_id: 'dd2',
        nhan_vien_id: 'nv1',
        base_review_stats: {
          distribution: { 5: 15, 4: 7, 3: 1, 2: 0, 1: 0 }, // 23 lượt, 4.6★
          avgCriteria: { hdv: 4.7, luu_tru: 4.5, an_uong: 4.6, lich_trinh: 4.6 },
        },
      },
      {
        id: 't5',
        ma_tour: 'PQ01',
        ten: 'Phú Quốc – Nam Đảo – Hòn Thơm',
        loai_tour: 'Biển đảo',
        so_ngay: 4,
        so_dem: 3,
        diem_khoi_hanh: 'TP.HCM',
        phuong_tien: 'Máy bay',
        diem_noi_bat: 'Cáp treo vượt biển Hòn Thơm dài nhất thế giới, tắm biển Bãi Sao cát trắng và thưởng thức hải sản chợ đêm Dương Đông.',
        dich_vu_bao_gom: [
          'Vé máy bay khứ hồi TP.HCM – Phú Quốc',
          'Khách sạn 4 sao gần biển (3 đêm)',
          '6 bữa ăn chính và 3 bữa sáng buffet',
          'Vé cáp treo Hòn Thơm và cano tham quan 3 đảo',
        ],
        dich_vu_khong_bao_gom: [
          'Chi tiêu cá nhân, đồ uống ngoài thực đơn',
          'Phụ thu phòng đơn (1.300.000đ)',
        ],
        phu_thu: [{ id: 'pt-pq01-single', ten: 'Phòng đơn (3 đêm)', gia: 1300000 }],
        chinh_sach_huy: [
          { moc: 'Trước 15 ngày khởi hành', phi: '10%', ghi_chu: 'Phí giữ chỗ' },
          { moc: 'Từ 7 đến 14 ngày trước khởi hành', phi: '50%', ghi_chu: 'Đã đặt vé và phòng' },
          { moc: 'Dưới 7 ngày trước khởi hành', phi: '100%', ghi_chu: 'Không hoàn tiền' },
        ],
        trang_thai: 'DANG_HIEN_THI',
        thoi_diem_cap_nhat: '2026-10-27T10:10:00',
        diem_den_id: 'dd3',
        nhan_vien_id: 'nv1',
        base_review_stats: {
          distribution: { 5: 19, 4: 6, 3: 1, 2: 0, 1: 0 }, // 26 lượt, 4.7★
          avgCriteria: { hdv: 4.8, luu_tru: 4.6, an_uong: 4.7, lich_trinh: 4.7 },
        },
      },
      {
        id: 't6',
        ma_tour: 'HL01',
        ten: 'Hạ Long – Hang Sửng Sốt – Đảo Ti Tốp',
        loai_tour: 'Biển',
        so_ngay: 2,
        so_dem: 1,
        diem_khoi_hanh: 'Hà Nội',
        phuong_tien: 'Ô tô',
        diem_noi_bat: 'Trải nghiệm du thuyền gỗ giữa kỳ quan vịnh Hạ Long, khám phá hang Sửng Sốt và ngắm toàn cảnh vịnh từ đỉnh Ti Tốp.',
        dich_vu_bao_gom: [
          'Xe limousine khứ hồi Hà Nội – Hạ Long',
          '1 đêm nghỉ dưỡng trên du thuyền 4 sao',
          '3 bữa chính hải sản + 1 bữa sáng nhẹ',
          'Vé tham quan vịnh Hạ Long và chèo kayak',
        ],
        dich_vu_khong_bao_gom: [
          'Đồ uống trên du thuyền và chi tiêu cá nhân',
          'Tiền tip cho thủy thủ đoàn (tự nguyện)',
        ],
        phu_thu: [{ id: 'pt-hl01-cabin', ten: 'Nâng cấp cabin có ban công riêng', gia: 600000 }],
        chinh_sach_huy: [
          { moc: 'Trước 10 ngày khởi hành', phi: '10%', ghi_chu: 'Phí giữ cabin' },
          { moc: 'Từ 5 đến 9 ngày trước khởi hành', phi: '50%', ghi_chu: 'Chốt suất du thuyền' },
          { moc: 'Dưới 5 ngày trước khởi hành', phi: '100%', ghi_chu: 'Không hoàn tiền' },
        ],
        trang_thai: 'DANG_HIEN_THI',
        thoi_diem_cap_nhat: '2026-10-26T08:45:00',
        diem_den_id: 'dd4',
        nhan_vien_id: 'nv1',
        base_review_stats: {
          distribution: { 5: 10, 4: 7, 3: 1, 2: 0, 1: 0 }, // 18 lượt, 4.5★
          avgCriteria: { hdv: 4.5, luu_tru: 4.6, an_uong: 4.4, lich_trinh: 4.5 },
        },
      },
      {
        id: 't7',
        ma_tour: 'NT01',
        ten: 'Nha Trang – Đảo Điệp Sơn',
        loai_tour: 'Biển đảo',
        so_ngay: 3,
        so_dem: 2,
        diem_khoi_hanh: 'Hà Nội',
        phuong_tien: 'Máy bay',
        diem_noi_bat: 'Khám phá con đường đi bộ giữa biển độc đáo tại Điệp Sơn (đang tạm ngừng mở bán theo mùa gió).',
        dich_vu_bao_gom: ['Vé máy bay khứ hồi', 'Khách sạn 3 sao', '5 bữa ăn chính'],
        dich_vu_khong_bao_gom: ['Chi tiêu cá nhân'],
        phu_thu: [],
        chinh_sach_huy: [{ moc: 'Trước 15 ngày', phi: '10%', ghi_chu: 'Hoàn giữ chỗ' }],
        trang_thai: 'DA_AN',
        thoi_diem_cap_nhat: '2026-10-20T15:00:00',
        diem_den_id: 'dd5',
        nhan_vien_id: 'nv1',
        base_review_stats: null,
      },
    ],
    lich_trinh: [
      // DN01 (4 ngày khớp Hình 5.2)
      {
        id: 'l1', tour_id: 't1', ngay_thu: 1, tieu_de: 'Hà Nội – Đà Nẵng – Cầu Rồng',
        hoat_dong: 'Đón đoàn tại sân bay Nội Bài, bay vào Đà Nẵng. Nhận phòng khách sạn 4 sao gần biển Mỹ Khê, tự do tắm biển buổi chiều. Tối dạo bờ sông Hàn và chiêm ngưỡng Cầu Rồng lên đèn.',
        bua_an: 'Trưa, tối', noi_luu_tru: 'Khách sạn 4 sao Đà Nẵng',
      },
      {
        id: 'l2', tour_id: 't1', ngay_thu: 2, tieu_de: 'Bà Nà Hills – Cầu Vàng',
        hoat_dong: 'Khởi hành sớm lên cáp treo Bà Nà Hills, tham quan Cầu Vàng trong nắng sớm, vườn hoa Le Jardin D’Amour, hầm rượu Debay và Làng Pháp. Ăn trưa buffet trên đỉnh núi, chiều về lại Đà Nẵng nghỉ ngơi.',
        bua_an: 'Sáng, trưa, tối', noi_luu_tru: 'Khách sạn 4 sao Đà Nẵng',
      },
      {
        id: 'l3', tour_id: 't1', ngay_thu: 3, tieu_de: 'Ngũ Hành Sơn – Phố cổ Hội An',
        hoat_dong: 'Buổi sáng khám phá danh thắng Ngũ Hành Sơn, chùa Linh Ứng và làng đá mỹ nghệ Non Nước. Buổi chiều di chuyển vào Phố cổ Hội An, tham quan Chùa Cầu, nhà cổ Phùng Hưng và thưởng thức cao lầu, ngắm đèn lồng sông Hoài.',
        bua_an: 'Sáng, trưa, tối', noi_luu_tru: 'Khách sạn 4 sao Đà Nẵng',
      },
      {
        id: 'l4', tour_id: 't1', ngay_thu: 4, tieu_de: 'Đà Nẵng – Mua sắm đặc sản – Hà Nội',
        hoat_dong: 'Dùng buffet sáng tại khách sạn, tự do tắm biển hoặc mua sắm đặc sản miền Trung tại chợ Hàn. Trả phòng, xe đưa đoàn ra sân bay Đà Nẵng đáp chuyến bay về Hà Nội. Kết thúc chương trình.',
        bua_an: 'Sáng', noi_luu_tru: 'Không',
      },
      // DN02
      { id: 'l5', tour_id: 't2', ngay_thu: 1, tieu_de: 'Hà Nội – Đà Nẵng – Bán đảo Sơn Trà', hoat_dong: 'Đón đoàn tại sân bay Đà Nẵng, tham quan biển Mỹ Khê và dạo phố đêm sông Hàn.', bua_an: 'Trưa, tối', noi_luu_tru: 'Khách sạn 4 sao Đà Nẵng' },
      { id: 'l6', tour_id: 't2', ngay_thu: 2, tieu_de: 'Đà Nẵng – Ngũ Hành Sơn – Hội An', hoat_dong: 'Tham quan Ngũ Hành Sơn buổi sáng và Phố cổ Hội An buổi chiều tối.', bua_an: 'Sáng, trưa, tối', noi_luu_tru: 'Khách sạn 4 sao Đà Nẵng' },
      { id: 'l7', tour_id: 't2', ngay_thu: 3, tieu_de: 'Đèo Hải Vân – Kinh thành Huế', hoat_dong: 'Vượt đèo Hải Vân đến cố đô Huế, tham quan Ngọ Môn và Hoàng thành.', bua_an: 'Sáng, trưa, tối', noi_luu_tru: 'Khách sạn 4 sao Huế' },
      { id: 'l8', tour_id: 't2', ngay_thu: 4, tieu_de: 'Huế – Động Phong Nha', hoat_dong: 'Khởi hành đi Quảng Bình, đi thuyền khám phá Động Phong Nha.', bua_an: 'Sáng, trưa, tối', noi_luu_tru: 'Khách sạn 4 sao Huế' },
      { id: 'l9', tour_id: 't2', ngay_thu: 5, tieu_de: 'Huế – Đà Nẵng – Hà Nội', hoat_dong: 'Tự do mua sắm mè xửng, đưa đoàn ra sân bay về Hà Nội.', bua_an: 'Sáng, trưa', noi_luu_tru: 'Không' },
      // DN03
      { id: 'l10', tour_id: 't3', ngay_thu: 1, tieu_de: 'Check-in Resort 5 sao Mỹ Khê', hoat_dong: 'Xe riêng đón tại sân bay, nghỉ dưỡng tại hồ bơi vô cực và thưởng thức trà chiều hướng biển.', bua_an: 'Tối', noi_luu_tru: 'Resort 5 sao Mỹ Khê' },
      { id: 'l11', tour_id: 't3', ngay_thu: 2, tieu_de: 'Thư giãn biển & Dạo đêm Cầu Rồng', hoat_dong: 'Ngày tự do nghỉ dưỡng tại bãi biển riêng, chiều tham quan Cầu Rồng và dùng bữa tối hải sản.', bua_an: 'Sáng, tối', noi_luu_tru: 'Resort 5 sao Mỹ Khê' },
      { id: 'l12', tour_id: 't3', ngay_thu: 3, tieu_de: 'Trả phòng – Về Hà Nội', hoat_dong: 'Ăn sáng buffet, trả phòng lúc 12:00, xe riêng đưa ra sân bay.', bua_an: 'Sáng', noi_luu_tru: 'Không' },
      // SP01
      { id: 'l13', tour_id: 't4', ngay_thu: 1, tieu_de: 'Hà Nội – Sa Pa – Bản Cát Cát', hoat_dong: 'Di chuyển xe giường nằm lên Sa Pa, chiều đi bộ khám phá bản Cát Cát.', bua_an: 'Trưa, tối', noi_luu_tru: 'Khách sạn 3 sao Sa Pa' },
      { id: 'l14', tour_id: 't4', ngay_thu: 2, tieu_de: 'Chinh phục Fansipan – Thung lũng Mường Hoa', hoat_dong: 'Sáng chinh phục đỉnh Fansipan, chiều tham quan ruộng bậc thang Mường Hoa.', bua_an: 'Sáng, trưa, tối', noi_luu_tru: 'Khách sạn 3 sao Sa Pa' },
      { id: 'l15', tour_id: 't4', ngay_thu: 3, tieu_de: 'Chợ Sa Pa – Về Hà Nội', hoat_dong: 'Mua sắm thổ cẩm, đồ khô Tây Bắc và lên xe về Hà Nội.', bua_an: 'Sáng, trưa', noi_luu_tru: 'Không' },
      // PQ01
      { id: 'l16', tour_id: 't5', ngay_thu: 1, tieu_de: 'TP.HCM – Phú Quốc – Chợ đêm', hoat_dong: 'Đáp chuyến bay ra đảo ngọc, nhận phòng và dạo chợ đêm Dương Đông.', bua_an: 'Trưa, tối', noi_luu_tru: 'Khách sạn 4 sao Phú Quốc' },
      { id: 'l17', tour_id: 't5', ngay_thu: 2, tieu_de: 'Cáp treo Hòn Thơm – Cano 3 đảo', hoat_dong: 'Trải nghiệm cáp treo vượt biển và lặn ngắm san hô.', bua_an: 'Sáng, trưa, tối', noi_luu_tru: 'Khách sạn 4 sao Phú Quốc' },
      { id: 'l18', tour_id: 't5', ngay_thu: 3, tieu_de: 'Bãi Sao – Hoàng hôn biển Tây', hoat_dong: 'Tắm biển Bãi Sao cát trắng, thưởng thức hoàng hôn rực rỡ.', bua_an: 'Sáng, trưa, tối', noi_luu_tru: 'Khách sạn 4 sao Phú Quốc' },
      { id: 'l19', tour_id: 't5', ngay_thu: 4, tieu_de: 'Mua đặc sản – Về TP.HCM', hoat_dong: 'Tham quan nhà thùng nước mắm, tiễn sân bay.', bua_an: 'Sáng', noi_luu_tru: 'Không' },
      // HL01
      { id: 'l20', tour_id: 't6', ngay_thu: 1, tieu_de: 'Hà Nội – Du thuyền – Hang Sửng Sốt', hoat_dong: 'Lên du thuyền 4 sao, ăn trưa hải sản trên vịnh và tham quan Hang Sửng Sốt.', bua_an: 'Trưa, tối', noi_luu_tru: 'Du thuyền 4 sao Vịnh Hạ Long' },
      { id: 'l21', tour_id: 't6', ngay_thu: 2, tieu_de: 'Đảo Ti Tốp – Về Hà Nội', hoat_dong: 'Ngắm bình minh trên boong tàu, leo đảo Ti Tốp và trở về Hà Nội.', bua_an: 'Sáng, trưa', noi_luu_tru: 'Không' },
    ],
    lich_trinh_diem_tham_quan: [
      // DN01 (khớp Hình 5.2: l1 -> Cầu Rồng, l2 -> Bà Nà Hills, l3 -> Ngũ Hành Sơn + Phố cổ Hội An, l4 -> không điểm mới)
      { lich_trinh_id: 'l1', diem_tham_quan_id: 'p1' },
      { lich_trinh_id: 'l2', diem_tham_quan_id: 'p2' },
      { lich_trinh_id: 'l3', diem_tham_quan_id: 'p3' },
      { lich_trinh_id: 'l3', diem_tham_quan_id: 'p4' },
      // DN02
      { lich_trinh_id: 'l5', diem_tham_quan_id: 'p8' },
      { lich_trinh_id: 'l6', diem_tham_quan_id: 'p3' },
      { lich_trinh_id: 'l6', diem_tham_quan_id: 'p4' },
      { lich_trinh_id: 'l7', diem_tham_quan_id: 'p6' },
      { lich_trinh_id: 'l8', diem_tham_quan_id: 'p7' },
      // DN03
      { lich_trinh_id: 'l10', diem_tham_quan_id: 'p8' },
      { lich_trinh_id: 'l11', diem_tham_quan_id: 'p1' },
      // SP01
      { lich_trinh_id: 'l13', diem_tham_quan_id: 'p11' },
      { lich_trinh_id: 'l14', diem_tham_quan_id: 'p9' },
      { lich_trinh_id: 'l14', diem_tham_quan_id: 'p10' },
      // PQ01
      { lich_trinh_id: 'l16', diem_tham_quan_id: 'p14' },
      { lich_trinh_id: 'l17', diem_tham_quan_id: 'p12' },
      { lich_trinh_id: 'l18', diem_tham_quan_id: 'p13' },
      // HL01
      { lich_trinh_id: 'l20', diem_tham_quan_id: 'p15' },
      { lich_trinh_id: 'l21', diem_tham_quan_id: 'p16' },
    ],
    tu_lieu: [
      // DN01 (4 ảnh + 1 video highlight)
      { id: 'a1', tour_id: 't1', loai: 'ANH', duong_dan: 'assets/media/dn01-cover.webp', chu_thich: 'Cầu Vàng Bà Nà Hills trong nắng sớm', la_anh_bia: true },
      { id: 'a2', tour_id: 't1', loai: 'ANH', duong_dan: 'assets/media/dn01-hoian.webp', chu_thich: 'Phố cổ Hội An rực rỡ đèn lồng bên sông Hoài', la_anh_bia: false },
      { id: 'a3', tour_id: 't1', loai: 'ANH', duong_dan: 'assets/media/dn01-nguhanhson.webp', chu_thich: 'Danh thắng Ngũ Hành Sơn nhìn ra biển Mỹ Khê', la_anh_bia: false },
      { id: 'a4', tour_id: 't1', loai: 'ANH', duong_dan: 'assets/media/dn01-caurong.webp', chu_thich: 'Cầu Rồng lung linh bên bờ sông Hàn buổi tối', la_anh_bia: false },
      { id: 'a5', tour_id: 't1', loai: 'VIDEO', duong_dan: 'assets/media/videos/dn01-bana.mp4', poster: 'assets/media/dn01-cover.webp', captions: 'assets/media/videos/dn01-bana.vtt', chu_thich: 'Video tổng hợp hành trình Đà Nẵng – Hội An – Bà Nà', la_anh_bia: false },
      // DN02
      { id: 'a6', tour_id: 't2', loai: 'ANH', duong_dan: 'assets/media/dn02-hue.webp', chu_thich: 'Ngọ Môn Kinh thành Huế cổ kính', la_anh_bia: true },
      { id: 'a7', tour_id: 't2', loai: 'ANH', duong_dan: 'assets/media/dn01-hoian.webp', chu_thich: 'Phố cổ Hội An buổi hoàng hôn', la_anh_bia: false },
      { id: 'a8', tour_id: 't2', loai: 'ANH', duong_dan: 'assets/media/dn01-caurong.webp', chu_thich: 'Đà Nẵng về đêm bên sông Hàn', la_anh_bia: false },
      // DN03
      { id: 'a9', tour_id: 't3', loai: 'ANH', duong_dan: 'assets/media/dn03-resort.webp', chu_thich: 'Hồ bơi vô cực resort 5 sao bên biển Mỹ Khê', la_anh_bia: true },
      { id: 'a10', tour_id: 't3', loai: 'ANH', duong_dan: 'assets/media/dn01-caurong.webp', chu_thich: 'Toàn cảnh Cầu Rồng Đà Nẵng', la_anh_bia: false },
      { id: 'a11', tour_id: 't3', loai: 'ANH', duong_dan: 'assets/media/dn01-nguhanhson.webp', chu_thich: 'Biển Mỹ Khê nhìn từ Ngũ Hành Sơn', la_anh_bia: false },
      // SP01
      { id: 'a12', tour_id: 't4', loai: 'ANH', duong_dan: 'assets/media/sp01-sapa.webp', chu_thich: 'Ruộng bậc thang thung lũng Mường Hoa, Sa Pa', la_anh_bia: true },
      // PQ01
      { id: 'a13', tour_id: 't5', loai: 'ANH', duong_dan: 'assets/media/pq01-phuquoc.webp', chu_thich: 'Hoàng hôn vàng trên bãi biển Phú Quốc', la_anh_bia: true },
      // HL01
      { id: 'a14', tour_id: 't6', loai: 'ANH', duong_dan: 'assets/media/hl01-halong.webp', chu_thich: 'Du thuyền gỗ trên Vịnh Hạ Long', la_anh_bia: true },
      // NT01 (ẩn)
      { id: 'a15', tour_id: 't7', loai: 'ANH', duong_dan: 'assets/media/dn04-culaocham.webp', chu_thich: 'Biển xanh Nha Trang', la_anh_bia: true },
    ],
    dot_khoi_hanh: [
      // DN01
      {
        id: 'd1', tour_id: 't1', ngay_di: '2026-11-20', ngay_ve: '2026-11-23',
        gia_nguoi_lon: 5490000, gia_tre_em: 4120000, gia_em_be: 1000000,
        so_cho_toi_da: 30, so_cho_con_trong: 12, trang_thai: 'MO_BAN',
      },
      {
        id: 'd4', tour_id: 't1', ngay_di: '2026-11-27', ngay_ve: '2026-11-30',
        gia_nguoi_lon: 5490000, gia_tre_em: 4120000, gia_em_be: 1000000,
        so_cho_toi_da: 25, so_cho_con_trong: 0, trang_thai: 'HET_CHO',
      },
      {
        id: 'd_old', tour_id: 't1', ngay_di: '2026-10-10', ngay_ve: '2026-10-13',
        gia_nguoi_lon: 5290000, gia_tre_em: 3990000, gia_em_be: 950000,
        so_cho_toi_da: 25, so_cho_con_trong: 0, trang_thai: 'DA_DONG',
      },
      // DN02 (gần ngày 20/11 là d2 HẾT CHỖ — chuẩn kịch bản 5.1 & ngoại lệ 3b)
      {
        id: 'd2', tour_id: 't2', ngay_di: '2026-11-21', ngay_ve: '2026-11-25',
        gia_nguoi_lon: 5990000, gia_tre_em: 4490000, gia_em_be: 1100000,
        so_cho_toi_da: 25, so_cho_con_trong: 0, trang_thai: 'HET_CHO',
      },
      // DN03
      {
        id: 'd3', tour_id: 't3', ngay_di: '2026-11-20', ngay_ve: '2026-11-22',
        gia_nguoi_lon: 8900000, gia_tre_em: 6680000, gia_em_be: 1500000,
        so_cho_toi_da: 20, so_cho_con_trong: 6, trang_thai: 'MO_BAN',
      },
      // SP01
      {
        id: 'd5', tour_id: 't4', ngay_di: '2026-11-28', ngay_ve: '2026-11-30',
        gia_nguoi_lon: 3490000, gia_tre_em: 2620000, gia_em_be: 600000,
        so_cho_toi_da: 28, so_cho_con_trong: 14, trang_thai: 'MO_BAN',
      },
      // PQ01
      {
        id: 'd6', tour_id: 't5', ngay_di: '2026-12-04', ngay_ve: '2026-12-07',
        gia_nguoi_lon: 6790000, gia_tre_em: 5090000, gia_em_be: 1200000,
        so_cho_toi_da: 24, so_cho_con_trong: 8, trang_thai: 'MO_BAN',
      },
      // HL01
      {
        id: 'd7', tour_id: 't6', ngay_di: '2026-11-22', ngay_ve: '2026-11-23',
        gia_nguoi_lon: 2890000, gia_tre_em: 2150000, gia_em_be: 500000,
        so_cho_toi_da: 30, so_cho_con_trong: 18, trang_thai: 'MO_BAN',
      },
      {
        id: 'd7_old', tour_id: 't6', ngay_di: '2026-10-18', ngay_ve: '2026-10-19',
        gia_nguoi_lon: 2790000, gia_tre_em: 2090000, gia_em_be: 450000,
        so_cho_toi_da: 25, so_cho_con_trong: 0, trang_thai: 'DA_DONG',
      },
    ],
    don_dat_tour: [
      // Đơn lịch sử của anh Hùng (gắn với DN01 để chứng minh S-4.1a: không cho xóa tour đã có đơn)
      {
        id: 'o_hung',
        ma_don: 'LV-261001-0112',
        ngay_dat: '2026-10-01T08:30:00',
        so_nguoi_lon: 2,
        so_tre_em: 0,
        so_em_be: 0,
        phu_thu_da_chon: [],
        tong_tien: 10580000,
        han_thanh_toan: '2026-10-02T08:30:00',
        trang_thai: 'HOAN_THANH',
        khach_hang_id: 'kh2',
        dot_khoi_hanh_id: 'd_old',
      },
      // Đơn lịch sử thứ 2 cho đánh giá g2 trên DN01
      {
        id: 'o_g2',
        ma_don: 'LV-261003-0124',
        ngay_dat: '2026-10-03T10:15:00',
        so_nguoi_lon: 1,
        so_tre_em: 0,
        so_em_be: 0,
        phu_thu_da_chon: [{ ten: 'Phòng đơn (ngủ riêng 3 đêm)', gia: 1200000 }],
        tong_tien: 6490000,
        han_thanh_toan: '2026-10-04T10:15:00',
        trang_thai: 'HOAN_THANH',
        khach_hang_id: 'kh1',
        dot_khoi_hanh_id: 'd_old',
      },
      // Đơn HL01 đã hoàn thành nhưng chưa đánh giá của chị Lan (để demo nhanh UC04)
      {
        id: 'o_lan_hl',
        ma_don: 'LV-261012-0141',
        ngay_dat: '2026-10-12T15:00:00',
        so_nguoi_lon: 2,
        so_tre_em: 0,
        so_em_be: 0,
        phu_thu_da_chon: [],
        tong_tien: 5580000,
        han_thanh_toan: '2026-10-13T15:00:00',
        trang_thai: 'HOAN_THANH',
        khach_hang_id: 'kh1',
        dot_khoi_hanh_id: 'd7_old',
      },
    ],
    hanh_khach: [
      { id: 'h_hung1', don_id: 'o_hung', ho_ten: 'Nguyễn Mạnh Hùng', ngay_sinh: '1989-04-12', so_giay_to: '001089004512' },
      { id: 'h_hung2', don_id: 'o_hung', ho_ten: 'Trần Thu Trang', ngay_sinh: '1991-08-22', so_giay_to: '001191009911' },
      { id: 'h_g2', don_id: 'o_g2', ho_ten: 'Nguyễn Thị Lan', ngay_sinh: '1990-09-03', so_giay_to: '001190067890' },
      { id: 'h_hl1', don_id: 'o_lan_hl', ho_ten: 'Nguyễn Thị Lan', ngay_sinh: '1990-09-03', so_giay_to: '001190067890' },
      { id: 'h_hl2', don_id: 'o_lan_hl', ho_ten: 'Trần Văn Nam', ngay_sinh: '1988-05-12', so_giay_to: '001088012345' },
    ],
    thanh_toan: [
      { id: 'tt_hung', don_id: 'o_hung', hinh_thuc: 'Chuyển khoản', so_tien: 10580000, thoi_diem: '2026-10-01T09:05:00' },
      { id: 'tt_g2', don_id: 'o_g2', hinh_thuc: 'Thanh toán tại văn phòng', so_tien: 6490000, thoi_diem: '2026-10-03T11:20:00' },
      { id: 'tt_hl', don_id: 'o_lan_hl', hinh_thuc: 'Chuyển khoản', so_tien: 5580000, thoi_diem: '2026-10-12T15:25:00' },
    ],
    danh_gia: [
      {
        id: 'g1',
        don_id: 'o_hung',
        tour_id: 't1',
        ten_khach: 'Nguyễn Mạnh Hùng',
        so_sao: 5,
        diem_huong_dan_vien: 5,
        diem_luu_tru: 5,
        diem_an_uong: 5,
        diem_lich_trinh: 5,
        nhan_xet: 'HDV nhiệt tình, lịch trình đúng như mô tả, bữa ăn phong phú và khách sạn sạch đẹp. Gia đình mình rất hài lòng.',
        ngay_gui: '2026-10-15T19:40:00',
        phan_hoi: 'Cảm ơn anh Hùng đã đồng hành cùng LV Travel!',
        trang_thai: 'CONG_KHAI',
        ly_do_an: '',
        nguoi_phan_hoi_id: 'nv1',
        nguoi_an_id: null,
      },
      {
        id: 'g2',
        don_id: 'o_g2',
        tour_id: 't1',
        ten_khach: 'Nguyễn Thị Lan',
        so_sao: 4,
        diem_huong_dan_vien: 4,
        diem_luu_tru: 4,
        diem_an_uong: 3,
        diem_lich_trinh: 4,
        nhan_xet: 'Khách sạn tốt, lịch trình hợp lý nhưng bữa tối ngày 2 hơi đơn điệu. Rất mong công ty cải thiện thêm.',
        ngay_gui: '2026-10-22T20:10:00',
        phan_hoi: '',
        trang_thai: 'CONG_KHAI',
        ly_do_an: '',
        nguoi_phan_hoi_id: null,
        nguoi_an_id: null,
      },
    ],
    anh_danh_gia: [
      { id: 'adg1', danh_gia_id: 'g1', duong_dan: 'assets/media/review-hung-1.webp' },
      { id: 'adg2', danh_gia_id: 'g1', duong_dan: 'assets/media/review-hung-2.webp' },
    ],
  };
}

/** Mẫu tour DN04 chuẩn kịch bản 5.5 để demo nhanh trong Admin Tour Editor */
export const DN04_TEMPLATE = {
  ma_tour: 'DN04',
  ten: 'Đà Nẵng – Cù Lao Chàm – Hội An',
  diem_den_id: 'dd1',
  loai_tour: 'Biển đảo',
  so_ngay: 3,
  so_dem: 2,
  diem_khoi_hanh: 'Hà Nội',
  phuong_tien: 'Máy bay',
  diem_noi_bat: 'Lặn ngắm san hô Cù Lao Chàm, thưởng thức hải sản tươi trên đảo và dạo Phố cổ Hội An về đêm.',
  dich_vu_bao_gom: [
    'Vé máy bay khứ hồi Hà Nội – Đà Nẵng',
    'Khách sạn 4 sao gần biển (2 đêm)',
    'Cano cao tốc khứ hồi ra đảo Cù Lao Chàm',
    '5 bữa chính theo chương trình và hướng dẫn viên suốt tuyến',
  ],
  dich_vu_khong_bao_gom: [
    'Chi tiêu cá nhân và đồ uống gọi thêm',
    'Phí thuê đồ lặn chuyên nghiệp tự chọn',
  ],
  phu_thu: [{ id: 'pt-dn04-single', ten: 'Phòng đơn (2 đêm)', gia: 900000 }],
  chinh_sach_huy: [
    { moc: 'Trước 15 ngày khởi hành', phi: '10%', ghi_chu: 'Hoàn giữ chỗ theo quy định' },
    { moc: 'Từ 7 đến 14 ngày trước khởi hành', phi: '50%', ghi_chu: 'Đã chốt vé cano và phòng' },
    { moc: 'Dưới 7 ngày trước khởi hành', phi: '100%', ghi_chu: 'Không hoàn tiền' },
  ],
  lich_trinh: [
    {
      ngay_thu: 1,
      tieu_de: 'Hà Nội – Đà Nẵng – Hội An',
      hoat_dong: 'Đón đoàn tại sân bay Đà Nẵng, di chuyển vào Phố cổ Hội An nhận phòng và tham quan buổi tối.',
      bua_an: 'Trưa, tối',
      noi_luu_tru: 'Khách sạn 4 sao Hội An',
      diem_tham_quan_ids: ['p4'],
    },
    {
      ngay_thu: 2,
      tieu_de: 'Khám phá biển đảo Cù Lao Chàm',
      hoat_dong: 'Đi cano cao tốc ra đảo Cù Lao Chàm, tắm biển, lặn ngắm san hô và dùng bữa trưa hải sản.',
      bua_an: 'Sáng, trưa, tối',
      noi_luu_tru: 'Khách sạn 4 sao Hội An',
      diem_tham_quan_ids: ['p5'],
    },
    {
      ngay_thu: 3,
      tieu_de: 'Đà Nẵng – Cầu Rồng – Hà Nội',
      hoat_dong: 'Check-in Cầu Rồng, mua đặc sản Đà Nẵng và đáp chuyến bay về Hà Nội.',
      bua_an: 'Sáng',
      noi_luu_tru: 'Không',
      diem_tham_quan_ids: ['p1'],
    },
  ],
  tu_lieu: [
    { loai: 'ANH', duong_dan: 'assets/media/dn04-culaocham.webp', chu_thich: 'Bãi biển xanh ngọc đảo Cù Lao Chàm', la_anh_bia: true },
    { loai: 'ANH', duong_dan: 'assets/media/dn01-hoian.webp', chu_thich: 'Phố cổ Hội An buổi hoàng hôn', la_anh_bia: false },
    { loai: 'ANH', duong_dan: 'assets/media/dn01-caurong.webp', chu_thich: 'Cầu Rồng bên bờ sông Hàn', la_anh_bia: false },
    { loai: 'VIDEO', duong_dan: 'assets/media/videos/dn04-culaocham.mp4', poster: 'assets/media/dn04-culaocham.webp', captions: 'assets/media/videos/dn04-culaocham.vtt', chu_thich: 'Video giới thiệu hành trình Cù Lao Chàm', la_anh_bia: false },
  ],
  dot_khoi_hanh: [
    {
      ngay_di: '2026-12-05',
      ngay_ve: '2026-12-07',
      gia_nguoi_lon: 4290000,
      gia_tre_em: 3200000,
      gia_em_be: 800000,
      so_cho_toi_da: 20,
      so_cho_con_trong: 20,
      trang_thai: 'MO_BAN',
    },
  ],
};

export const LOCAL_MEDIA_LIBRARY = [
  { loai: 'ANH', duong_dan: 'assets/media/dn04-culaocham.webp', chu_thich: 'Cù Lao Chàm nước xanh trong vắt' },
  { loai: 'ANH', duong_dan: 'assets/media/dn01-cover.webp', chu_thich: 'Cầu Vàng Bà Nà Hills' },
  { loai: 'ANH', duong_dan: 'assets/media/dn01-hoian.webp', chu_thich: 'Phố cổ Hội An đèn lồng' },
  { loai: 'ANH', duong_dan: 'assets/media/dn01-nguhanhson.webp', chu_thich: 'Danh thắng Ngũ Hành Sơn' },
  { loai: 'ANH', duong_dan: 'assets/media/dn01-caurong.webp', chu_thich: 'Cầu Rồng Đà Nẵng về đêm' },
  { loai: 'ANH', duong_dan: 'assets/media/dn02-hue.webp', chu_thich: 'Kinh thành Huế' },
  { loai: 'ANH', duong_dan: 'assets/media/dn03-resort.webp', chu_thich: 'Resort 5 sao Mỹ Khê' },
  { loai: 'ANH', duong_dan: 'assets/media/sp01-sapa.webp', chu_thich: 'Sa Pa – Mường Hoa' },
  { loai: 'ANH', duong_dan: 'assets/media/pq01-phuquoc.webp', chu_thich: 'Hoàng hôn Phú Quốc' },
  { loai: 'ANH', duong_dan: 'assets/media/hl01-halong.webp', chu_thich: 'Vịnh Hạ Long' },
  { loai: 'VIDEO', duong_dan: 'assets/media/videos/dn04-culaocham.mp4', poster: 'assets/media/dn04-culaocham.webp', captions: 'assets/media/videos/dn04-culaocham.vtt', chu_thich: 'Video Cù Lao Chàm' },
  { loai: 'VIDEO', duong_dan: 'assets/media/videos/dn01-bana.mp4', poster: 'assets/media/dn01-cover.webp', captions: 'assets/media/videos/dn01-bana.vtt', chu_thich: 'Video Bà Nà – Hội An' },
];
