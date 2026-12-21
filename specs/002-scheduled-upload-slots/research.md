# Research: Scheduled Upload Time Slots

**Feature**: `specs/002-scheduled-upload-slots` | **Date**: 2026-11-09

## Architectural Research & Decisions

### 1. Timer & Countdown Strategy in Manifest V3

- **Decision**: Sử dụng kiến trúc **Wall-Clock Target Polling (`Date.now()`)** chạy định kỳ mỗi 1000ms trong ngữ cảnh Chrome Side Panel.
- **Rationale**: 
  - `setTimeout`/`setInterval` có thể bị trôi thời gian (drift) nếu sử dụng cơ chế đếm lùi biến số.
  - Khi lưu mốc thời gian mục tiêu cụ thể dưới dạng Unix timestamp (`targetTimestamp = targetDate.getTime()`), mỗi nhịp tick chỉ cần tính `remainingMs = targetTimestamp - Date.now()`. Cơ chế này loại bỏ 100% hiện tượng trôi giờ và cho phép cập nhật giao diện đếm ngược `HH:MM:SS` chính xác tuyệt đối.
  - Extension đã hỗ trợ Side Panel (`"side_panel": { "default_path": "popup.html" }` trong `manifest.json`), cho phép giữ ngữ cảnh thực thi liên tục khi người dùng mở bảng bên cạnh trình duyệt.
- **Alternatives Considered**:
  - `chrome.alarms API`: Chỉ có độ phân giải tối thiểu 1 phút (60s), không thể cập nhật đồng hồ đếm ngược từng giây hiển thị trực quan cho người dùng.
  - Background Service Worker: Thường xuyên bị Chrome đưa vào trạng thái inactive sau 30 giây không có sự kiện nếu không giữ kết nối mở.

### 2. Multi-Slot State Representation & Persistence

- **Decision**: Quản lý danh sách các slots dưới dạng mảng JSON thuần túy trong `chrome.storage.local` với khóa `tiktok_auto_upload_schedule_slots`.
- **Rationale**:
  - Đáp ứng nguyên tắc Hiến pháp IV (Fail-Safe State & Progress Persistence) và V (Local-First Privacy).
  - Giữ lại cấu hình khung giờ yêu thích của người dùng giữa các phiên đóng/mở Side Panel.
- **Storage Schema**:
  ```json
  [
    {
      "id": "slot_1700000000000",
      "startTime": "12:00",
      "videoCount": 5,
      "intervalDelayMinutes": 10
    },
    {
      "id": "slot_1700000000001",
      "startTime": "17:30",
      "videoCount": 2,
      "intervalDelayMinutes": 15
    }
  ]
  ```
- **Alternatives Considered**:
  - `window.localStorage`: Không chia sẻ được trạng thái đa ngữ cảnh trong extension MV3 và dễ bị dọn sạch.

### 3. Sequential (FIFO) Video Queue Slicing

- **Decision**: Phân bổ video tuần tự từ mảng tổng `accumulatedFiles` bằng phép cắt chỉ số `slice(startIndex, endIndex)`.
- **Rationale**:
  - Đáp ứng câu trả lời Clarification Q1 (Option A).
  - Giữ nguyên luồng chọn file quen thuộc của người dùng: bấm "Choose Files" 1 lần cho cả ngày.
  - Slot 1 (quota $K_1$) lấy các video từ chỉ số $0$ đến $K_1 - 1$.
  - Slot 2 (quota $K_2$) lấy các video từ chỉ số $K_1$ đến $K_1 + K_2 - 1$.
- **Validation Rule**:
  - Tổng số video của tất cả các slot $\sum K_i$ phải bằng đúng số lượng file được chọn (`accumulatedFiles.length`). Nếu không khớp, UI sẽ cảnh báo và yêu cầu điều chỉnh trước khi cho phép bấm bắt đầu lịch trình.

### 4. Overrun & Transition Mechanics Between Slots

- **Decision**: Nếu một khung giờ (Slot 1) tải lên quá lâu dẫn đến thời gian kết thúc vượt quá giờ bắt đầu của khung giờ kế tiếp (Slot 2), hệ thống sẽ hoàn thành nốt video hiện tại của Slot 1, sau đó **chuyển tiếp tức thì (< 500ms)** sang Slot 2 mà không chờ đợi thêm.
- **Rationale**:
  - Giữ vững tiến độ đăng video, không làm mất video và không phát sinh lỗi bất đồng bộ.

### 5. UI/UX Interaction Design

- **Decision**: Bổ sung tab/chuyển đổi chế độ trên giao diện giữa **"Đăng ngay (Immediate Run)"** và **"Hẹn giờ (Scheduled Run)"**.
- **Rationale**:
  - Tách bạch rõ ràng giữa chế độ chạy batch đơn giản hiện tại và chế độ chạy đa khung giờ mới.
  - Ở chế độ Hẹn giờ, giao diện hiển thị:
    - Danh sách các slot có thể thêm/xóa/sửa (Start Time, Video Count, Delay).
    - Bộ đếm thời gian đếm ngược tới slot tiếp theo.
    - Nút "Đăng ngay slot này (Run Now)" và nút "Hủy lịch (Cancel)".

