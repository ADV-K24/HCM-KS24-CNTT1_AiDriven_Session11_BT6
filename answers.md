# Trả lời Bài 06: Hủy được cả cuộc họp đã diễn ra (TDD Red – Green – Refactor)

## 1. Bước Đỏ (Red) — Viết test cho 3 tiêu chí trong `docs/criteria.md`

Tệp test mới: `tests/cancel-started.test.js` (commit riêng: `eb21c78`).
Kết quả chạy `npm test` trước khi sửa code (lưu tại `evidence/test-red.txt`): `# tests 11, # pass 9, # fail 2`.

| STT | Tiêu chí trong `docs/criteria.md` | Kết quả bước Đỏ | Dòng lỗi / Giải thích |
|---|---|---|---|
| 1 | Hủy lịch trong tương lai thì được | **Qua ngay (PASS)** | **Vì sao qua ngay:** Hàm hủy lịch hiện có trong `server/index.js` đang cho phép hủy **mọi** lịch có trạng thái `booked` mà không hề kiểm tra thời điểm bắt đầu. Do đó lịch ngày mai (tương lai) hủy thành công ngay từ đầu (`200`, `status: 'cancelled'`). Test này vẫn cần giữ để canh không làm hỏng hành vi hủy lịch tương lai ở bước Xanh và bước Dọn. |
| 2 | Hủy lịch đã bắt đầu hoặc đã qua thì bị từ chối (409), lịch vẫn "Đã đặt" | **Đỏ (FAIL)** | `AssertionError [ERR_ASSERTION]: Expected values to be strictly equal: 200 !== 409`. API vẫn trả `200` và đổi lịch ngày hôm qua sang `cancelled` thay vì từ chối `409`. |
| 3 | "Hủy các buổi còn lại" chỉ hủy những buổi chưa bắt đầu | **Đỏ (FAIL)** | `AssertionError [ERR_ASSERTION]: actual [6, 7, 8] !== expected [7, 8]`. Khi gọi `scope: 'following'` trên chuỗi lặp 3 tuần bắt đầu từ hôm qua (buổi 1 đã qua, buổi 2 và 3 ở tương lai), API hủy luôn cả buổi 1 (`id = 6`) thay vì chỉ hủy 2 buổi chưa bắt đầu (`id = 7, 8`). |

Kiểm tra `git status` trước khi commit bước Đỏ:
- `tests/cancel-started.test.js` nằm ở mục `Untracked files` (chưa theo dõi) và được commit riêng ở `eb21c78` để sau đó kiểm `git diff -- tests` chắc chắn không bị sửa đề test.

## 2. Bước Xanh (Green) — Cài quy tắc mà không sửa tệp test

- Sửa `server/index.js` (so sánh `date` + `start_time` theo giờ máy chủ `new Date(year, month - 1, day, hour, minute, 0, 0) <= now`) và bổ sung đóng modal xác nhận khi có lỗi trong `src/MyBookingsView.jsx` để hiển thị rõ thông báo lỗi trên web.
- Kết quả chạy `npm test` (lưu tại `evidence/test-green.txt`): `# tests 11, # pass 11, # fail 0`.
- Kiểm `git diff --stat`: chỉ đổi `server/index.js` (+23/-9) và `src/MyBookingsView.jsx` (+1); `git diff -- tests` **trống** (tệp test giữ nguyên).
- Commit bước Xanh: `9327815`.

## 3. Bước Dọn (Refactor) — Làm gọn mã, giữ nguyên hành vi

- Tách toàn bộ logic kiểm tra thời điểm bắt đầu và xử lý hủy đơn/chuỗi sang mô-đun riêng `server/cancel.js` (`hasBookingStarted`, `cancelBooking`), rút gọn nhánh xử lý `PATCH /api/bookings/:id/cancel` trong `server/index.js` xuống còn 2 dòng gọi hàm.
- Chạy lại `npm test` (lưu tại `evidence/test-refactor.txt`): `# tests 11, # pass 11, # fail 0`.
- Commit bước Dọn: `7e38463`.

## 4. Kiểm thử thực tế trên giao diện web

Chạy ứng dụng trên `http://localhost:5191` (ngày máy chủ: `30/12/2026`):

1. Đặt 2 lịch cùng ở `Phòng Sen` (`09:00–10:00`):
   - Lịch hôm qua: **Họp tổng kết hôm qua** (`29/12/2026`).
   - Lịch ngày mai: **Họp kế hoạch ngày mai** (`31/12/2026`).
2. Vào **Lịch của tôi**, bấm **Hủy lịch** → **Xác nhận hủy** trên **Họp tổng kết hôm qua**:
   - API trả `409 Conflict`, web hiển thị dòng lỗi đỏ `Không thể hủy lịch đã bắt đầu hoặc đã qua`, thẻ **Họp tổng kết hôm qua** vẫn giữ trạng thái `Đã đặt` và vẫn còn nút `Hủy lịch`.
   - Ảnh bằng chứng: `evidence/cancel-yesterday-rejected.png`.
3. Bấm **Hủy lịch** → **Xác nhận hủy** trên **Họp kế hoạch ngày mai**:
   - Hủy thành công (`200 OK`), thẻ **Họp kế hoạch ngày mai** đổi sang `Đã hủy` (ẩn nút `Hủy lịch`), còn thẻ **Họp tổng kết hôm qua** vẫn `Đã đặt`.
   - Ảnh bằng chứng: `evidence/cancel-tomorrow-success.png`.
