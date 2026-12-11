# Học Toán

Nền tảng luyện đề Toán 9 dành cho học sinh và giáo viên, xây dựng bằng **Next.js, TypeScript và PostgreSQL (Neon)** theo kiến trúc modular monolith.

## Tính năng

- Làm bài theo thời gian, tự lưu đáp án và tự nộp khi hết giờ.
- Chấm tự động phần khách quan; quản trị viên chấm tự luận và xem kết quả từng câu.
- Import đề từ DOCX/JSON, cấu hình thời lượng và xáo trộn câu hỏi, đáp án.
- Giao diện responsive, hỗ trợ chế độ sáng và tối.

## Chạy tại máy

Yêu cầu **Node.js 22+**, **pnpm 10** và kết nối Neon.

```sh
pnpm install --frozen-lockfile
cp .env.example .env.local
```

Điền ba biến trong `.env.local`:

| Biến             | Mô tả                                  |
| ---------------- | -------------------------------------- |
| `DATABASE_URL`   | Chuỗi kết nối PostgreSQL của Neon      |
| `ADMIN_USERNAME` | Tên đăng nhập quản trị                 |
| `ADMIN_PASSWORD` | Mật khẩu quản trị, được server tự hash |

```sh
pnpm db:migrate
pnpm dev
```

Mở [trang học sinh](http://localhost:3000) hoặc [trang quản trị](http://localhost:3000/admin). Import đề mới từ trang quản trị.

## Kiểm thử

```sh
pnpm exec playwright install chromium
pnpm verify
```

`pnpm verify` kiểm tra định dạng, lint, kiến trúc, TypeScript, unit test, build và E2E. E2E dùng schema tạm trong cùng database và tự dọn sau khi chạy.

## Triển khai Vercel

Import repository, chọn **Next.js**, **Node.js 22.x** và build command **`pnpm build`**. Cấu hình ba biến môi trường ở trên và chạy migration cho database đích trước lần sử dụng đầu tiên.

## Tài liệu

Xem [tài liệu phát triển](docs/README.md) về kiến trúc, quy tắc code, kiểm thử và deploy; [quản lý đề](docs/exams.md) về import, xáo trộn và chấm điểm.
