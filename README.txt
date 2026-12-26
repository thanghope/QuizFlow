QUIZFLOW — KHÔNG GIAN GIAO VÀ LÀM BÀI

1. Cài Node.js phiên bản 18 trở lên nếu máy chưa có.
2. Giải nén toàn bộ thư mục QuizFlow.
3. Chạy start.bat trên Windows. Trên macOS hoặc Linux, mở terminal trong thư mục và chạy: node server.cjs
4. Mở liên kết “Giáo viên” được in trong cửa sổ máy chủ.
5. Vào Giao bài, chọn đề, thiết lập thời gian và tạo mã bài.
6. Chọn Chia sẻ để gửi liên kết hoặc mã bài cho học sinh. Học sinh mở cổng học sinh bằng địa chỉ mạng được hiển thị, nhập mã, họ tên và lớp.
7. Vào Kết quả để xem bài nộp, chi tiết và xuất CSV.

Máy giáo viên và học sinh cần truy cập được cùng máy chủ. Bản này phù hợp cho mạng cục bộ. Giữ cửa sổ máy chủ mở trong lúc học sinh làm bài.

Dữ liệu được lưu trong thư mục data cạnh server.cjs. Sao lưu thư mục data để giữ đề và kết quả. Liên kết giáo viên thay đổi mỗi lần khởi động máy chủ.

Đây là bản một không gian giáo viên. Học sinh nhập tên và lớp để tham gia, chưa có tài khoản học sinh hoặc xác minh danh tính. Bản này hỗ trợ câu hỏi trắc nghiệm một đáp án. PDF dạng ảnh cần được chuyển thành văn bản trước khi nhập.

QuizFlow.html cũng có thể mở trực tiếp để nhập đề và dùng thử trên cùng trình duyệt. Để giao bài cho thiết bị khác, hãy chạy máy chủ như hướng dẫn trên.

Để chuyển đề từ bản HTML sang máy chủ, vào Thư viện đề và chọn Sao lưu. Mở trang giáo viên của máy chủ, vào Thư viện đề và chọn Khôi phục tệp JSON vừa lưu.
