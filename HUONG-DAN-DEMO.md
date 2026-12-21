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

## 2. Giới thiệu **Đồng hồ hệ thống** & công cụ **Dịch chuyển thời gian**

Trên thanh header luôn hiển thị đồng hồ hệ thống (mặc định bắt đầu tại **`20/11/2026 · 09:00`**) để mọi thao tác đặt tour, giữ chỗ 24 giờ, trạng thái đợt khởi hành, vòng đời chuyến đi (`Chờ thanh toán` → `Đã hủy`, `Đã thanh toán` → `Đang diễn ra` → `Hoàn thành`) và ngày gửi đánh giá đều nhất quán hoàn toàn bất kể hôm demo là ngày nào.

Nút biểu tượng thanh trượt tròn nhỏ ở góc dưới bên phải mở bảng công cụ gồm:

1. **Đồng hồ hệ thống & Dịch chuyển thời gian:**
   - Chọn ngày/giờ bất kỳ rồi bấm **`Đặt`**, hoặc dùng các nút tiến nhanh **`+1 ngày`**, **`+2 ngày`**, **`+3 ngày`**, **`+5 ngày`**, hoặc **`Về mốc 20/11/2026 (09:00)`**.
   - Bảng luôn giữ mở khi bấm dịch chuyển để bạn quan sát trực tiếp màn hình phía sau tự cập nhật trạng thái đơn.
2. **Chuyển nhanh vai trò:**
   - **Khách vãng lai** (chưa đăng nhập)
   - **Chị Lan (Khách hàng)** — `lan.nguyen@gmail.com` / `123456`
   - **Anh Minh (NV03 — Nhân viên điều hành)** — `minh.lv@lvtravel.vn` / `admin123`
3. **Tiện ích điền nhanh theo trang hiện tại:**
   - Khi đang ở **`booking.html`**: nút **`Điền nhanh hành khách mẫu (2 NL + 1 TE)`**
   - Khi đang ở **`admin/tour-editor.html`**: nút **`Điền nhanh mẫu tour DN04`**
4. **Tình huống đặc biệt:**
   - *Giả lập hết chỗ khi chốt đơn*: kiểm chứng chống bán vượt chỗ đồng thời (không hiện banner lộ thiên trên trang đặt tour)
   - *Chế độ bản đồ Offline (SVG tọa độ)*: chứng minh bản đồ vẫn hoạt động khi mất Internet
5. **Đặt lại dữ liệu gốc:** đưa toàn bộ dữ liệu và đồng hồ về đúng mốc `20/11/2026` trước khi thuyết trình lượt mới.

> **Mẹo trước giờ demo:** Luôn bấm **`Đặt lại dữ liệu gốc`** một lần để đồng hồ về **`20/11/2026 · 09:00`**, số chỗ `DN01` là `12/30`, `DN03` là `6/20`, và tất cả 6 tour công khai đều có đủ đánh giá từ `5★` đến `1★` (tổng 42 đánh giá).

---

## 3. Kịch bản Demo liên hoàn theo Chương 5 báo cáo (7–10 phút)

### Kịch bản 5.1 — `UC01`: Tìm kiếm, lọc & sắp xếp tour (Khách vãng lai)
1. Tại **`index.html`**, giới thiệu ngắn 2 giá trị cốt lõi của LV Travel: **Nội dung đa dạng** và **Minh bạch tuyệt đối**.
2. Ở thanh tìm kiếm, nhập **`Đà Nẵng`** (hoặc gõ không dấu **`da nang`** đều tìm được), có thể để trống ngày để xem mọi tour hoặc chọn **`20/11/2026`**, bấm **`Tìm tour`**.
3. Chỉ cho giảng viên xem 3 kết quả trả về:
   - **`DN01`** — Đà Nẵng – Hội An – Bà Nà (`5.490.000đ`, **còn 12 chỗ**, `3.8★ / 8 đánh giá` đủ từ `5★` đến `1★`).
   - **`DN02`** — Đà Nẵng – Huế – Phong Nha (`5.990.000đ`, nhãn đỏ **`Hết chỗ`** — `3.0★ / 5 đánh giá`).
   - **`DN03`** — Đà Nẵng nghỉ dưỡng 5 sao (`8.900.000đ`, còn 6 chỗ, `3.9★ / 9 đánh giá`).
4. Ở cột **Bộ lọc kết quả (`S-1`)**, chọn **`Tối đa 6.000.000đ`** → bấm **`Áp dụng bộ lọc`** → `DN03` bị loại, còn `DN01` và `DN02`.
5. Ở mục **Sắp xếp (`S-2`)**, chọn **`Điểm đánh giá cao nhất`** → **`DN01` (3.8★)** xếp trước **`DN02` (3.0★)**.
6. *(Demo thêm ngoại lệ `3a`)*: gõ điểm đến không có kết quả (vd: `Côn Đảo`) → hệ thống hiện trạng thái rỗng thân thiện kèm **gợi ý các tour đang mở bán**.

### Kịch bản 5.2 — `UC02`: Xem chi tiết tour đa phương tiện, nhiều đợt khởi hành & minh bạch
1. Bấm vào tour **`DN01`** hoặc tour cố định **`SP01`** (mở `tour-detail.html?ma=SP01` hoặc `?ma=DN01`). Lưu ý trên thẻ tour ngoài trang chủ/trang tìm kiếm, mỗi tour cố định chỉ hiển thị **`Giá từ`**, số đợt đang mở bán và các nút ngày khởi hành ngắn gọn (`22/11`, `28/11`, `05/12`, `+2 đợt`); toàn bộ lịch khởi hành chi tiết hiển thị khi mở tour.
2. **Thư viện ảnh/video:** lướt qua carousel ảnh (bấm vào ảnh để phóng to bằng `<dialog>` Lightbox), chuyển sang **slide Video** có phụ đề tiếng Việt.
3. **Tổng quan, Điểm nhấn & Lưu ý:** giới thiệu mô tả tổng quan, danh sách điểm nhấn hành trình và hộp lưu ý quan trọng trước chuyến đi.
4. **Lịch trình & Bản đồ tọa độ:**
   - Mở/đóng từng ngày lịch trình (`<details>` không độc quyền) — mỗi ngày trình bày rõ theo từng khung giờ **`Sáng` / `Trưa` / `Chiều` / `Tối`**. Hoặc bấm **`Mở rộng tất cả`**.
   - Bấm chip điểm tham quan (vd `Bà Nà Hills`, `Phố cổ Hội An`) → bản đồ tự **focus đến đúng tọa độ**.
   - Bấm nút **`Chế độ sơ đồ`** trên góc bản đồ để minh họa **fallback SVG dựng từ tọa độ thật (`vi_do`, `kinh_do`) khi mất mạng**.
5. **Bảng đợt khởi hành & giá minh bạch (lọc theo tháng):**
   - Dùng **tab tháng** (`Tất cả`, `Tháng 11/2026`, `Tháng 12/2026`) và hộp kiểm **`Chỉ hiện đợt còn chỗ`** để lọc lịch khởi hành.
   - Chạm vào một dòng đợt khởi hành bất kỳ (hoặc chọn chip ngày ở thẻ giá bên phải) → giá theo 3 đối tượng, số chỗ trống và nút **`Đặt ngay đợt ...`** tự động đồng bộ.
   - Trên **`DN01`**: đợt **`22/11/2026 – 25/11/2026`** đang mở bán (`12/30` chỗ), đợt **`29/11/2026 – 02/12/2026`** hiển thị **`Hết chỗ`**, đợt **`10/10/2026`** hiển thị **`Đã đóng`**, và các đợt tháng 12 (`06/12`, `13/12`, `20/12`) đều mở bán với mức giá riêng theo đợt.
6. **Khối minh bạch chi phí:** chỉ rõ bố cục 2 cột **`Dịch vụ bao gồm` (✓)** vs **`Dịch vụ không bao gồm` (✕)**, **`Phụ thu`** và **3 mốc chính sách hủy**.
7. **Đánh giá xác thực (`"Đã đi tour"`):** đủ phân bố **5★ → 1★** và 4 tiêu chí trên cả 6 tour. Lọc **`5 sao`** → hiện đánh giá anh Hùng kèm **2 ảnh thực tế**; lọc **`1 sao` / `2 sao`** → hiện đánh giá chưa hài lòng kèm **Phản hồi xin lỗi & khắc phục từ LV Travel**.

### Kịch bản 5.3 — `UC03`: Đặt tour 4 bước & Thanh toán
1. Tại bảng đợt khởi hành của `DN01`, bấm **`Chọn đặt`** ở đợt **`22/11/2026 – 25/11/2026`**.
2. Vì đang chưa đăng nhập, hệ thống hiển thị thông báo ngắn gọn trung lập: **`"Vui lòng đăng nhập để tiếp tục sử dụng dịch vụ"`** (không lộ thuật ngữ đặc tả). Bấm **`Đăng nhập`** và nhập **`lan.nguyen@gmail.com` / `123456`** (hoặc dùng nút tròn nhỏ góc dưới bên phải để chuyển nhanh) → tự động quay lại trang đặt tour.
3. **Bước 1 — Số lượng khách:** giữ mặc định **`2 Người lớn + 1 Trẻ em + 0 Em bé`**. *(Có thể thử bấm tăng lên `> 12` để demo cảnh báo **`3a` vượt số chỗ trống** rồi giảm lại.)* → Bấm **`Tiếp tục`**.
4. **Bước 2 — Hành khách & phụ thu:** nhập thủ công hoặc mở nút tròn nhỏ góc dưới bên phải → bấm **`Điền nhanh hành khách mẫu (2 NL + 1 TE)`** (điền đủ 3 hành khách khớp `BB07`). *(Có thể thử đổi năm sinh bé Khang thành `2010` để demo ngoại lệ **`5a` sai độ tuổi** rồi đổi lại `2017`.)* → Bấm **`Tiếp tục`**.
5. **Bước 3 — Rà soát chi phí:** nhấn mạnh bảng kê **`5.490.000 × 2 + 4.120.000 × 1 = 15.100.000đ`**, tóm tắt chính sách hủy, tích đồng ý điều khoản → bấm **`Xác nhận đặt tour — 15.100.000đ`**.
6. **Bước 4 — Giữ chỗ 24h & Thanh toán (`S-1`):**
   - Mã đơn dạng **`LV-YYMMDD-XXXX`**, đồng hồ đếm ngược 24 giờ chạy trực tiếp, số chỗ `DN01` đã trừ **`12 → 9`**.
   - Bấm chuyển qua lại giữa **`Chuyển khoản ngân hàng`** (có nút sao chép mã đơn) và **`Thanh toán tại văn phòng`**.
   - Bấm **`Tôi đã hoàn tất thanh toán (15.100.000đ)`** → trạng thái chuyển sang **`Đã thanh toán` (`BB08`)**.
7. *(Demo nhanh ngoại lệ `8a` và `9a`)*:
   - **`8a` (hết chỗ đồng thời):** mở công cụ góc dưới phải → bật *"Giả lập hết chỗ khi chốt đơn"* → đặt thêm 1 đơn tới Bước 3 bấm Xác nhận → hệ thống chặn tạo đơn và báo biến động chỗ (không làm mất chỗ thật nên không ảnh hưởng demo `9a`).
   - **`9a` (quá hạn 24h):** tạo 1 đơn để ở trạng thái `Chờ thanh toán` → mở công cụ góc dưới phải → bấm **`+1 ngày`** (sang **`21/11/2026`**) → đơn tự hủy và hoàn lại chỗ cho đợt khởi hành.

### Kịch bản 5.4 — `UC04`: Dịch chuyển thời gian, Đánh giá tour & Kiểm duyệt
1. Mở **`Chuyến đi của tôi`** (`my-trips.html`). Chỉ cho giảng viên thấy các tab trạng thái gồm cả **`Đang diễn ra`** (`Chờ thanh toán`, `Đã thanh toán`, `Đang diễn ra`, `Hoàn thành`, `Đã hủy`).
2. **Demo dịch chuyển thời gian với đơn tour `DN03` (`22/11 – 24/11/2026`):**
   - Ở mốc **`20/11/2026`**, đặt tour `DN03` → nếu chưa thanh toán và bấm **`+1 ngày`** (sang **`21/11/2026`**) thì đơn tự hủy do quá hạn 24 giờ và hoàn lại chỗ.
   - Đưa đồng hồ về **`20/11/2026`**, đặt lại và bấm thanh toán → đơn chuyển sang **`Đã thanh toán`**.
   - Bấm **`+3 ngày`** (sang **`23/11/2026`**) → đơn tự chuyển sang **`Đang diễn ra`** (chưa cho đánh giá).
   - Bấm **`+2 ngày`** (sang **`25/11/2026`**) → đơn tự chuyển sang **`Hoàn thành — Chưa đánh giá`**.
3. Bấm **`Viết đánh giá`**:
   - Thử gõ `< 20` ký tự rồi bấm gửi → hệ thống chặn và hiện bộ đếm ký tự.
   - Nhập nhận xét ≥ 20 ký tự (có thể chọn đính kèm ảnh từ máy), giữ 5 sao → bấm **`Gửi đánh giá công khai`**.
   - Đánh giá xuất hiện ngay với nhãn **`Đã đi tour · Công khai`** và ngày gửi đúng **`25/11/2026`** theo đồng hồ hệ thống!
4. Mở nút tròn nhỏ góc dưới phải → chuyển vai trò sang **`Anh Minh (NV03)`** → vào **`Đánh giá & Phản hồi`** (`admin/reviews.html`).
   - Bấm **`Phản hồi công khai`** dưới đánh giá mới (có sẵn 3 đánh giá chưa phản hồi).
   - Thử bấm **`Ẩn đánh giá vi phạm`** trên 1 đánh giá khác → hộp thoại bắt buộc nhập **lý do ẩn**, sau khi ẩn thì điểm TB tour tự tính lại và khách thấy lý do trong `my-trips.html`.

### Kịch bản 5.5 — `UC05`: Quản lý nội dung tour, thêm đợt khởi hành cho tour cố định & xem trước
1. Đang ở vai trò **`Anh Minh (NV03)`**, mở **`Quản trị tour`** (`admin/tours.html`).
2. Giới thiệu 4 thẻ đếm số lượng theo trạng thái (**không có biểu đồ doanh thu**).
3. **Thêm đợt khởi hành mới cho tour có sẵn (không cần tạo lại tour):**
   - Bấm nút **`+ Thêm đợt khởi hành`** ở đầu trang (hoặc mục **`+ Thêm đợt khởi hành`** ở sidebar, hoặc nút **`+ Đợt`** ngay trên dòng **`SP01`**).
   - Trong hộp thoại, xem danh sách các đợt hiện có của `SP01` (có nút xóa đối với đợt chưa có đơn đặt).
   - Chọn ngày đi mới (vd **`26/12/2026`**) → ngày về tự động tính **`28/12/2026`** theo đúng thời lượng `3N2Đ` của tour; giá và số chỗ được gợi ý sẵn từ đợt gần nhất.
   - Bấm **`Lưu đợt khởi hành`** → số đợt của `SP01` tăng ngay trên bảng và xuất hiện tức thì ở trang khách `tour-detail.html?ma=SP01`. Thử thêm trùng ngày đã có → hệ thống báo lỗi chặn trùng.
4. Bấm biểu tượng **Xóa (thùng rác)** trên dòng **`DN01`** → hệ thống chặn xóa vì tour đã có đơn đặt, chỉ cho phép chuyển sang **`Đã ẩn`**.
5. Mở `tour-detail.html?ma=NT01` (tour đang ẩn) → hệ thống hiện banner ngừng kinh doanh và gợi ý các tour tương tự.
6. Bấm **`+ Thêm tour mới`** (`admin/tour-editor.html`):
   - **Thêm địa điểm & điểm tham quan mới:** bấm **`+ Thêm mới`** ngay cạnh ô chọn Điểm đến (vd: `Đà Lạt`, tỉnh `Lâm Đồng`) → ở Mục 2 bấm **`+ Thêm điểm tham quan`** (vd: `Hồ Xuân Hương`, để trống tọa độ hệ thống tự định vị) → bản đồ hành trình mini tự vẽ ngay điểm mới!
   - Thử nhập mỗi mã `DN04` rồi bấm **`Công khai tour`** → cột phải **Checklist 7 điều kiện** báo đỏ các mục thiếu và giữ tour ở trạng thái **`Nháp`**.
   - Mở nút tròn nhỏ góc dưới bên phải → bấm **`Điền nhanh mẫu tour DN04`** → toàn bộ 7/7 tiêu chí chuyển **xanh**.
   - Bấm **`Xem trước`** → mở modal hiển thị đúng giao diện khách sẽ thấy kèm banner xem trước.
   - Đóng modal và bấm **`Công khai tour`** → **`DN04`** xuất hiện trên `tours.html` và trang chi tiết hiển thị **`"Chưa có đánh giá"`**.
6. *(Demo responsive mobile)*: nhấn `F12` → bật giả lập điện thoại (`375×812`) trên `tours.html` và `tour-detail.html?ma=DN01` để trình bày bảng đợt khởi hành tự chuyển thành **thẻ xếp chồng (stacked cards)**, menu mobile popover và không tràn cuộn ngang.

---

## 4. Điểm nhấn kỹ thuật (phục vụ phần hỏi đáp với giảng viên)

- **Ánh xạ 1–1 sang Spring Boot MVC / Thymeleaf (Bảng 7.1):** 9 tệp `.html` tách riêng tương ứng trực tiếp với các view Thymeleaf (`templates/` và `templates/admin/`); sau này chỉ cần thay lớp `js/store/lv-store.js` bằng Controller/Model kết nối MySQL mà giữ nguyên toàn bộ CSS và hành vi giao diện.
- **Hiện đại & Accessible (Modern Web Guidance):** CSS `@layer`, Design Tokens, CSS Subgrid, Container Queries (`responsive-table`), Native `<dialog>` (`overscroll-behavior: contain`, `closedby`), Popover API, `<details>`/`<summary>` không độc quyền, `:user-invalid` kết hợp `aria-invalid`, và chống XSS qua DOM builders (`textContent`).
- **Tài khoản mẫu trong hệ thống:**
  - Khách hàng: `lan.nguyen@gmail.com` / `123456` (Chị Nguyễn Thị Lan)
  - Nhân viên điều hành: `minh.lv@lvtravel.vn` / `admin123` (Anh Lê Văn Minh — `NV03`)
