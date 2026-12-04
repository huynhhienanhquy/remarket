# Hiệu năng tải dữ liệu ReMarket — 04/12/2026

Web chạy React/Vite và React Router. Mobile dùng Expo. Cả hai gọi Express và PostgreSQL qua API client dùng chung. Baseline là commit `88a3048`. Các phép đo dùng Node 22, PostgreSQL 16 trong một môi trường kiểm thử cô lập và cùng dữ liệu fixture ở hai phiên bản.

## Kết quả audit

| Mức | Điểm quan sát | Thay đổi |
| --- | --- | --- |
| Critical | Danh sách sản phẩm cần danh tính đã xác thực để áp dụng quyền hiển thị và trạng thái yêu thích. Browser gửi một bootstrap và một GET cho danh sách. | Xác thực tiếp tục đi qua bootstrap trước truy vấn cá nhân hóa. Smoke test kiểm tra phiên thành viên, tải lại trang, điều hướng và hai phiên chat. |
| High | Trang chủ và danh sách sản phẩm tải module trang sau khi entry đã chạy. Entry chứa bộ kiểm tra toàn bộ hợp đồng API. | Hai trang khám phá vào entry. Các trang khác tiếp tục tải theo route. Entry chỉ chứa schema cho các endpoint dùng ngay, phần schema đầy đủ tải cùng lúc với request đầu tiên cần đến nó. |
| High | Danh sách đơn gọi truy vấn trang, tổng và uy tín đối tác. Cùng một yêu cầu tải cả hồ sơ người mua và người bán. | PostgreSQL dùng một snapshot đọc danh sách gồm trang, tổng, thông tin công khai của đối tác, món hàng và uy tín. Câu truy vấn xác thực phiên vẫn chạy riêng. |
| Medium | Mỗi request lookup phát sinh một truy vấn, kể cả khi các request trùng nhau đến cùng lúc. | Danh mục dùng chung truy vấn đang chạy. Thao tác sửa danh mục vô hiệu hóa kết quả đang chạy trong tiến trình ghi. Tỉnh thành dùng cache trong tiến trình với TTL 5 phút và dùng chung lần tải mới. |
| Medium | Import Sharp khi khởi động và nạp ứng dụng xong rồi mới kết nối PostgreSQL. | Sharp nạp ở lần xử lý ảnh thực tế đầu tiên. Nạp Express app, làm nóng pool và khởi tạo relay chạy song song. HTTP bắt đầu nhận request khi cả ba hoàn thành. |
| Low | Danh sách sản phẩm đã đọc theo projection, phân trang và bộ lọc từ PostgreSQL. Bộ lọc địa phương giữ dữ liệu trang trước khi đổi truy vấn trên web. | Giữ ưu tiên danh sách chính, phạm vi cache theo phiên và tải lookup theo màn hình. |

Kế hoạch thực thi của truy vấn đơn hàng được thu bằng `EXPLAIN (ANALYZE, BUFFERS)`. Dataset kiểm thử nhỏ cho thấy thời gian SQL dưới 1 ms ở cả hai phiên bản. Phép đo hiện tại đủ để xác nhận số lượt đi tới database. Đánh giá index cần phân bố đơn và đánh giá từ production.

## Benchmark trình duyệt

Chrome headless mở hai build Vite production do Express phục vụ trên localhost, viewport 1.440 × 1.024, với profile mạng 60 ms và 10 Mbit/s tải xuống. Mỗi phiên bản và mỗi route có một lượt làm nóng rồi năm lượt đo xen kẽ. Lượt lạnh dùng browser context mới. Lượt ấm reload cùng context. Thời điểm dữ liệu sẵn sàng được tính khi thẻ sản phẩm xuất hiện và skeleton của nội dung đã kết thúc. Số byte JavaScript lấy từ Resource Timing, gồm overhead HTTP trên máy đo.

| Route và cache | Dữ liệu sẵn sàng | TTFB | FCP | LCP | JavaScript truyền | Request API |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `/`, lạnh | 1.061 → 1.040 ms | 62 → 63 ms | 1.056 → 844 ms | 1.056 → 936 ms | 540.183 → 500.097 B | 3 → 3 |
| `/`, ấm | 323 → 326 ms | 62 → 62 ms | 284 → 176 ms | 284 → 176 ms | 0 → 0 B | 3 → 3 |
| `/products`, lạnh | 1.154 → 975 ms | 63 → 62 ms | 1.144 → 820 ms | 1.144 → 820 ms | 550.759 → 500.097 B | 4 → 4 |
| `/products`, ấm | 328 → 327 ms | 62 → 62 ms | 280 → 176 ms | 280 → 176 ms | 0 → 0 B | 4 → 4 |

Các ô thời gian và byte là median. Chunk entry riêng của Vite giảm từ 518,44 xuống 499,80 kB bản minify và tăng từ 152,47 lên 156,07 kB theo gzip do nhập sẵn hai trang. Tổng byte JavaScript qua HTTP cục bộ giảm trên cả hai route. Chênh lệch 21 ms ở lần tải dữ liệu trang chủ lạnh và 3 ms ở lần ấm cần thêm mẫu để diễn giải. Trong Chrome, request danh sách sản phẩm lạnh mất 80 → 80 ms ở trang chủ và 88 → 82 ms ở `/products`.

## Benchmark API

Hai lượt Supertest cho mỗi phiên bản dùng cùng PostgreSQL và pool 2. Proxy TCP cục bộ thêm 30 ms mỗi chiều để kiểm tra tác động của số lượt đi tới database trong điều kiện có độ trễ. Mỗi endpoint có hai mẫu đầu để đối chiếu và 16 mẫu tiếp theo để tính median khi ấm. Phản hồi được so sánh trên cùng fixture.

| Endpoint | HTTP mẫu đầu | HTTP ấm | SQL/request ấm | Body dữ liệu |
| --- | ---: | ---: | ---: | ---: |
| `GET /products?page_size=10` | 202 → 211 ms | 93 → 93 ms | 1 → 1 | 645 B |
| `GET /categories` | 154 → 150 ms | 78 → 78 ms | 1 → 1 | 3.797 B |
| `GET /provinces` | 155 → 156 ms | 79 → 2 ms | 1 → 0 | 1.870 B |
| `GET /orders`, một đơn | 575 → 322 ms | 235 → 157 ms | 4 → 2 | 777 B |
| `GET /orders?page=999` | 173 → 155 ms | 157 → 163 ms | 3 → 2 | 73 B |
| `GET /admin/dashboard` | 342 → 355 ms | 172 → 172 ms | 4 → 4 | 1.127 B |

Hai response đơn hàng khớp với baseline. Kiểm thử bổ sung kiểm tra vai trò người mua và người bán, người ngoài, bộ lọc trạng thái, phân trang, ẩn đánh giá và giá trị tiền lớn. Hai batch tám request đồng thời đều giảm từ tám truy vấn xuống một ở danh mục và xuống không ở tỉnh thành sau khi cache ấm. Tỉnh thành đạt 16/18 cache hit trong hai chuỗi đọc tuần tự. Danh mục gộp 7/8 request mỗi batch vào lần đọc đang chạy.

## Cold start API

Sáu cặp tiến trình Node mới được chạy xen kẽ trên cùng máy. PostgreSQL chạy sẵn qua loopback và lượt đầu được dùng để làm nóng máy. Median năm cặp còn lại tính từ lúc sinh tiến trình đến log lắng nghe cổng là **1.186 → 1.038 ms**. Tính đến khi nhận xong response catalogue đầu tiên là **1.244 → 1.102 ms**. Các phép đo dùng build Express, cấu hình local và background jobs tắt. Log Sharp riêng ghi nhận một lần import cold khoảng 94 ms trên máy đo.

## Kiểm chứng

- Lint và type-check thành công ở web, API, mobile và hai package dùng chung. Hợp đồng sinh từ OpenAPI qua `--check`.
- 722 ca kiểm thử mặc định thành công. 66 ca cần PostgreSQL chạy thành công trong schema riêng với múi giờ UTC.
- Smoke test Chrome qua 50 kiểm tra giao diện responsive, bao gồm đăng nhập, chat hai phiên, giỏ, checkout, đơn mua, đơn bán và quản trị.
- Build Express, Vite production và Expo export Android/iOS thành công.
- Kết quả gốc và runner nằm trong `.artifacts`, với các file `first-load-dec-web-final.json`, `first-load-dec-cold-api.json`, `first-load-dec-api-*-filled-rtt-*.json` và các log kiểm thử `first-load-dec-*.log`.

## Phạm vi còn cần đo

Cold start Render gồm bootstrap hạ tầng và preflight migration. Số liệu trên chỉ đo được phần khởi động tiến trình trong localhost. Các chỉ số p95 trên Render/Supabase, hiệu suất native Expo trên thiết bị thật, dung lượng JavaScript truyền qua CDN nén và tải dashboard quản trị theo dữ liệu production cần được đo riêng. Câu SQL bổ sung cho dashboard và chi phí tính tổng trên một trang đơn rất sâu vẫn là các điểm có thể khảo sát với dữ liệu production.

## Thay đổi source

| Nhóm | File |
| --- | --- |
| Entry web | `apps/web/src/config/route/router.tsx`, `apps/web/src/services/http.ts`, `apps/web/vite.config.ts` |
| Hợp đồng phản hồi | `apps/api/scripts/generate-response-contracts.mjs`, `packages/shared/package.json`, `packages/shared/src/response-contracts.ts`, `packages/shared/src/response-contracts-initial.ts`, `packages/shared/src/response-validation.ts`, `packages/shared/src/response-validator.ts`, `packages/shared/src/initial-response-validation.ts` |
| Khởi động API và ảnh | `apps/api/src/index.ts`, `apps/api/src/routes/uploads.ts`, `apps/api/src/services/image-variants.ts` |
| Lookup | `apps/api/src/routes/categories.ts`, `apps/api/src/routes/adminCategories.ts`, `apps/api/src/routes/provinces.ts`, `apps/api/src/shared/public-lookup.ts` |
| Đơn hàng | `apps/api/src/routes/orders.ts`, `apps/api/src/services/entity-policy.ts`, `apps/api/src/shared/dto-mappers.ts`, `apps/api/src/shared/order-reads.ts` |
| Kiểm thử | `apps/api/tests/integration/navigation.test.ts`, `apps/api/tests/unit/public-lookup.test.ts` |
