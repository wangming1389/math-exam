# Rà soát source và kiến trúc ngày 11/12/2026

## Phạm vi

Rà `src/app`, các module `exams`, `attempts`, `auth`, `admin`, shared code và dependency graph. Đối chiếu quy ước Next.js qua MCP GitHub và tài liệu của phiên bản cài trong repository. Áp dụng [skill bảo trì](skills/maintain-hoc-toan/SKILL.md).

Clean architecture được đánh giá bằng chiều phụ thuộc và trách nhiệm của code. Việc có các thư mục `domain`, `application`, `infrastructure` hoặc lint chạy qua chưa đủ để kết luận.

## Phát hiện và thay đổi

| Phát hiện                                                                                                   | Thay đổi                                                                                                                                                                        | Nguồn kiểm tra                                                                                                                              |
| ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Route có schema đăng nhập/cấu hình và chuẩn hóa filter; gọi use case ngoài HTTP có thể bỏ qua validation    | Input bên ngoài là `unknown`; use case validate, domain dùng chung quy tắc thời lượng/đáp án. Route chỉ đọc request, kiểm quyền/origin và gọi module API                        | `modules/*/application/*-input.ts`, `exams/domain/exam-configuration.ts`, `attempts/domain/answer-validation.ts`, test application services |
| Ranh giới cũ cho domain/application import toàn bộ `shared/lib`; helper có thể che adapter hoặc thư viện UI | Chuyển lỗi chung vào `shared/domain`; chỉ cho lớp thuần phụ thuộc domain, contract cùng module và package thuần được khai báo. Kiểm tra global IO và cả graph runtime từ client | `scripts/lib/architecture.ts`, `tests/unit/architecture.test.ts`                                                                            |
| File UI cơ bản chứa cả logo/header và phụ thuộc Next Image/Link/theme                                       | Tách `logo.tsx`, `site-header.tsx`; `ui.tsx` chỉ còn primitives nhỏ dùng lại                                                                                                    | `shared/components/`                                                                                                                        |
| Màn import gom chọn file, request, state và form đề; metadata đổi không hủy xác nhận duyệt                  | Tách `useExamImport`, `ExamFileUpload`, `ExamDraftEditor`; mọi edit hủy xác nhận. Policy sửa giả thiết chung là hàm thuần, không làm đổi nguồn                                  | `admin/presentation/`, `exams/domain/exam-draft.ts`, unit/E2E import                                                                        |
| Phòng làm bài chứa luôn màn kết quả; state dùng ref cần gắn với ID bài                                      | Tách `AttemptResult`; page gắn key theo ID cho phòng làm bài và review                                                                                                          | `attempts/presentation/`, các page động                                                                                                     |
| Nháp trình duyệt chỉ được kiểm tra là object; giá trị sai kiểu có thể gây lỗi `.trim()`                     | Phục hồi qua schema và policy của snapshot hiện tại; nháp sai kiểu, sai revision/câu hỏi được bỏ qua để dùng đáp án server                                                      | `attempt-draft.ts`, `attempt-draft.test.ts`, E2E answer input                                                                               |
| Typegen E2E thêm output vào tsconfig chính, validator cũ gây lỗi sau khi đổi route                          | Dùng `tsconfig.e2e.json` kế thừa strict config; Next chọn tự động trong server test                                                                                             | `next.config.ts`, `tsconfig*.json`                                                                                                          |

## Vì sao còn file ở gốc app

`layout`, `error`, `loading`, `not-found`, `robots`, `icon` là file có quy ước riêng của Next.js. Giữ chúng ở đúng cấp để framework nhận diện; đây là adapter, không phải nơi đặt nghiệp vụ. Route học sinh nằm trong `(student)` và giữ URL `/`, `/lam-bai/[id]`; quản trị vẫn có login và nhóm `(protected)`.

Trang quản lý đề kiểm tra quyền trước khi đọc dữ liệu, ngoài guard của layout. Các API quản trị tiếp tục kiểm quyền riêng. JSON mẫu là dữ liệu minh họa của application, được công bố qua `exams/server.ts`.

## Bằng chứng và giới hạn

Chạy `pnpm verify` để kiểm tra định dạng, lint, TypeScript, graph kiến trúc, unit test, build và Chromium E2E. Kết quả được ghi sau khi hoàn tất tại [testing.md](testing.md). E2E chỉ dùng schema tạm trong database hiện có và xóa schema sau khi chạy; không thay dữ liệu ứng dụng chính.

Lượt xác minh sau refactor đạt **169 unit test, 27 E2E, kiểm tra kiến trúc 101 file TypeScript/TSX và production build**, cùng Prettier, ESLint và TypeScript. Schema tạm được dọn; tsconfig chính không bị typegen E2E thêm include của `.next-e2e`.

Giữ application factory, repository contracts, module composition roots, DTO projection, snapshot và revision CAS. Không thêm DI container, generic repository, event bus hoặc các lớp chỉ bọc một lời gọi.

Repository vẫn có type assertion khi đọc SQL/JSONB; migration và validation luồng ghi hiện tại kiểm soát định dạng. Nếu thêm nguồn ghi ngoài hoặc thay định dạng lưu, cần thêm mapper/validation đọc tương ứng. AST/test bảo vệ các trường hợp đã định nghĩa, không chứng minh mọi code tương lai đều đúng; readability và dependency mới vẫn cần review.

Nguồn tham chiếu: [Next.js project structure qua MCP](https://github.com/vercel/next.js/blob/canary/docs/01-app/01-getting-started/02-project-structure.mdx), `node_modules/next/dist/docs/app/getting-started/project-structure.md`, `node_modules/next/dist/docs/app/api-reference/config/typescript.md` và [quy tắc code](coding-standards.md).
