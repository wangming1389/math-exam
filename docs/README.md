# Học Toán — Tài liệu phát triển

Đọc theo thay đổi đang thực hiện; không cần nạp toàn bộ tài liệu cho một sửa đổi nhỏ.

| Tài liệu                                              | Dùng khi                                                        |
| ----------------------------------------------------- | --------------------------------------------------------------- |
| [Kiến trúc](architecture.md)                          | Thêm nghiệp vụ, module, dữ liệu hoặc thay đổi luồng làm bài     |
| [Quy tắc code](coding-standards.md)                   | Viết feature, refactor, review code, chọn design pattern        |
| [Giao diện](ui-guidelines.md)                         | Sửa component, nội dung hiển thị, màu, responsive hoặc branding |
| [Kiểm thử](testing.md)                                | Viết/chạy test, chuẩn bị dữ liệu, xử lý regression              |
| [Quản lý đề](exams.md)                                | Import DOCX/JSON, seed dữ liệu, xáo trộn và chấm điểm           |
| [CI và deploy](ci.md)                                 | Chạy kiểm tra và deploy Vercel với ba biến môi trường           |
| [Workflow bảo trì](skills/maintain-hoc-toan/SKILL.md) | Hướng dẫn ngắn cho agent thực hiện thay đổi trong repository    |

Hướng dẫn cài đặt và deploy nằm tại [README gốc](../README.md). `AGENTS.md` dẫn tới các quy tắc này; ESLint và `pnpm architecture:check` thực thi ranh giới có thể kiểm tra tự động.

[Bản rà soát code ngày 11/12/2026](code-review.md) ghi các vấn đề đã sửa, bằng chứng và giới hạn còn lại.

Khi phát triển, dùng MCP phù hợp đã kết nối để truy xuất ngữ cảnh và nguồn tham chiếu theo [quy tắc truy xuất MCP](coding-standards.md#truy-xuất-ngữ-cảnh-bằng-mcp).

Không lưu tài khoản/mật khẩu hoặc chuỗi kết nối tại đây. Tài khoản máy hiện tại ở `local-admin.txt` đã được loại khỏi Git. Tài liệu giải thích hành vi và quyết định; test và lệnh kiểm tra mới là bằng chứng thực thi.
