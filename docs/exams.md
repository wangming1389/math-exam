# Quản lý đề kiểm tra

## Import đề

Giáo viên có thể tạo đề trực tiếp tại **Quản lý đề → Import đề mới** (`/admin/exams/import`):

1. Chọn file `.docx` có PHẦN I–IV, câu/bài và bảng đáp án; hoặc file `.json` theo mẫu tải ngay trên trang. Giới hạn 3 MB, mỗi lần một đề.
2. Hệ thống đọc công thức Office Math, các phương án trong đoạn văn/bảng, và đáp án dạng hàng hoặc cột. Xem trước, mở từng câu để sửa nội dung, phương án, điểm, đáp án và hướng dẫn giải.
3. Công thức MathType cũ hoặc hình minh họa chưa chuyển được có dấu đánh dấu. Bổ sung công thức/mô tả đủ dữ kiện rồi xóa dấu đánh dấu; hệ thống chặn tạo đề nếu còn phần chưa sửa, sai điểm, thiếu đáp án hoặc công thức không hợp lệ.
4. Xác nhận đã kiểm tra và tạo đề. Đề mới luôn **ẩn**; mở đề trong trang quản lý sau khi kiểm tra.

JSON có thể dùng số lượng câu khác mẫu gốc, tối đa 100 câu/ý; tổng điểm từng phần vẫn là **3 / 2 / 2 / 3**. Các ý đúng/sai dùng chung `groupId`, `groupLabel`, `context` và phải đủ bốn ý. Các ý tự luận chung một bài cũng dùng chung `groupId`. Mẫu tải xuống là dữ liệu giả lập, không chứa đề hoặc đáp án thật.

Trong cấu hình từng đề có hai tùy chọn độc lập:

- **Xáo trộn thứ tự câu**: đảo các nhóm trong từng phần, giữ a–d và các ý chung một bài tự luận đi cùng nhau. Giữ số câu gốc để dẫn chiếu trong đề vẫn chính xác.
- **Xáo trộn đáp án A/B/C/D**: đảo phương án và cập nhật đáp án đúng trong snapshot phía server. Chỉ bật nếu các phương án không phụ thuộc vị trí A/B/C/D; không đảo các ý đúng/sai.

Mỗi lần bắt đầu tạo một snapshot riêng bằng bộ sinh số ngẫu nhiên của Node.js; tải lại trang giữ nguyên thứ tự và deadline. Thay đổi cấu hình chỉ áp dụng cho lượt mới. Phần đúng/sai hiển thị giả thiết một lần và bảng nhận định với cột Đúng/Sai trên desktop, các nút Đúng/Sai theo từng ý trên điện thoại.

Đề, đáp án, hướng dẫn chấm và snapshot bài làm được lưu trong PostgreSQL. Luồng làm bài chỉ đọc dữ liệu đã lưu; DOCX/JSON chỉ được xử lý khi quản trị viên import. Các bảng đều có tiền tố `math_` để tránh đụng dữ liệu khác.

## Seed dữ liệu

Đặt bộ đề JSON đã chuẩn hóa theo schema `Exam` tại `private/exams.json`, hoặc truyền đường dẫn file riêng. Nội dung đề và đáp án được lưu trong database; file nhập thuộc thư mục `private/` đã được loại khỏi Git.

```powershell
pnpm db:seed
# Hoặc truyền đường dẫn JSON theo schema Exam:
pnpm db:seed ./private/bo-de-khac.json
```

Seed chỉ thêm ID chưa tồn tại, không ghi đè đề hay cấu hình đã có. Khi clone repository sang máy khác, chuyển file nhập riêng nếu cần seed database mới. Chạy ứng dụng/deploy với database đã có dữ liệu không cần file này.

Công thức được kiểm tra bằng KaTeX; văn bản được điều chỉnh nhẹ cho giao diện làm bài. Các ý đúng/sai và Bài 4a–4b được tách để lưu, chấm và điều hướng chính xác. Tự luận hiện nhận bài giải bằng văn bản, gồm mô tả hình vẽ; chưa có tải ảnh bài viết tay. Giáo viên cân nhắc cách trình bày khi áp dụng hướng dẫn chấm gốc.

## Nhập công thức tự luận

Ô bài giải và các trường nội dung khi import/chỉnh đề dùng chung trình soạn thảo trực quan. Văn bản và công thức hiển thị ngay trong vùng nhập; bấm vào công thức để sửa số mũ, căn, tử số hoặc mẫu số. Không yêu cầu người dùng sửa ký hiệu phân cách hay mã LaTeX. Khi con trỏ nằm trong ô nhập, có thể dùng:

| Phím tắt | Công thức   |
| -------- | ----------- |
| `Alt+0`  | Công thức   |
| `Alt+1`  | Số mũ       |
| `Alt+2`  | Căn bậc hai |
| `Alt+3`  | Phân số     |
| `Alt+4`  | Chỉ số dưới |

Trên Mac, dùng phím `⌥` thay `Alt`. Chọn phần cần dùng trước khi chèn để đưa vào công thức; sau khi chèn, ô cần sửa được chọn sẵn. Trong công thức, dùng Tab để chuyển ô; ở cuối công thức, dùng phím → để viết tiếp văn bản. Trên thiết bị cảm ứng có bàn phím toán. Nội dung được tự lưu và hiển thị trong trang chấm bài; giới hạn bài giải là 12.000 ký tự.

Tiptap quản lý văn bản, vùng chọn, xuống dòng và undo/redo; node công thức dùng MathLive. Chỉ tải MathLive khi cần hiển thị công thức; font được đóng gói cùng ứng dụng, không gọi CDN. Adapter thuần chuyển document sang chuỗi văn bản và công thức có phân cách theo định dạng hiện có; không lưu HTML và không thay hợp đồng API hay quy tắc chấm điểm. Nguồn API đối chiếu: [Tiptap React](https://tiptap.dev/docs/editor/getting-started/install/react), [MathLive](https://github.com/arnog/mathlive) và type declarations của các phiên bản được khóa trong `pnpm-lock.yaml`.

Khu vực import cho phép bỏ file trước hoặc sau khi xem trước. Bỏ/chọn file khác sẽ xóa bản xem trước, trạng thái xác nhận và lỗi cũ; chọn lại cùng file phải đọc lại từ nguồn. Không tạo hoặc xóa đề trong database cho đến khi xác nhận tạo đề.

## Quy tắc làm bài và chấm

- Thời lượng mặc định **90 phút**, quản trị viên được đặt **1–300 phút** cho từng đề.
- Mỗi lượt bắt đầu lưu bản đề riêng và deadline từ đồng hồ PostgreSQL. Đổi cấu hình không tác động bài đang làm.
- Đồng hồ trên giao diện dựa vào thời gian máy chủ và đồng hồ đơn điệu của trình duyệt. Tải lại trang không khởi động lại thời gian.
- Đáp án tự lưu sau khoảng 700 ms ngừng nhập; nếu lỗi mạng sẽ thử lại mỗi 5 giây. Có bản nháp trong session storage để phục hồi phần chưa gửi trên cùng tab. Giao diện phân biệt rõ **đã lưu trên hệ thống** và **chưa lưu được**.
- Khi hết hạn, máy chủ chỉ chấm phần đã lưu trước deadline; không nhận câu trả lời sửa muộn. Trình duyệt đang mở tự gửi nộp. Nếu đóng trình duyệt, bài được ghi nhận nộp theo deadline khi học sinh hoặc quản trị viên truy cập tiếp; không cần cron.
- Revision và cập nhật có điều kiện ngăn tab cũ ghi đè tab mới. Nộp lại một bài đã nộp trả về cùng kết quả.
- Khách quan **7 điểm** được chấm tự động, từng ý đúng/sai được 0,25 điểm. Số thập phân nhận cả dấu phẩy và dấu chấm.
- Tự luận **3 điểm**, 5 ý, được giáo viên chấm kèm nhận xét. Có thể lưu tạm từng phần. Học sinh chỉ thấy điểm khách quan /7 cho đến khi giáo viên chấm đủ, sau đó thấy tổng /10.
- Trang quản trị hiển thị tổng điểm tạm tính /10, lọc câu sai, đáp án gốc và hướng dẫn chấm; có tìm kiếm, bộ lọc trạng thái và phân trang.
