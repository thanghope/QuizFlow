# QuizFlow · Gói VIP và hạn mức

## Phạm vi bản cập nhật

Ứng dụng hiện dùng Node.js và tệp JSON `data/quizflow.json`. Bản cập nhật giữ mô hình này và các màn hình tạo đề hiện có. Không gian giáo viên hiện tại có một chủ sở hữu. Các trường người dùng là dữ liệu mô hình, chưa có đăng nhập email hoặc Google. Không có webhook thanh toán tự động trong bản này.

## File sửa

| File | Thay đổi |
| --- | --- |
| `engine.js` | Gọi nghiệp vụ hạn mức khi tạo hoặc đồng bộ bộ đề. |
| `server.cjs` | Nạp cấu hình thanh toán, phục vụ trang `/vip` và trả lỗi hạn mức. |
| `app.js` | Kiểm tra kết quả lưu từ máy chủ trước khi lưu đề mới, thêm mục VIP. |
| `portal.js` | Khôi phục thư viện qua cùng luồng kiểm tra hạn mức. |
| `shell.html`, `build.cjs`, `style.css` | Đóng gói giao diện và mô-đun mới. |
| `package.cjs` | Đưa các file vận hành mới vào ZIP. |

## File mới

| File | Nội dung |
| --- | --- |
| `billing.js` | Mô hình Users, Transactions, nhật ký tạo đề, hạn mức, đơn và thời hạn VIP. |
| `billing-config.cjs` | Đọc cấu hình giá và tài khoản nhận chuyển khoản. |
| `billing-ui.js` | Trang so sánh gói, tạo đơn, xem VietQR và trạng thái. |
| `manage-billing.cjs` | Lệnh quản lý dữ liệu người dùng và xác nhận đơn thủ công. |
| `.env.example` | Các biến cấu hình được hỗ trợ. |

## Dữ liệu và quy tắc

`users` lưu `id`, `email`, `provider` (local/google), `role` (user/admin), `plan` (free/vip), `vipExpiresAt` và `passwordHash` nullable. Đây là mô hình dữ liệu để mở rộng, chưa phải tài khoản đăng nhập.

`transactions` lưu `id`, `userId`, `amount` bằng VND, `status` (pending/paid), `createdAt` và `paidAt` khi xác nhận.

`deckCreations` lưu sự kiện tạo đề. Xóa đề không hoàn lại lượt. Đề hiện có lúc nâng cấp được ghi nhận là dữ liệu cũ và không tính vào ngày mới. Đề mới và bản nháp mới đều sử dụng một lượt. Sửa đề đã có không sử dụng thêm lượt.

Hạn mức Free là 5 lượt/ngày theo `Asia/Ho_Chi_Minh`. VIP chỉ không giới hạn khi ngày hết hạn lớn hơn thời điểm hiện tại. `remainingToday` là số lượt còn lại hoặc `null` khi không giới hạn. Phản hồi lỗi 403 có `remainingToday` và `resetAt`.

## API nghiệp vụ

Các thao tác dùng đường dẫn `/api/workspace` hiện có.

- POST với `action: "billing.get"` trả gói, số lượt, thời điểm làm mới và đơn.
- POST với `action: "deck.create", deck: {...}` tạo đề và trả `allowance`.
- PUT workspace kiểm tra các ID đề mới trước khi cập nhật toàn bộ thư viện.
- POST với `action: "order.create"` tạo đơn pending và trả thông tin đơn cùng gói.
- POST với `action: "order.confirmDemo", id: "QF..."` mô phỏng khi bật chế độ dev.

Việc xác nhận một đơn đã paid không cộng thêm ngày lần nữa. Đơn mới cộng 30 ngày từ ngày hết hạn còn hiệu lực, hoặc từ hiện tại nếu đã hết hạn.

## Cấu hình

Sao chép `.env.example` thành `.env` cạnh `server.cjs`.

| Biến | Ý nghĩa |
| --- | --- |
| `VIP_PRICE_VND` | Giá 30 ngày, mặc định 99000 VND. |
| `VIETQR_BANK_ID` | Mã ngân hàng cho VietQR. |
| `VIETQR_ACCOUNT_NO` | Số tài khoản nhận. |
| `VIETQR_ACCOUNT_NAME` | Tên người nhận. |
| `QUIZFLOW_OWNER_EMAIL` | Email hiển thị khi khởi tạo chủ không gian. |
| `QUIZFLOW_DEV_BILLING` | Đặt 1 để hiện nút mô phỏng thanh toán. Mặc định 0. |

Ảnh QR sử dụng đường dẫn Quick Link của VietQR, được tải từ dịch vụ VietQR khi mở trang có đơn chờ. Tài liệu định dạng tại https://www.vietqr.io/qr-dong.

## Lệnh quản lý dữ liệu

Dừng máy chủ trước khi dùng lệnh vì cả hai cùng ghi tệp JSON.

```sh
node manage-billing.cjs owner --email teacher@example.com
node manage-billing.cjs user --email another@example.com --provider local --role user --plan free
node manage-billing.cjs owner --id USER_ID
node manage-billing.cjs confirm --id ORDER_ID
```

Lệnh user chỉ thêm bản ghi mô hình. Lệnh confirm là xác nhận thủ công sau khi người vận hành đã đối chiếu khoản chuyển khoản. Chạy lại máy chủ sau khi cập nhật.

## Xây dựng từ mã nguồn

Máy chủ chạy với Node.js 18+. Để dựng lại HTML, dùng Node.js 22+ và chạy từ thư mục chứa `work`.

```sh
npm install --prefix work/deps
node work/build.cjs
node work/package.cjs
```

Kết quả nằm trong `outputs`. Mã giao diện chính nằm ở `work/app.js`, phần cổng học sinh và giáo viên ở `work/portal.js`. Các mô-đun mới được ghép khi build.
