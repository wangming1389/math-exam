# Giao diện Học Toán

## Các lựa chọn sản phẩm đã thống nhất

- Tên ứng dụng: **Học Toán**. Khai báo ở `src/shared/lib/brand.ts`; không tạo thêm tên/wordmark ở từng trang.
- Logo header dùng chính `/icon.svg`, cũng là file icon của tab do Next.js phục vụ. Không vẽ lại bản SVG riêng, không xoay/cắt/đổi màu khiến logo khác favicon.
- Navy và trắng là màu chính, vàng đất là điểm nhấn. Cả sáng và tối lấy màu từ token trong `styles/theme.css`.
- Trang chủ là danh sách card đề, không có hero/banner marketing, lời giới thiệu dài, hình trang trí hoặc gradient.
- Card không có dải viền màu trên cùng. Viền bao quanh mảnh, khoảng cách rõ ràng và nút “Làm bài” dễ thấy ngay trên điện thoại.
- Không hiển thị tên trường ở card. Dữ liệu nguồn vẫn có thể được giữ riêng để truy vết import. Không dùng dấu chấm giữa các mục thông tin; tách dòng hoặc dùng câu đầy đủ.
- Dùng “và” trong nhãn tiếng Việt thay cho ký tự ampersand. Quy tắc này áp dụng nội dung giao diện, không đổi toán tử JavaScript hoặc cú pháp ma trận LaTeX.

## Input và điều hướng

Cỡ chữ dùng `rem` theo font gốc 15 px để toàn bộ trang học sinh/quản trị, tiêu đề, form và metadata thu nhỏ nhất quán. Giữ Be Vietnam Pro, theme token và kiểm tra cả mobile lẫn desktop khi đổi typography.

Text input, textarea và select khi focus chỉ đổi sang viền đậm hơn bằng `--input-focus`, không thêm box-shadow, outline ngoài hoặc làm layout nhảy. Nút, link, radio và checkbox vẫn cần trạng thái focus bàn phím nhìn thấy được.

Đếm giờ luôn dễ thấy, không bị nút đổi theme đẩy tràn màn hình. Kiểm tra ở 360/390 px và desktop. Điện thoại dùng một cột; tránh nhét tên/lớp hoặc metadata dài vào một hàng bắt buộc.

Lựa chọn sáng/tối được nhớ trên trình duyệt, lần đầu theo thiết bị. Theme chỉ thay giao diện; không khởi tạo lại bài làm, đáp án hoặc deadline. Không đưa token theme riêng lẻ bằng inline style vào component.

## Dạng câu hỏi và kết quả

- Nhiều lựa chọn: bốn phương án A/B/C/D, một lựa chọn.
- Đúng/sai: một giả thiết chung, bốn nhận định a–d; desktop có hai cột Đúng/Sai, mobile có hai lựa chọn rõ ràng dưới mỗi ý.
- Trả lời ngắn: ô nhập kết quả, nhận dấu phẩy và dấu chấm thập phân.
- Tự luận và chỉnh nội dung đề: dùng chung `MathInput`, soạn văn bản và sửa công thức trực tiếp trong vùng nhập. Công thức phải hiển thị như bản xem, không để lộ mã LaTeX/ký hiệu phân cách trong ô soạn. Nút chèn và phím tắt hoạt động tại con trỏ, không can thiệp khi IME đang gõ; giữ nguyên tự lưu và deadline. `MathText` dùng khi chỉ đọc. Giáo viên chấm theo hướng dẫn, không tự chấm chứng minh bằng so khớp chuỗi.

Import: nút “Chọn file” và “Đọc và xem trước” cùng chiều rộng, chiều cao và cùng hàng trên desktop/mobile. Tên file và nút “Bỏ file đã chọn” nằm ở hàng riêng bên dưới; tên dài được rút gọn và nút xóa có nhãn truy cập. Bỏ file phải xóa cả bản xem trước và trạng thái xác nhận cũ.

Nút xóa dùng chung nhãn **“Xóa câu trả lời”**, không thêm hậu tố a/b/c/d. Mỗi nút chỉ xóa đáp án của trường/câu chứa nó; context của fieldset xác định câu tương ứng.

Kết quả phải phân biệt **7 điểm máy chấm** và **3 điểm tự luận**. Khi mới chấm một phần tự luận, học sinh vẫn thấy điểm tự động trên mẫu số 7; chỉ chuyển sang tổng /10 sau khi đủ điểm tự luận.

Giao diện có trạng thái loading, lỗi và thành công cụ thể. Không báo “đã lưu” khi server chưa xác nhận. Dialog có nhãn và đóng bằng bàn phím; điều khiển icon có accessible name. Đảm bảo độ tương phản ở cả hai theme, không dùng chỉ màu để biểu thị đúng/sai.
