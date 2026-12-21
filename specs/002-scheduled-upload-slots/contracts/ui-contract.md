# UI & Interaction Contract: Scheduled Upload Time Slots

**Feature**: `specs/002-scheduled-upload-slots` | **Date**: 2026-11-09

## DOM Elements & Structural Contract

### 1. Mode Switcher (Chuyển chế độ hoạt động)

| Element ID | Tag | Chức năng | Hành vi hiển thị |
|:-----------|:----|:----------|:------------------|
| `#modeSelector` | `div` | Thanh điều hướng tab trên đầu popup/side panel | Chứa 2 tab: "Đăng ngay" và "Hẹn giờ". |
| `#tabImmediate` | `button` | Chuyển sang chế độ tải ngay (giao diện hiện tại) | Kích hoạt hiển thị giao diện nhập delay đơn giản. |
| `#tabScheduled` | `button` | Chuyển sang chế độ hẹn giờ theo khung thời gian | Kích hoạt hiển thị `#scheduleSection`. |

### 2. Schedule Configuration Section (`#scheduleSection`)

| Element ID | Tag | Chức năng | Hành vi hiển thị |
|:-----------|:----|:----------|:------------------|
| `#scheduleSection` | `div` | Khung chứa toàn bộ cấu hình hẹn giờ | Ẩn khi ở chế độ Đăng ngay, hiện khi ở tab Hẹn giờ. |
| `#sidePanelHint` | `div` | Hộp thông báo khuyến nghị ghim Side Panel | Luôn hiển thị cảnh báo hướng dẫn người dùng giữ Side Panel mở. |
| `#slotListContainer` | `div` | Danh sách các thẻ khung giờ (Slot Cards) | Render danh sách các slot hiện có. |
| `#addSlotBtn` | `button` | Nút "Thêm khung giờ" | Bổ sung thêm 1 slot mới vào danh sách. |
| `#scheduleSummaryBadge`| `div` | Tổng kết: `Đã cấu hình: X/Y video` | Đổi màu đỏ nếu $X \neq Y$, màu xanh khi $X == Y$. |

### 3. Slot Card Template Component (`.slot-card`)

Mỗi dòng slot trong `#slotListContainer` chứa:
- `input[type="time"].slot-time`: Chọn giờ `HH:MM`.
- `input[type="number"].slot-count`: Nhập số video quota (mặc định 1).
- `input[type="number"].slot-delay`: Nhập delay giữa các video (phút, mặc định 5.0).
- `button.slot-delete-btn`: Nút xóa khung giờ.

### 4. Countdown & Schedule Progress Panel (`#scheduleProgressPanel`)

| Element ID | Tag | Chức năng | Hành vi hiển thị |
|:-----------|:----|:----------|:------------------|
| `#scheduleProgressPanel` | `div` | Bảng hiển thị khi lịch trình đang chạy | Hiện khi `isScheduleWaiting == true`. |
| `#nextSlotCountdown` | `div` | Đếm ngược tới slot tiếp theo (`00:15:32`) | Cập nhật mỗi 1000ms theo wall-clock. |
| `#currentSlotTitle` | `div` | Tiêu đề: "Đang chờ khung giờ 12:00 (5 video)" | Cập nhật theo slot đang active. |
| `#skipToSlotBtn` | `button` | Nút "⚡ Đăng ngay slot này (Skip Wait)" | Bỏ qua thời gian đếm ngược, kích hoạt slot ngay lập tức. |
| `#cancelScheduleBtn` | `button` | Nút "Dừng / Hủy lịch trình" | Hủy toàn bộ timer và trở về trạng thái Idle. |

---

## Event Listener Contracts

1. **`#tabImmediate` / `#tabScheduled` Click**:
   - Chuyển đổi trạng thái `active` giữa 2 tabs.
   - Ẩn/Hiện tương ứng `#inputSection` đơn giản và `#scheduleSection`.
2. **`#addSlotBtn` Click**:
   - Thêm một item mới vào mảng `slots`.
   - Render thêm một dòng slot mới vào `#slotListContainer`.
   - Lưu cập nhật vào `chrome.storage.local`.
   - Kiểm tra và cập nhật `#scheduleSummaryBadge`.
3. **Thay đổi trong Slot Inputs (`.slot-time`, `.slot-count`, `.slot-delay`)**:
   - Lắng nghe sự kiện `input` và `change`.
   - Cập nhật dữ liệu tương ứng trong mảng `slots`.
   - Tự động lưu vào `chrome.storage.local`.
   - Xác thực lại tổng số video: $\sum \text{videoCount} == \text{accumulatedFiles.length}$.
4. **Nút "Start / Kích hoạt lịch" Click**:
   - Kiểm tra điều kiện:
     + Đã chọn ít nhất 1 video.
     + Tab hiện tại là TikTok Studio.
     + Mọi slot đều có `startTime` lớn hơn thời gian hiện tại.
     + Tổng quota của các slot bằng đúng số video đã chọn.
   - Nếu hợp lệ: Bật `isRunning = true`, khóa các ô nhập liệu, chuyển sang trạng thái chờ slot đầu tiên.
5. **Nút `#skipToSlotBtn` Click**:
   - Đặt cờ bỏ qua chờ slot, kích hoạt tiến trình tải lên của slot đó ngay lập tức.

