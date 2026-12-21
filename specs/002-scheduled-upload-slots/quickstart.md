# Quickstart: Scheduled Upload Time Slots Validation

**Feature**: `specs/002-scheduled-upload-slots` | **Date**: 2026-11-09

Hướng dẫn xác thực tính năng hẹn giờ đăng video theo khung thời gian trên trình duyệt Google Chrome.

## Prerequisites

1. Trình duyệt Google Chrome đã cài đặt tiện ích ở chế độ Developer Mode từ thư mục dự án (`tiktok-auto-upload-ext`).
2. Mở sẵn trang **TikTok Studio Upload** (`https://www.tiktok.com/tiktokstudio/upload`) và đã đăng nhập tài khoản.
3. Mở tiện ích bằng **Side Panel** của Chrome (Click chuột phải vào icon tiện ích chọn "Open in side panel" hoặc mở từ thanh công cụ Side Panel).
4. Chuẩn bị sẵn 4 tệp video kiểm thử (kích thước nhỏ ~2-5MB để thử nghiệm nhanh).

---

## Verification Scenarios

### Kịch bản 1: Cấu hình Khung giờ & Lưu trữ trạng thái (Storage Persistence)
- **Mục tiêu**: Xác thực việc thêm, sửa, xóa slot được lưu tự động vào `chrome.storage.local`.
- **Các bước thực hiện**:
  1. Mở Side Panel tiện ích, chọn tab **"Hẹn giờ"**.
  2. Bấm nút **"+ Thêm khung giờ"**, tạo 2 slot:
     - Slot 1: `12:00`, 3 video, delay 5 phút.
     - Slot 2: `17:30`, 1 video, delay 10 phút.
  3. Đóng Side Panel và mở lại.
- **Kết quả mong đợi**: Cả 2 slot vẫn giữ nguyên đầy đủ các giá trị đã thiết lập.

### Kịch bản 2: Kiểm tra xác thực lệch Quota Video (Quota Validation)
- **Mục tiêu**: Hệ thống chặn kích hoạt nếu tổng quota slot không khớp với số lượng video đã chọn.
- **Các bước thực hiện**:
  1. Chọn 3 video từ máy tính.
  2. Cấu hình 1 slot với quota = 4 video.
  3. Bấm **"Start Lịch trình"**.
- **Kết quả mong đợi**: Hệ thống hiển thị cảnh báo đỏ yêu cầu đồng bộ số video (`Đã cấu hình: 4/3 video`) và không bắt đầu chạy.

### Kịch bản 3: Kiểm tra cảnh báo giờ trong quá khứ (Past Target Time Rejection)
- **Mục tiêu**: Ngăn chặn kích hoạt nếu có slot có thời gian nhỏ hơn giờ hiện tại.
- **Các bước thực hiện**:
  1. Giả sử đồng hồ máy tính hiện tại là `15:00`.
  2. Thiết lập slot có giờ bắt đầu là `14:30`.
  3. Bấm kích hoạt lịch trình.
- **Kết quả mong đợi**: Tiện ích từ chối kích hoạt, đánh dấu đỏ khung giờ không hợp lệ và hiển thị thông báo yêu cầu chọn giờ tương lai trong ngày.

### Kịch bản 4: Đếm ngược và Tự động kích hoạt khi đến giờ (Timed Trigger)
- **Mục tiêu**: Đúng mốc giờ hẹn, tiện ích tự động khởi chạy đăng video của slot đó.
- **Các bước thực hiện**:
  1. Chọn 2 video. Thiết lập Slot 1 có giờ bắt đầu cách thời điểm hiện tại 1 phút (ví dụ: hiện tại 10:00, đặt 10:01).
  2. Bấm "Start Lịch trình".
  3. Quan sát đồng hồ đếm ngược `00:00:59...` giảm dần về `00:00:00`.
- **Kết quả mong đợi**: Khi đến 10:01:00, tiện ích lập tức chuyển sang trạng thái upload video đầu tiên của Slot 1 mà không cần bấm thêm bất cứ nút nào.

### Kịch bản 5: Bỏ qua đếm ngược bằng "Đăng ngay slot này" (Skip Wait)
- **Mục tiêu**: Cho phép kích hoạt ngay lập tức một slot đang chờ mà không thay đổi cấu hình.
- **Các bước thực hiện**:
  1. Khi tiện ích đang trong trạng thái đếm ngược chờ Slot (còn hơn 10 phút).
  2. Bấm nút **"⚡ Đăng ngay slot này (Skip Wait)"**.
- **Kết quả mong đợi**: Bộ đếm giờ dừng ngay lập tức, tiến trình upload bắt đầu trong vòng dưới 200ms.

### Kịch bản 6: Chuyển tiếp đa khung giờ tuần tự (Multi-Slot Progression)
- **Mục tiêu**: Hoàn tất Slot 1 thì tự động chuyển sang trạng thái chờ của Slot 2.
- **Các bước thực hiện**:
  1. Chọn 2 video: Slot 1 (1 video, 10:02), Slot 2 (1 video, 10:06).
  2. Kích hoạt lịch trình. Để Slot 1 đăng xong video thứ nhất.
- **Kết quả mong đợi**: Sau khi video 1 đăng thành công, tiện ích tự động hiển thị bảng đếm ngược chờ mốc `10:06` của Slot 2. Khi hết Slot 2, hiển thị bảng Cảm ơn và copy danh sách file thành công.

