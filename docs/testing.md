# Kiểm thử Học Toán

## Chạy kiểm tra

Yêu cầu Node.js 22+, pnpm theo `packageManager`, `DATABASE_URL` trong `.env.local` với quyền tạo schema và Chromium cho Playwright. Migration của schema test được chạy tự động.

```powershell
pnpm install --frozen-lockfile
pnpm exec playwright install chromium
pnpm verify
```

`pnpm verify` gọi `pnpm verify:code` (Prettier, ESLint, kiểm tra kiến trúc, TypeScript, Vitest, production build), sau đó luôn chạy Playwright. Dùng `pnpm verify:code` khi chỉ kiểm tra code/build. Muốn chạy riêng: `pnpm test`, `pnpm test:e2e`, `pnpm architecture:check`. Khi sửa hành vi, thêm test hồi quy tương ứng; không thêm test chỉ sao chép chi tiết triển khai hoặc snapshot CSS dài.

Chạy E2E tại máy không phụ thuộc GitHub Actions. CI chỉ tự kiểm tra code/build khi push hoặc mở PR; xem [CI và deploy](ci.md).

## Môi trường và dữ liệu

- Unit test dùng fixture giả lập trong `tests/fixtures`. Các test đọc hai file DOCX gốc hoặc bộ đề riêng chỉ chạy khi file tồn tại; không đưa nội dung thật vào repository.
- Playwright tự chạy Next.js tại `http://127.0.0.1:3100`, thư mục build `.next-e2e`, tách với ứng dụng đang mở trên cổng 3000. Có thể đổi cổng qua `E2E_PORT`.
- Next dùng `tsconfig.e2e.json` kế thừa strict config chính khi chạy E2E. Typegen của server test không thêm `.next-e2e` vào `tsconfig.json`; typecheck chính không đọc validator cũ của server test sau khi đổi route. Việc chọn config là nội bộ, không cần thêm bước cài đặt hay biến deploy.
- Dùng chính `DATABASE_URL` hiện có. Global setup tạo một schema `math_e2e_<UUID>`, tự chạy migration và seed dữ liệu giả lập. Driver đặt `search_path` chỉ gồm schema này bằng `set_config(..., true)` trong cùng transaction với từng truy vấn. Không có fallback sang `public` khi thiếu bảng test; HTTP driver không dựa vào tùy chọn schema trong URL.
- Tài khoản admin test được sinh tự động và chỉ dùng với server/schema test. Không cần cấu hình thêm biến môi trường để bật E2E. Không in mật khẩu, cookie hoặc chuỗi kết nối trong log, assertion hoặc tài liệu.
- Cleanup xóa toàn bộ schema tạm, gồm đề, bài làm, phiên, rate limit và bảng migration, sau đó kiểm tra schema đã biến mất. Global setup cũng cleanup khi migrate/seed thất bại; Playwright chạy cleanup khi test thất bại. Schema chỉ được xóa nếu đúng mẫu tên và do chính lượt chạy này tạo thành công.
- Server test dùng chế độ header proxy của Vercel với IP giả lập riêng mỗi lượt để kiểm thử rate limit thực tế, không thêm đường tắt xác thực vào ứng dụng. Rate limit và phiên test đều ở schema tạm và được dọn cùng schema.
- Ảnh, trace và báo cáo nằm trong `artifacts/`, `test-results/`, `playwright-report/`, đã được loại khỏi Git. Trace có thể chứa dữ liệu phiên: chỉ chia sẻ sau khi kiểm tra nội dung.

## Ma trận test

Soạn thảo toán có unit test trong `tests/unit/math-input.test.ts` và E2E trong `tests/e2e/answer-input.spec.ts`, `tests/e2e/import.spec.ts`: roundtrip định dạng lưu cũ, không diễn giải HTML, công thức nhiều dòng, chèn/sửa công thức tại vùng chọn, phím tắt/IME, giới hạn ký tự, tự lưu/tải lại, hiển thị khi quản trị viên chấm bài, xóa đúng câu trả lời và responsive/accessibility ở hai theme. Import còn kiểm tra bỏ file, chọn lại cùng file, xóa bản xem trước, chiều cao/vị trí nút và giữ nội dung khi đóng/mở câu hỏi.

Ranh giới bổ sung được kiểm tra ở `architecture.test.ts`: không đi qua shared helper để gọi adapter, không import application của module khác, không dùng global IO trong lớp thuần và không khai báo validation trong route. `application-services.test.ts` gọi trực tiếp use case với input sai để bảo vệ luật ngoài HTTP. `attempt-draft.test.ts` và E2E kiểm tra nháp hỏng không thay đáp án máy chủ hoặc làm lỗi UI; `exam-draft.test.ts` bảo vệ giả thiết chung và tính bất biến khi sửa một nhóm câu.

| Nhóm                   | Hành vi cần bảo vệ                                                                                          | Nơi kiểm tra                                                 |
| ---------------------- | ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| Chấm tự động           | Đúng/sai, bỏ trống, điểm từng ý, tổng điểm, dấu phẩy/chấm thập phân                                         | `tests/unit/grading.test.ts`                                 |
| Đề và import           | Schema, công thức KaTeX, thiếu đáp án, nhóm đúng/sai, tổng điểm, DOCX/OMML và placeholder cần sửa           | `tests/unit`, `tests/e2e/import.spec.ts`                     |
| Xáo trộn               | Đảo trong phần, giữ nhóm, remap đáp án đúng, snapshot không đổi khi tải lại                                 | `tests/unit`, `tests/e2e/import.spec.ts`                     |
| Bài làm                | Chọn đề rồi nhập danh tính, tự lưu, tải lại, phục hồi đáp án, nộp và cập nhật điểm                          | `tests/e2e/exam.spec.ts`                                     |
| Thời gian và đồng thời | Hết giờ tự nộp, không nhận sửa muộn, revision cũ bị từ chối, nộp lặp không đổi kết quả                      | `tests/e2e/exam.spec.ts`                                     |
| Phân quyền             | Không đọc bài người khác, chặn Origin lạ, không gửi đáp án/hướng dẫn chấm cho học sinh                      | `tests/e2e/exam.spec.ts`, `tests/e2e/quality.spec.ts`        |
| Phiên admin            | Sai/thiếu thông tin, cookie giả, HttpOnly/SameSite, thu hồi phiên khi logout, giới hạn 10 lần/15 phút       | `tests/e2e/quality.spec.ts`                                  |
| Chấm tự luận           | Chặn sửa điểm khách quan, điểm âm/quá trần/quá hai số lẻ, ID trùng, review cũ; chỉ công bố tổng khi chấm đủ | `tests/e2e/quality.spec.ts`                                  |
| UI và thương hiệu      | Học Toán, header dùng chính favicon, bỏ ký tự nối và sọc trên card, focus chỉ đổi border                    | `tests/e2e/quality.spec.ts`                                  |
| Responsive và theme    | Mobile/tablet/desktop, hai theme, đồng bộ tab, storage bị chặn, giữ đáp án và deadline                      | `tests/e2e/exam.spec.ts`, `tests/e2e/theme.spec.ts`          |
| Accessibility          | axe WCAG A/AA trên trang công khai, cả sáng và tối; thao tác theme bằng bàn phím                            | `tests/e2e/exam.spec.ts`, `tests/e2e/theme.spec.ts`          |
| Kiến trúc              | Dependency thật và mẫu vi phạm domain/presentation/module/server-only, vòng lặp runtime                     | `tests/unit/architecture.test.ts`, `pnpm architecture:check` |

Use case được kiểm tra độc lập bằng contract trong `tests/unit/application-services.test.ts`: quyền sở hữu, snapshot, CAS conflict, retry hết hạn khi có lưu đồng thời, idempotency, login/session/token và đề chưa mở. `tests/unit/essay-review.test.ts` kiểm tra policy chấm tự luận và DTO học sinh; `tests/unit/http-errors.test.ts` kiểm tra việc chuyển mã lỗi nghiệp vụ sang HTTP, gồm che lỗi nội bộ.

Kiểm tra tự động không chứng minh mọi tình huống đều đúng. Khi sửa giao diện, xem ảnh cả sáng/tối ở 360 px và desktop; khi thay đổi chấm điểm, đối chiếu đáp án và thang điểm với nguồn đề. Tự luận dạng lời giải vẫn cần quản trị viên chấm, hệ thống tự cộng tổng sau khi chấm đủ.

## Kết quả xác minh ngày 11/12/2026

Đợt rà toàn bộ source và siết ranh giới kiến trúc: **`pnpm verify` đạt 169 unit test và 27 test Chromium**, cùng format, lint, TypeScript, kiểm tra kiến trúc 101 file TypeScript/TSX và production build. Các ca mới bảo vệ validation khi gọi trực tiếp use case, import gián tiếp vào client, nháp trình duyệt hỏng, sửa giả thiết chung và hủy xác nhận duyệt khi đổi metadata. Schema E2E được xóa; cấu hình TypeScript chính không nhận include `.next-e2e` sau lượt chạy. Chi tiết ở [bản rà soát source](code-review.md).

Đợt chuyển sang soạn thảo toán trực quan bằng Tiptap/MathLive: **`pnpm verify` đạt 136 unit test và 26 test Chromium**, gồm công thức lồng nhau, dán bằng clipboard thật, undo/redo, chỉnh công thức có sẵn trong import, bỏ/chọn lại file, nút import đồng đều, tự lưu/tải lại và hiển thị bài giải khi chấm. Production build, định dạng, lint, TypeScript và kiểm tra kiến trúc 89 file nguồn đều đạt. Schema tạm được xóa sau khi chạy.

Đợt bổ sung nhập công thức tự luận: **`pnpm verify` đạt 129 unit test và 24 test Chromium**, gồm phím tắt, vùng chọn/con trỏ, tự lưu/tải lại, công thức trên trang chấm bài, nhãn xóa thống nhất, giới hạn ký tự, IME và accessibility/mobile ở cả sáng và tối. Schema E2E được xóa sau khi chạy.

Sau khi đơn giản hóa cấu hình và cách ly E2E bằng schema: **`pnpm verify` đạt 117 unit test và 21 test Chromium**, cùng định dạng, lint, kiến trúc, TypeScript và production build. Đối chiếu số dòng và fingerprint nội dung của năm bảng ứng dụng chính trước/sau cho kết quả không thay đổi; không còn schema `math_e2e_*` sau cleanup. Các ca kiểm tra còn xác nhận bảng test bị thiếu không fallback sang `public` và setup lỗi vẫn xóa schema đã tạo.

`pnpm verify` hoàn tất thành công trên máy phát triển: ESLint, kiểm tra kiến trúc của 65 file nguồn, TypeScript, **60 unit test**, production build, **18 E2E test trên Chromium** và Prettier. Số unit test này gồm các test bổ sung khi hai đề riêng tồn tại trên máy; CI không có dữ liệu riêng sẽ chạy tập fixture công khai.

Skill bảo trì đã qua `quick_validate.py`; các liên kết tài liệu nội bộ đã được kiểm tra. Đây là kết quả của phiên bản tại thời điểm chạy, không thay cho việc chạy lại khi thay đổi code hoặc dữ liệu đề.
