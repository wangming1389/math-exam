# Học Toán

Ứng dụng luyện đề Toán 9 bằng **Next.js App Router + TypeScript + PostgreSQL (Neon)**. Một ứng dụng, một lần deploy lên Vercel; tổ chức theo modular monolith, với domain, application, infrastructure và presentation tách biệt.

## Chạy tại máy

Yêu cầu Node.js 22+, pnpm 10 và PostgreSQL/Neon. Phiên bản pnpm được ghim trong `packageManager`; nếu máy chưa có pnpm, chạy `corepack enable`.

```powershell
pnpm install --frozen-lockfile
# Sao chép .env.example thành .env.local và điền cấu hình nếu thiết lập máy mới.
pnpm db:migrate
pnpm dev
```

- Học sinh: <http://localhost:3000>
- Giáo viên: <http://localhost:3000/admin>
- Tài khoản máy hiện tại được tạo riêng trong `local-admin.txt`, không đưa vào Git.

Nút mặt trăng/mặt trời chuyển giao diện sáng/tối trên trang học sinh, phòng làm bài và quản trị. Lần đầu theo cài đặt thiết bị; lựa chọn riêng được nhớ trên trình duyệt và đồng bộ giữa các tab. Đổi giao diện không làm thay đổi bài làm hay thời gian.

Database đã được nhập hai đề từ `D:\QUANG\data`. Mỗi đề có 22 câu/bài, 29 ý, tổng 10 điểm. Trang chủ chỉ yêu cầu tên và lớp sau khi học sinh chọn làm đề.

## Cấu hình

| Biến             | Ý nghĩa                                                        |
| ---------------- | -------------------------------------------------------------- |
| `DATABASE_URL`   | Chuỗi kết nối PostgreSQL có TLS; dùng endpoint pooled của Neon |
| `ADMIN_USERNAME` | Tên đăng nhập quản trị, mặc định `admin`                       |
| `ADMIN_PASSWORD` | Mật khẩu quản trị; ứng dụng tự tạo hash scrypt phía server     |

Chỉ cần ba biến trên ở Vercel hoặc `.env.local`. Không dùng tiền tố `NEXT_PUBLIC_` cho chúng. Ứng dụng sinh salt và hash scrypt nội bộ, không yêu cầu tạo hash bằng lệnh riêng. `.env.local`, `local-admin.txt` và `private/` đã được bỏ qua trong Git.

## Triển khai Vercel

CI trong `.github/workflows/ci.yml` kiểm tra code/build khi push hoặc mở PR. Chạy E2E tại máy bằng `pnpm verify`, độc lập với GitHub Actions; xem [hướng dẫn CI và deploy](docs/ci.md).

1. Đưa mã nguồn lên một repository. Giữ nguyên `.gitignore` để không đưa mật khẩu hoặc bộ đề gốc vào repository.
2. Import repository trên Vercel, chọn preset **Next.js**, Node.js **22.x**. Build command: `pnpm build`.
   Giữ Install Command ở mặc định để Vercel đọc `pnpm-lock.yaml`.
3. Thêm `DATABASE_URL`, `ADMIN_USERNAME`, `ADMIN_PASSWORD` theo bảng trên.
4. Chạy `pnpm db:migrate` với database đích trước khi dùng ứng dụng. Với Neon đã cấu hình trên máy này, migration và dữ liệu hai đề đã có sẵn.
5. Deploy và mở `/admin` để đăng nhập. Đặt thời lượng/mở hoặc ẩn đề trong **Quản lý đề**.

Không cần NestJS, tiến trình nền, ổ đĩa ghi được hoặc WebSocket trên server. Các route dùng Node.js runtime mặc định. Tài liệu nền tảng: [Next.js deployment](https://nextjs.org/docs/app/getting-started/deploying), [Vercel environment variables](https://vercel.com/docs/environment-variables).

## Dữ liệu đề

Giáo viên có thể tạo đề trực tiếp tại **Quản lý đề → Import đề mới** (`/admin/exams/import`):

1. Chọn một file `.docx` giống hai đề gốc, có PHẦN I–IV, câu/bài và bảng đáp án; hoặc file `.json` theo mẫu tải ngay trên trang. Giới hạn 3 MB, mỗi lần một đề.
2. Hệ thống đọc công thức Office Math, các phương án trong đoạn văn/bảng, và đáp án dạng hàng hoặc cột. Xem trước, mở từng câu để sửa nội dung, phương án, điểm, đáp án và hướng dẫn giải.
3. Công thức MathType cũ hoặc hình minh họa chưa chuyển được có dấu đánh dấu. Bổ sung công thức/mô tả đủ dữ kiện rồi xóa dấu đánh dấu; hệ thống chặn tạo đề nếu còn phần chưa sửa, sai điểm, thiếu đáp án hoặc công thức không hợp lệ.
4. Xác nhận đã kiểm tra và tạo đề. Đề mới luôn **ẩn**; mở đề trong trang quản lý sau khi kiểm tra.

JSON có thể dùng số lượng câu khác mẫu gốc, tối đa 100 câu/ý; tổng điểm từng phần vẫn là **3 / 2 / 2 / 3**. Các ý đúng/sai dùng chung `groupId`, `groupLabel`, `context` và phải đủ bốn ý. Các ý tự luận chung một bài cũng dùng chung `groupId`. Mẫu tải xuống là dữ liệu giả lập, không chứa đề hoặc đáp án thật.

Trong cấu hình từng đề có hai tùy chọn độc lập:

- **Xáo trộn thứ tự câu**: đảo các nhóm trong từng phần, giữ a–d và các ý chung một bài tự luận đi cùng nhau. Giữ số câu gốc để dẫn chiếu trong đề vẫn chính xác.
- **Xáo trộn đáp án A/B/C/D**: đảo phương án và cập nhật đáp án đúng trong snapshot phía server. Chỉ bật nếu các phương án không phụ thuộc vị trí A/B/C/D; không đảo các ý đúng/sai.

Mỗi lần bắt đầu tạo một snapshot riêng bằng bộ sinh số ngẫu nhiên của Node.js; tải lại trang giữ nguyên thứ tự và deadline. Thay đổi cấu hình chỉ áp dụng cho lượt mới. Phần đúng/sai hiển thị giả thiết một lần và bảng nhận định với cột Đúng/Sai trên desktop, các nút Đúng/Sai theo từng ý trên điện thoại.

Đề, đáp án, hướng dẫn chấm và snapshot bài làm được lưu trong PostgreSQL. Luồng làm bài chỉ đọc dữ liệu đã lưu; DOCX/JSON chỉ được xử lý khi quản trị viên import. Các bảng đều có tiền tố `math_` để tránh đụng dữ liệu khác.

File nhập ban đầu nằm tại **`private/exams.json` trên máy hiện tại**; chứa hai đề đã chuyển từ DOCX sang văn bản và LaTeX, không được đưa vào Git hay bundle trình duyệt. Khi cần nhập sang database khác:

```powershell
pnpm db:seed
# Hoặc truyền đường dẫn JSON theo schema Exam:
pnpm db:seed "D:\du-lieu-rieng\exams.json"
```

Seed chỉ thêm ID chưa tồn tại, không ghi đè đề hay cấu hình đã có. Khi clone repository sang máy khác, chuyển file nhập riêng nếu cần seed database mới. Chạy ứng dụng/deploy với database đã có dữ liệu không cần file này.

Công thức được kiểm tra bằng KaTeX; văn bản được điều chỉnh nhẹ cho giao diện làm bài. Các ý đúng/sai và Bài 4a–4b được tách để lưu, chấm và điều hướng chính xác. Tự luận hiện nhận bài giải bằng văn bản, gồm mô tả hình vẽ; chưa có tải ảnh bài viết tay. Giáo viên cân nhắc cách trình bày khi áp dụng hướng dẫn chấm gốc.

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

## Kiến trúc và an toàn dữ liệu

Xem [mục lục tài liệu](docs/README.md) để đọc kiến trúc, quy tắc code, UI, kiểm thử và workflow bảo trì. `AGENTS.md` trỏ đến các quy tắc này; ESLint và `pnpm architecture:check` kiểm tra ranh giới module cùng vòng lặp import.

- Module server có `server-only`; API học sinh chiếu qua DTO riêng để loại đáp án, hướng dẫn chấm và owner hash.
- Bài làm được sở hữu bằng cookie ngẫu nhiên `HttpOnly`, `SameSite=Lax`; database chỉ lưu hash token. Biết ID bài của người khác không đủ để xem bài.
- Phiên quản trị lưu trên database, hết hạn sau 12 giờ và thu hồi khi đăng xuất. Có giới hạn số lần đăng nhập và bắt đầu bài bằng PostgreSQL, hoạt động qua nhiều serverless instances.
- Các thao tác ghi kiểm tra Origin, giới hạn kích thước body và validate bằng Zod; SQL truyền tham số. Cookie có `Secure` trong production.
- API trả `Cache-Control: no-store`. Công thức dùng KaTeX ở chế độ `trust: false`; văn bản học sinh không được đưa vào HTML thô.
- Câu hỏi cần hiển thị vẫn được gửi cho phiên học sinh đã bắt đầu bài. Đáp án và cách chấm không được gửi xuống. Không có cơ chế web nào ngăn tuyệt đối chụp màn hình/sao chép câu hỏi đang hiển thị.

## Kiểm tra chất lượng

```powershell
pnpm lint
pnpm architecture:check
pnpm typecheck
pnpm test
pnpm build
pnpm exec playwright install chromium
pnpm test:e2e
pnpm format:check
# Hoặc chạy toàn bộ các bước trên sau khi đã cài Chromium:
pnpm verify
```

Unit tests kiểm tra quy tắc điểm, số thập phân, câu bỏ trống, DTO không chứa đáp án và công thức hợp lệ. Nếu có `private/exams.json`, hai đề đã nhập cũng được kiểm tra; trên CI dùng bộ đề giả lập.

E2E tự khởi động server tại `http://127.0.0.1:3100`, tạo schema tạm trong cùng `DATABASE_URL`, migrate và nhập fixture giả lập vào schema đó. Mọi truy vấn test đặt phạm vi schema trong transaction riêng, không dùng các bảng chính. Kết thúc test, kể cả test lỗi, toàn bộ schema được xóa. E2E luôn chạy trong `pnpm verify`; không cần bật cờ, tạo database khác hoặc cấu hình tài khoản test. Xem [ma trận test và cách chạy](docs/testing.md).
