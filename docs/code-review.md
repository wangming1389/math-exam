# Rà soát chất lượng code ngày 11/12/2026

## Phạm vi và kết luận

Rà lại code trong `src`, contract API, dependency graph, component dùng chung, cấu hình TypeScript và các test bảo vệ nghiệp vụ. Những chỗ chưa phù hợp đã được refactor; kiến trúc hiện dùng application factory và contract cụ thể, được ghép với adapter tại `server.ts` của từng module.

Kết luận này dựa trên code và các kiểm tra được ghi bên dưới. Tên thư mục, số pattern hoặc việc lint chạy qua không tự chứng minh clean architecture/readability.

## Những điểm đã sửa

| Phát hiện                                                                                                 | Thay đổi                                                                                                                                      | Bằng chứng trong code                                                                                                               |
| --------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Application import repository cụ thể; auth trực tiếp đọc cookie Next.js; lỗi nghiệp vụ lấy từ HTTP helper | Tách contract repository/token/crypto/parser, truyền vào factory; `server.ts` ghép adapter; HTTP adapter đổi mã lỗi nghiệp vụ thành status    | `src/modules/*/application/ports.ts`, `src/modules/*/server.ts`, `src/shared/lib/application-error.ts`, `src/shared/server/http.ts` |
| Kiểm tra và cập nhật điểm tự luận nằm trong orchestrator                                                  | Đưa policy vào domain, kiểm tra câu hợp lệ, ID trùng, điểm âm/quá trần/không hữu hạn/quá hai số lẻ; giữ nguyên điểm khách quan và ý chưa chấm | `src/modules/attempts/domain/essay-review.ts`                                                                                       |
| DTO danh sách/thống kê bị khai báo lặp tại repository và dashboard                                        | Dùng `AttemptList`, `AttemptStatistics`, `AdminAttempt` từ domain cho cả hai phía; DTO học sinh tách thành phép chiếu thuần                   | `src/modules/attempts/domain/attempt.ts`, `student-view.ts`                                                                         |
| Lặp markup switch, select và quy tắc cấu hình xáo trộn                                                    | Dùng `SwitchField`, `SelectField`, `ShuffleSettings` tại màn import và cấu hình; giữ native input, label và theme token                       | `src/shared/components/form-controls.tsx`, `src/modules/exams/presentation/shuffle-settings.tsx`                                    |
| Màn chấm bài trộn điều phối request với một khối JSX dài cho mỗi câu                                      | Tách `ReviewQuestion`; thống nhất cách lọc điểm khách quan, bỏ non-null assertion khi submit chưa có dữ liệu                                  | `src/modules/admin/presentation/attempt-review.tsx`, `review-question.tsx`                                                          |
| TypeScript quét cả bản sao source trong thư mục artifact kiểm thử                                         | Loại `artifacts`, `test-results`, `playwright-report` khỏi phạm vi compile                                                                    | `tsconfig.json`                                                                                                                     |

## Những điểm đã có và được giữ

- Domain/application độc lập với framework và concrete adapter; các contract là hàm/interface có type, không có DI container hoặc generic repository.
- SQL truyền tham số, có revision và deadline trong điều kiện UPDATE. Thay adapter không thay policy chấm điểm, snapshot hay cách xử lý xung đột.
- Hook `useExamSession` quản lý lưu tuần tự, nháp và thời gian; renderer câu hỏi không tự gọi API theo từng radio/ô nhập.
- Component dùng chung gồm `Button`, `Badge`, `Notice`, `Dialog`, `MathText`, `Logo`, `ThemeToggle`, các form control và renderer câu hỏi. Màu/theme/branding có nguồn khai báo dùng chung.
- Request được validate; API học sinh có whitelist trường và chỉ công bố tổng điểm sau khi chấm đủ. Component không chứa credential, SQL hoặc đáp án đề riêng.

## Kiểm tra bảo vệ

- `pnpm architecture:check` phân tích graph source thật, chặn application import concrete infrastructure/Next/HTTP/server entry, chặn presentation import server code, bảo vệ API module và kiểm tra vòng lặp runtime.
- Unit test factory chạy mà không cần Next.js/database: snapshot, quyền sở hữu, CAS conflict, retry hết hạn khi một lần lưu khác thắng, nộp lặp, session/token và đề chưa mở.
- Test policy kiểm tra chấm tự luận không sửa điểm khách quan; DTO chỉ tính điểm của câu khách quan thực sự có trong snapshot.
- Test HTTP kiểm tra ánh xạ mã lỗi, `no-store` và không lộ lỗi nội bộ.
- Playwright kiểm tra lại luồng giao diện, import, xáo trộn, chấm bài, theme và responsive sau refactor. Kết quả cuối cùng cần lấy từ lần chạy `pnpm verify`, không suy ra từ tài liệu này.

Lần chạy xác minh sau refactor ngày 11/12/2026: **`pnpm verify` thành công**, gồm Prettier, ESLint, TypeScript, graph kiến trúc của **80 file nguồn**, **100 unit test**, production build và **19 test Chromium**. Skill bảo trì đã qua validator và các liên kết tài liệu nội bộ hợp lệ. Kết quả E2E là chạy tại máy, không phải một lượt GitHub Actions.

## Giới hạn và hướng phát triển

Cấu hình hiện tại đã được rút còn `DATABASE_URL`, `ADMIN_USERNAME`, `ADMIN_PASSWORD`; hash mật khẩu do server sinh nội bộ. E2E dùng schema tạm trong cùng database và dọn schema sau khi chạy. Kết quả mới nhất và việc đối chiếu dữ liệu chính được ghi trong [testing.md](testing.md#kết-quả-xác-minh-ngày-11122026).

Lần rà soát trước commit/push đã kiểm tra lại application/domain, adapter SQL/cookie, component dùng chung và nội dung Git. `pnpm verify` đạt **117 unit test và 21 E2E**, cùng lint, TypeScript, graph kiến trúc 83 file nguồn và production build. Các file môi trường, credential, đề riêng, trace và artifact được loại khỏi Git; kiểm tra nội dung stage không phát hiện credential đã cấu hình. Thêm `.gitattributes` để giữ line ending LF nhất quán giữa Windows và CI.

Parser DOCX/OMML và hook autosave vẫn có nhiều nhánh vì xử lý cấu trúc Word, thời gian và trạng thái đồng thời. Chỉ tách tiếp khi xuất hiện trách nhiệm mới có thể đặt tên rõ ràng, tránh chia nhỏ theo số dòng.

Repository vẫn dùng type assertion tại ranh giới kết quả SQL. Các luồng ghi hiện tại có schema và migration kiểm soát; nếu bổ sung nguồn ghi bên ngoài hoặc nâng cấp định dạng JSONB, cần thêm validation/mapper cho dữ liệu đọc và test tương ứng.

Test tự động bảo vệ các trường hợp đã định nghĩa; readability và độ dễ phát triển cần tiếp tục được review khi bổ sung nghiệp vụ. Các quy tắc duy trì nằm trong [coding-standards.md](coding-standards.md) và workflow kiểm tra tại [testing.md](testing.md).
