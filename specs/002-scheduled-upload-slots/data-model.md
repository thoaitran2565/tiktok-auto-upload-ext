# Data Model: Scheduled Upload Time Slots

**Feature**: `specs/002-scheduled-upload-slots` | **Date**: 2026-11-09

## Entities & Relationships

### 1. Schedule Slot (`ScheduleSlot`)

Đại diện cho một khung thời gian được lên lịch đăng video trong ngày.

| Trường | Kiểu dữ liệu | Bắt buộc | Mô tả & Ràng buộc |
|:-------|:-------------|:---------|:-------------------|
| `id` | `string` | Có | Định danh duy nhất của slot (ví dụ: `slot_1731150000000`). |
| `startTime` | `string` | Có | Giờ bắt đầu ở định dạng 24-giờ `HH:MM` (ví dụ: `"12:00"`, `"17:30"`). |
| `videoCount` | `number` | Có | Số lượng video đăng trong khung giờ này (số nguyên dương ≥ 1). |
| `intervalDelayMinutes` | `number` | Có | Thời gian chờ giữa các video trong slot (phút, số thực ≥ 0, bước 0.5). |
| `status` | `string` | Có | Trạng thái: `'pending'`, `'waiting'`, `'in_progress'`, `'completed'`, `'skipped'`. |
| `assignedVideoStartIndex` | `number` | Có | Chỉ số video đầu tiên được phân bổ trong mảng `accumulatedFiles`. |
| `assignedVideoEndIndex` | `number` | Có | Chỉ số video cuối cùng (không bao gồm) được phân bổ. |

### 2. Schedule Session (`ScheduleSession`)

Đại diện cho phiên thực thi lịch trình tổng thể của người dùng.

| Trường | Kiểu dữ liệu | Mô tả |
|:-------|:-------------|:------|
| `mode` | `'immediate' \| 'scheduled'` | Chế độ chạy hiện tại (đăng ngay lập tức hoặc chạy theo khung giờ hẹn). |
| `slots` | `ScheduleSlot[]` | Danh sách các khung giờ được cấu hình theo thứ tự thời gian. |
| `currentSlotIndex` | `number` | Chỉ số slot đang chờ hoặc đang chạy (0 đến `slots.length - 1`). |
| `isRunning` | `boolean` | Cờ báo hiệu phiên lịch trình đang hoạt động. |
| `isScheduleWaiting` | `boolean` | Đang trong trạng thái đếm ngược chờ đến mốc giờ của slot tiếp theo. |
| `activeTimerId` | `number \| null` | Tham chiếu bộ đếm thời gian (`setInterval` / `setTimeout`). |

---

## State Transitions (Vòng đời thực thi lịch trình)

```mermaid
stateDiagram-v2
    [*] --> Idle: Mở giao diện / Nạp cấu hình slots

    state Idle {
        [*] --> ConfiguringSlots: Thêm/Sửa/Xóa Slot & Chọn Files
        ConfiguringSlots --> ReadyToSchedule: Tổng quota == Tổng video & Giờ trong tương lai
    }

    Idle --> ScheduleWaiting: Người dùng bấm "Kích hoạt lịch trình"
    
    state ScheduleWaiting {
        [*] --> CountdownToNextSlot: Đếm ngược HH:MM:SS tới startTime của currentSlot
        CountdownToNextSlot --> CountdownToNextSlot: Mỗi nhịp tick 1000ms
        CountdownToNextSlot --> UploadingSlotVideos: Đến mốc startTime HOẶC bấm "Đăng ngay slot này"
    }

    state UploadingSlotVideos {
        [*] --> UploadSingleVideo: Kéo thả, điền caption, bấm đăng TikTok
        UploadSingleVideo --> CheckSlotQuota: Video đăng xong
        CheckSlotQuota --> InterVideoDelay: Chưa hết quota video của slot
        InterVideoDelay --> UploadSingleVideo: Hết countdown delay giữa các video
        CheckSlotQuota --> SlotFinished: Đã đủ quota video của slot
    }

    UploadingSlotVideos --> ScheduleWaiting: Còn slot tiếp theo trong danh sách
    UploadingSlotVideos --> SessionCompleted: Đã hoàn tất slot cuối cùng

    ScheduleWaiting --> Idle: Bấm "Hủy lịch (Stop/Cancel)"
    UploadingSlotVideos --> Idle: Bấm "Hủy lịch (Stop/Cancel)"
    SessionCompleted --> [*]: Hiển thị thông báo hoàn tất & tổng kết
```

---

## Validation & Business Rules

1. **Ràng buộc mốc giờ trong ngày**:
   - `startTime` phải có định dạng regex `^([01]\d|2[0-3]):([0-5]\d)$`.
   - Khi bấm bắt đầu lịch trình, mọi slot phải có mốc giờ lớn hơn giờ hiện tại của hệ thống (`targetTime > now`).
2. **Ràng buộc số lượng quota**:
   - $\sum_{i=0}^{N-1} \text{slot}[i].\text{videoCount} == \text{accumulatedFiles.length}$.
   - Nếu tổng quota nhỏ hơn hoặc lớn hơn số video được chọn, hệ thống vô hiệu hóa nút kích hoạt và hiển thị badge cảnh báo chênh lệch số lượng.
3. **Thứ tự thực thi**:
   - Các slot được tự động sắp xếp tăng dần theo mốc thời gian `startTime` để đảm bảo luồng thực thi tuần tự tự nhiên.

