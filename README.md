# LV Travel — Website Quản lý và Đặt tour Du lịch (Prototype UI)

Prototype giao diện Web **đa trang (MPA)** bằng **HTML5, CSS thuần hiện đại và JavaScript ES Modules thuần** cho bài tập lớn học phần *Phân tích và thiết kế hệ thống* (Trường CNTT&TT, Đại học Bách khoa Hà Nội — Lớp `172888`).

## Điểm nổi bật

- **2 giá trị cốt lõi:**
  - **Nội dung đa dạng:** thư viện ảnh/video (`loading="lazy"`, phụ đề WebVTT), lịch trình chi tiết từng ngày (`<details>`), bản đồ hành trình **Leaflet + OpenStreetMap** có **fallback SVG tương tác theo tọa độ thật** khi offline.
  - **Minh bạch tuyệt đối:** bảng giá trọn gói theo 3 đối tượng (`Người lớn`, `Trẻ em`, `Em bé`), tách bạch dịch vụ bao gồm / không bao gồm, phụ thu, chính sách hủy theo mốc, chỗ trống theo thời gian thực và đánh giá xác thực gắn nhãn **`"Đã đi tour"`**.
- **Đầy đủ 5 ca sử dụng cốt lõi (`UC01`–`UC05`) + Đăng nhập/Đăng ký**, máy trạng thái Đơn Đặt Tour (Hình 6.1) và 12 bất biến (`BB01`–`BB12`), đồng bộ dữ liệu mẫu Chương 5 qua `localStorage`.
- **Chạy được khi mất mạng (Offline-ready):** toàn bộ ảnh, video highlight, font `Be Vietnam Pro` và thư viện Leaflet được đóng gói local trong `assets/`.

## Cấu trúc chính

- `index.html`, `tours.html` — `UC01`: Trang chủ, tìm kiếm, lọc và sắp xếp tour
- `tour-detail.html` — `UC02`: Chi tiết tour đa phương tiện, bản đồ & minh bạch
- `auth.html`, `booking.html` — Đăng nhập/Đăng ký & `UC03`: Đặt tour 4 bước, thanh toán mô phỏng
- `my-trips.html`, `admin/reviews.html` — `UC04`: Chuyến đi đã đặt, đánh giá, phản hồi & ẩn vi phạm
- `admin/tours.html`, `admin/tour-editor.html` — `UC05`: Quản lý tour, đợt khởi hành, checklist công khai & xem trước
- `HUONG-DAN-DEMO.md` — Hướng dẫn chạy và kịch bản demo từng bước trước giảng viên

## Chạy thử trên máy

```powershell
python -m http.server 8080
```

Mở trình duyệt tại `http://localhost:8080`. Xem hướng dẫn chi tiết từng kịch bản trong [HUONG-DAN-DEMO.md](./HUONG-DAN-DEMO.md).
