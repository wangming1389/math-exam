# CI và deploy

Vercel cần ba biến môi trường: `DATABASE_URL`, `ADMIN_USERNAME`, `ADMIN_PASSWORD`. Ứng dụng tự tạo hash mật khẩu phía server.

## Chạy kiểm tra

```powershell
pnpm verify
```

Lệnh này kiểm tra định dạng, lint, kiến trúc, TypeScript, unit test, build và E2E. E2E luôn chạy, tự tạo schema tạm trong database đã cấu hình và xóa sạch sau khi xong. Không cần tạo database khác, bật cờ hoặc dùng GitHub Actions để chạy test. Xem [testing.md](testing.md) về cách ly và cleanup.

## CI khi dùng GitHub

`.github/workflows/ci.yml` tự chạy `pnpm verify:code` khi push hoặc mở PR. Job dùng Node.js 22, pnpm theo `packageManager`, cài dependency bằng frozen lockfile và cache pnpm. CI này không cần secret database hoặc tài khoản admin. Các action được ghim theo commit; Dependabot kiểm tra cập nhật hằng tuần.

## Deploy Vercel

1. Import repository, chọn Next.js và Node.js 22.x.
2. Thêm `DATABASE_URL`, `ADMIN_USERNAME`, `ADMIN_PASSWORD`.
3. Giữ build command `pnpm build` và installer mặc định để đọc `pnpm-lock.yaml`.
4. Với database mới, chạy `pnpm db:migrate` trước khi dùng; database hiện tại đã có bảng và hai đề.
5. Deploy, mở `/admin` và đăng nhập bằng tài khoản đã cấu hình.

Hướng dẫn cài đặt và dữ liệu nằm trong [README](../README.md). GitHub CI và Vercel Git Integration hoạt động độc lập; cấu hình kiểm thử không phải điều kiện để ứng dụng chạy trên Vercel.
