# Nhật ký giao việc

## 1. Lời giao đã dùng

| Lần | Lời giao (chép nguyên văn) | Agent trả về gì | Bạn kiểm thế nào và quyết gì |
|---|---|---|---|
| 1 | Viết bộ test mới trong `tests/cancel-started.test.js` cho đúng 3 tiêu chí trong `docs/criteria.md` (so theo giờ máy chủ), dùng `startTestServer` như `tests/booking-basics.test.js`. Chưa sửa code ứng dụng, chạy `npm test` rồi dừng. | Tạo `tests/cancel-started.test.js` với 3 test: hủy lịch ngày mai (qua ngay), hủy lịch hôm qua (lỗi 200 !== 409), hủy các buổi còn lại của chuỗi bắt đầu hôm qua (lỗi [6,7,8] !== [7,8]). | Tự chạy `npm test` thấy 11 tests, 9 pass, 2 fail đúng nguyên nhân thiếu quy tắc; xem `git status` thấy tệp mới chưa theo dõi → quyết **Giữ** và commit riêng tệp test (`eb21c78`). |
| 2 | Sửa mã ứng dụng để cả 3 test trong `tests/cancel-started.test.js` và 8 test cũ đều xanh. Không sửa bất kỳ tệp nào trong `tests/`. Chạy `npm test` rồi dừng. | Sửa `server/index.js` kiểm tra thời điểm bắt đầu theo giờ máy chủ cho cả hủy đơn và `scope: 'following'`; sửa `src/MyBookingsView.jsx` đóng modal xác nhận khi lỗi để hiện thông báo lỗi. | Tự chạy `npm test` đạt 11/11 pass; kiểm `git diff -- tests` trống và `git diff --stat` chỉ đổi 2 tệp → quyết **Giữ** và commit bước Xanh (`9327815`). |
| 3 | Dọn gọn phần xử lý hủy lịch vừa thêm bằng cách tách sang `server/cancel.js`, không đổi hành vi, không sửa `tests/`. Chạy lại `npm test`. | Tạo `server/cancel.js` (`hasBookingStarted`, `cancelBooking`) và rút gọn nhánh `/cancel` trong `server/index.js`. | Tự chạy `npm test` vẫn 11/11 pass; đọc diff thấy gọn hơn và hành vi không đổi → quyết **Giữ** và commit bước Dọn (`7e38463`). |

## 2. Kết quả test

| Mốc | Lệnh | Dòng tổng kết (tests, pass, fail) | Dòng lỗi chính | Commit |
|---|---|---|---|---|
| Trước khi làm | `npm test` | `tests 8, pass 8, fail 0` | Không có | `1b125c9` |
| Đỏ (Red) | `npm test` | `tests 11, pass 9, fail 2` | `200 !== 409` (hủy lịch hôm qua); `[6, 7, 8] !== [7, 8]` (hủy các buổi còn lại) | `eb21c78` |
| Xanh (Green) | `npm test` | `tests 11, pass 11, fail 0` | Không có | `9327815` |
| Dọn (Refactor) | `npm test` | `tests 11, pass 11, fail 0` | Không có | `7e38463` |

## 3. Thử làm hỏng

| Làm hỏng chỗ nào | Test đỏ hay xanh | Mình làm gì tiếp |
|---|---|---|
| Đổi `hasBookingStarted` trong `server/cancel.js` luôn trả `false` (giả lập bỏ điều kiện kiểm tra giờ bắt đầu) | **Đỏ** (`tests 11, pass 9, fail 2`: trượt đúng 2 test hủy lịch hôm qua `200 !== 409` và hủy chuỗi lặp `[6, 7, 8] !== [7, 8]`) | Khôi phục bằng `git restore server/cancel.js` và chạy lại `npm test` về xanh `11/11`. Xác nhận 2 test mới thật sự bắt được lỗi quy tắc. |

## 4. Một chỗ agent làm lệch hoặc làm thiếu

- Lệch gì: Ở bước Xanh khi thêm `setConfirmTarget(null)` vào nhánh `catch` trong `src/MyBookingsView.jsx`, thao tác sửa nhanh lúc đầu vô tình chèn thêm 1 dòng `setConfirmTarget(null)` vào cả hàm `loadBookings` không liên quan.
- Phát hiện bằng cách nào: Đọc lại `src/MyBookingsView.jsx` và `git diff` trước khi commit bước Xanh.
- Đã xử lý và kiểm lại ra sao: Xóa dòng thừa trong `loadBookings`, chỉ giữ lại đúng chỗ đóng modal lỗi trong `handleConfirmCancel`, chạy lại `npm test` (`11/11` pass) và kiểm tra thực tế trên web (bấm hủy lịch hôm qua modal tự đóng và hiện rõ dòng lỗi đỏ `Không thể hủy lịch đã bắt đầu hoặc đã qua`).

## 5. Giải thích bằng lời của mình

- **Test nào canh quy tắc, nó gửi gì và mong gì?**
  - Test 1 (`hủy lịch trong tương lai thì được`): tạo lịch ngày mai (`localDateOffset(1)`), gửi `PATCH /api/bookings/:id/cancel` với `{scope: 'single'}`, mong mã `200` và trạng thái lưu trong CSDL là `'cancelled'`.
  - Test 2 (`hủy lịch đã bắt đầu hoặc đã qua thì bị từ chối 409 và vẫn Đã đặt`): tạo lịch ngày hôm qua (`localDateOffset(-1)`), gửi `PATCH /api/bookings/:id/cancel` với `{scope: 'single'}`, mong mã `409` và trạng thái trong CSDL vẫn giữ nguyên `'booked'`.
  - Test 3 (`hủy các buổi còn lại chỉ hủy những buổi chưa bắt đầu`): đặt chuỗi lặp 3 tuần bắt đầu từ ngày hôm qua (1 buổi đã qua, 2 buổi ở tương lai), gửi `PATCH /api/bookings/:id/cancel` với `{scope: 'following'}` trên buổi đầu, mong mã `200`, `cancelledIds` chỉ gồm 2 buổi tương lai, buổi đã qua vẫn `'booked'` còn 2 buổi tương lai đổi thành `'cancelled'`.
- **Bộ test còn chưa canh điều gì?**
  - Chưa canh mốc ranh giới chính xác tới phút ngay trong ngày hôm nay (ví dụ cuộc họp diễn ra đúng hôm nay và vừa bắt đầu cách đây 1 phút hoặc đúng phút hiện tại `startTime === now`, hay cuộc họp sắp bắt đầu sau 1 phút).
  - Chưa canh trường hợp gọi `scope: 'following'` trên chuỗi lặp mà **tất cả** các buổi từ buổi đang chọn trở đi đều đã bắt đầu/đã qua (mã `409`), cũng như chưa có test giao diện tự động (UI/E2E) kiểm tra hộp thoại xác nhận và thông báo lỗi trên trình duyệt.
