# HƯỚNG DẪN SỬ DỤNG & DEMO GIAO DIỆN — LV TRAVEL

> Tài liệu hướng dẫn trình bày trực tiếp trước giảng viên học phần **Phân tích và thiết kế hệ thống** (Trường CNTT&TT, Đại học Bách khoa Hà Nội — Mã lớp `172888`).  
> Phiên bản này là **Prototype Web đa trang (MPA)** bằng HTML5, CSS thuần hiện đại và JavaScript ES Modules thuần — chạy trực tiếp không cần cài đặt thư viện hay backend, có dữ liệu đồng bộ qua `localStorage` và chạy mượt cả khi **mất mạng (Offline)**.

---

## 1. Cách khởi chạy nhanh (30 giây)

Vì giao diện dùng **ES Modules** (`<script type="module">`), bạn **không mở trực tiếp** bằng cách click đúp file `.html` (`file://`), mà cần mở qua một máy chủ HTTP cục bộ bất kỳ:

- **Cách 1 — Python (khuyên dùng):**
  ```powershell
  python -m http.server 8080
  ```
  Sau đó mở trình duyệt tại: `http://localhost:8080`
- **Cách 2 — Node.js:**
  ```powershell
  npx.cmd serve .
  ```
- **Cách 3 — VS Code:** Cài tiện ích **Live Server**, chuột phải vào `index.html` → chọn **Open with Live Server**.

---

## 2. Giới thiệu công cụ **Demo Switcher** (nút biểu tượng nhỏ góc dưới bên phải)

Để giao diện trông như website thương mại thực tế sẵn sàng đưa vào sử dụng, nút công cụ demo đã được thu gọn thành **một biểu tượng thanh trượt tròn nhỏ, kín đáo ở góc dưới bên phải** (không hiện chữ; rê chuột vào sẽ hiện rõ). Khi cần demo nhanh, bấm vào nút đó để mở bảng điều khiển gồm:

1. **Chuyển nhanh vai trò:**
   - **Khách vãng lai** (chưa đăng nhập)
   - **Chị Lan (Khách hàng)** — `lan.nguyen@gmail.com` / `123456`
   - **Anh Minh (NV03 — Nhân viên điều hành)** — `minh.lv@lvtravel.vn` / `admin123`
2. **Tiện ích điền nhanh theo trang hiện tại:**
   - Khi đang ở **`booking.html`**: nút **`Điền nhanh hành khách mẫu (2 NL + 1 TE)`**
   - Khi đang ở **`admin/tour-editor.html`**: nút **`Điền nhanh mẫu tour DN04`**
3. **Kích hoạt máy trạng thái Đơn Đặt Tour (Hình 6.1):**
   - *Ghi nhận thanh toán đơn chờ gần nhất* → `Chờ thanh toán` sang `Đã thanh toán`
   - *Giả lập hết 24h → Hủy & hoàn chỗ (`9a`)* → `Chờ thanh toán` sang `Đã hủy` và **cộng lại số chỗ cho đợt khởi hành**
   - *Kết thúc chuyến đi → Mở đánh giá* → `Đã thanh toán` sang `Hoàn thành — Chưa đánh giá`
4. **Tình huống đặc biệt:**
   - *Giả lập hết chỗ khi chốt đơn (`UC03 8a`)*: kiểm chứng chống bán vượt chỗ đồng thời (không hiện banner lộ thiên trên trang đặt tour)
   - *Chế độ bản đồ Offline (SVG tọa độ)*: chứng minh bản đồ vẫn hoạt động khi mất Internet
5. **Đặt lại dữ liệu gốc Chương 5:** đưa toàn bộ dữ liệu về đúng trạng thái ban đầu trước khi thuyết trình lượt mới.

> **Mẹo trước giờ demo:** Luôn bấm **`Đặt lại dữ liệu gốc Chương 5`** một lần để đảm bảo số chỗ của `DN01` là `12/30`, số lượt đánh giá là `36 (4.7★)` và chưa có `DN04`.

---

## 3. Kịch bản Demo liên hoàn theo Chương 5 báo cáo (7–10 phút)

### Kịch bản 5.1 — `UC01`: Tìm kiếm, lọc & sắp xếp tour (Khách vãng lai)
1. Tại **`index.html`**, giới thiệu ngắn 2 giá trị cốt lõi của LV Travel: **Nội dung đa dạng** và **Minh bạch tuyệt đối**.
2. Ở thanh tìm kiếm, nhập **`Đà Nẵng`**, chọn ngày khởi hành **`20/11/2026`**, bấm **`Tìm tour`**.
3. Chỉ cho giảng viên xem 3 kết quả trả về:
   - **`DN01`** — Đà Nẵng – Hội An – Bà Nà (`5.490.000đ`, **còn 12 chỗ**, `4.7★ / 36 đánh giá`).
   - **`DN02`** — Đà Nẵng – Huế – Phong Nha (`5.990.000đ`, nhãn đỏ **`Hết chỗ`** — **minh họa ngoại lệ `3b`: không ẩn tour đã hết chỗ**).
   - **`DN03`** — Đà Nẵng nghỉ dưỡng 5 sao (`8.900.000đ`, còn 6 chỗ, `4.8★`).
4. Ở cột **Bộ lọc kết quả (`S-1`)**, chọn **`Tối đa 6.000.000đ`** → bấm **`Áp dụng bộ lọc`** → `DN03` bị loại, còn `DN01` và `DN02`.
5. Ở mục **Sắp xếp (`S-2`)**, chọn **`Điểm đánh giá cao nhất`** → **`DN01` (4.7★)** xếp trước **`DN02` (4.5★)**.
6. *(Demo thêm ngoại lệ `3a`)*: gõ điểm đến không có kết quả (vd: `Côn Đảo`) → hệ thống hiện trạng thái rỗng thân thiện kèm **gợi ý các tour đang mở bán**.

### Kịch bản 5.2 — `UC02`: Xem chi tiết tour đa phương tiện & minh bạch
1. Bấm vào tour **`DN01`** (mở `tour-detail.html?ma=DN01`).
2. **Thư viện ảnh/video:** lướt qua carousel ảnh (bấm vào ảnh để phóng to bằng `<dialog>` Lightbox), chuyển sang **slide Video** có phụ đề tiếng Việt.
3. **Lịch trình & Bản đồ tọa độ:**
   - Mở/đóng từng ngày lịch trình (`<details>` không độc quyền) hoặc bấm **`Mở rộng tất cả`**.
   - Bấm chip điểm tham quan (vd `Bà Nà Hills`, `Phố cổ Hội An`) → bản đồ tự **focus đến đúng tọa độ**.
   - Bấm nút **`Chế độ sơ đồ`** trên góc bản đồ để minh họa **fallback SVG dựng từ tọa độ thật (`vi_do`, `kinh_do`) khi mất mạng**.
4. **Bảng đợt khởi hành & giá minh bạch:**
   - Đợt **`20/11/2026`** đang mở bán (`12/30` chỗ), giá công khai cho cả 3 đối tượng (`Người lớn 5.490.000đ`, `Trẻ em 4.120.000đ`, `Em bé 1.000.000đ`).
   - Đợt **`27/11/2026`** hiển thị **`Hết chỗ`** và đợt **`10/10/2026`** hiển thị **`Đã khởi hành`** — nút đặt bị khóa (**ngoại lệ `4a`**).
5. **Khối minh bạch chi phí:** chỉ rõ bố cục 2 cột **`Dịch vụ bao gồm` (✓)** vs **`Dịch vụ không bao gồm` (✕)**, **`Phụ thu phòng đơn +1.200.000đ`** và **3 mốc chính sách hủy**.
6. **Đánh giá xác thực (`"Đã đi tour"`):** điểm trung bình **`4.7 / 5.0` trên `36` đánh giá** (có phân bố 5→1 sao và 4 tiêu chí). Lọc **`5 sao`** → hiện đánh giá anh Hùng kèm **2 ảnh thực tế** và khung **Phản hồi từ LV Travel**.

### Kịch bản 5.3 — `UC03`: Đặt tour 4 bước & Thanh toán
1. Tại bảng đợt khởi hành của `DN01`, bấm **`Chọn đặt`** ở đợt **`20/11/2026`**.
2. Vì đang chưa đăng nhập, hệ thống hiển thị thông báo ngắn gọn trung lập: **`"Vui lòng đăng nhập để tiếp tục sử dụng dịch vụ"`** (không lộ thuật ngữ đặc tả). Bấm **`Đăng nhập`** và nhập **`lan.nguyen@gmail.com` / `123456`** (hoặc dùng nút tròn nhỏ góc dưới bên phải để chuyển nhanh) → tự động quay lại trang đặt tour.
3. **Bước 1 — Số lượng khách:** giữ mặc định **`2 Người lớn + 1 Trẻ em + 0 Em bé`**. *(Có thể thử bấm tăng lên `> 12` để demo cảnh báo **`3a` vượt số chỗ trống** rồi giảm lại.)* → Bấm **`Tiếp tục`**.
4. **Bước 2 — Hành khách & phụ thu:** nhập thủ công hoặc mở nút tròn nhỏ góc dưới bên phải → bấm **`Điền nhanh hành khách mẫu (2 NL + 1 TE)`** (điền đủ 3 hành khách khớp `BB07`). *(Có thể thử đổi năm sinh bé Khang thành `2010` để demo ngoại lệ **`5a` sai độ tuổi** rồi đổi lại `2017`.)* → Bấm **`Tiếp tục`**.
5. **Bước 3 — Rà soát chi phí:** nhấn mạnh bảng kê **`5.490.000 × 2 + 4.120.000 × 1 = 15.100.000đ`**, tóm tắt chính sách hủy, tích đồng ý điều khoản → bấm **`Xác nhận đặt tour — 15.100.000đ`**.
6. **Bước 4 — Giữ chỗ 24h & Thanh toán (`S-1`):**
   - Mã đơn dạng **`LV-YYMMDD-XXXX`**, đồng hồ đếm ngược 24 giờ chạy trực tiếp, số chỗ `DN01` đã trừ **`12 → 9`**.
   - Bấm chuyển qua lại giữa **`Chuyển khoản ngân hàng`** (có nút sao chép mã đơn) và **`Thanh toán tại văn phòng`**.
   - Bấm **`Tôi đã hoàn tất thanh toán (15.100.000đ)`** → trạng thái chuyển sang **`Đã thanh toán` (`BB08`)**.
7. *(Demo nhanh ngoại lệ `8a` và `9a`)*:
   - **`8a` (hết chỗ đồng thời):** mở Demo Switcher → bật *"Giả lập hết chỗ khi chốt đơn"* → đặt thêm 1 đơn tới Bước 3 bấm Xác nhận → hệ thống chặn tạo đơn và báo số chỗ vừa thay đổi.
   - **`9a` (quá hạn 24h):** tạo 1 đơn để ở trạng thái `Chờ thanh toán` → mở Demo Switcher → bấm *"Giả lập hết 24h → Hủy & hoàn chỗ (9a)"* → đơn tự hủy và hoàn lại chỗ cho `DN01`.

### Kịch bản 5.4 — `UC04`: Đánh giá tour & Phản hồi / Kiểm duyệt
1. Vào **`Chuyến đi của tôi`** (`my-trips.html`). Chỉ cho giảng viên thấy các tab lọc đúng **máy trạng thái Hình 6.1** (`Chờ thanh toán`, `Đã thanh toán`, `Hoàn thành`, `Đã hủy`).
2. Mở Demo Switcher → bấm **`Kết thúc chuyến đi → Mở đánh giá`** → đơn `DN01` vừa thanh toán chuyển sang **`Hoàn thành — Chưa đánh giá`**.
3. Bấm **`Viết đánh giá`**:
   - *(Demo ngoại lệ `5a`/`BB10`)*: thử gõ `< 20` ký tự rồi bấm gửi → hệ thống chặn và hiện bộ đếm ký tự.
   - Nhập nhận xét ≥ 20 ký tự (có thể chọn đính kèm ảnh từ máy), giữ 5 sao → bấm **`Gửi đánh giá công khai`**.
   - Đánh giá xuất hiện ngay với nhãn **`Đã đi tour · Công khai`**, số lượt của `DN01` tăng **`36 → 37`**.
4. Mở Demo Switcher → chuyển vai trò sang **`Anh Minh (NV03)`** → vào **`Đánh giá & Phản hồi`** (`admin/reviews.html`).
   - Bấm **`Phản hồi công khai`** dưới đánh giá mới để gửi lời cảm ơn (chỉ rõ **nội dung gốc của khách không có nút sửa**).
   - *(Demo `S-2`)*: thử bấm **`Ẩn đánh giá vi phạm`** trên 1 đánh giá khác → hộp thoại bắt buộc nhập **lý do ẩn**, sau khi ẩn thì điểm TB tour tự tính lại và khách thấy lý do trong `my-trips.html`.

### Kịch bản 5.5 — `UC05`: Quản lý nội dung tour, checklist công khai & xem trước
1. Đang ở vai trò **`Anh Minh (NV03)`**, mở **`Quản trị tour`** (`admin/tours.html`).
2. Giới thiệu 4 thẻ đếm số lượng theo trạng thái (**không có biểu đồ doanh thu** vì bám sát phạm vi Mục 1.3 báo cáo).
3. *(Demo ngoại lệ `S-4.1a`)*: bấm biểu tượng **Xóa (thùng rác)** trên dòng **`DN01`** → hệ thống chặn xóa vì tour đã có đơn đặt, chỉ cho phép chuyển sang **`Đã ẩn`**.
4. *(Demo ngoại lệ `UC02 1a`)*: mở `tour-detail.html?ma=NT01` (tour đang ẩn) → hệ thống hiện banner ngừng kinh doanh và gợi ý các tour tương tự.
5. Bấm **`+ Thêm tour mới`** (`admin/tour-editor.html`):
   - *(Demo ngoại lệ `S-1.6a`)*: thử nhập mỗi mã `DN04` rồi bấm **`Công khai tour`** → cột phải **Checklist 7 điều kiện** báo đỏ các mục thiếu và hệ thống tự động **giữ ở trạng thái `Nháp`**.
   - Mở nút tròn nhỏ góc dưới bên phải → bấm **`Điền nhanh mẫu tour DN04`** → toàn bộ 7/7 tiêu chí chuyển **xanh**.
   - Bấm **`Xem trước`** → mở modal hiển thị **đúng giao diện khách sẽ thấy (`S-1.5`)** kèm banner xem trước.
   - Đóng modal và bấm **`Công khai tour`** → bấm link **`Mở trang công khai →`** → **`DN04`** xuất hiện trên `tours.html` và trang chi tiết hiển thị **`"Chưa có đánh giá"` (`UC02 6a`)** thay vì `0`.
6. *(Demo responsive mobile)*: nhấn `F12` → bật giả lập điện thoại (`375×812`) trên `tours.html` và `tour-detail.html?ma=DN01` để trình bày bảng đợt khởi hành tự chuyển thành **thẻ xếp chồng (stacked cards)**, menu mobile popover và không tràn cuộn ngang.

---

## 4. Điểm nhấn kỹ thuật (phục vụ phần hỏi đáp với giảng viên)

- **Ánh xạ 1–1 sang Spring Boot MVC / Thymeleaf (Bảng 7.1):** 9 tệp `.html` tách riêng tương ứng trực tiếp với các view Thymeleaf (`templates/` và `templates/admin/`); sau này chỉ cần thay lớp `js/store/lv-store.js` bằng Controller/Model kết nối MySQL mà giữ nguyên toàn bộ CSS và hành vi giao diện.
- **Hiện đại & Accessible (Modern Web Guidance):** CSS `@layer`, Design Tokens, CSS Subgrid, Container Queries (`responsive-table`), Native `<dialog>` (`overscroll-behavior: contain`, `closedby`), Popover API, `<details>`/`<summary>` không độc quyền, `:user-invalid` kết hợp `aria-invalid`, và chống XSS qua DOM builders (`textContent`).
- **Tài khoản mẫu trong hệ thống:**
  - Khách hàng: `lan.nguyen@gmail.com` / `123456` (Chị Nguyễn Thị Lan)
  - Nhân viên điều hành: `minh.lv@lvtravel.vn` / `admin123` (Anh Lê Văn Minh — `NV03`)
