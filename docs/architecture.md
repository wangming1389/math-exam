# Kiến trúc

## Modular monolith trên Next.js

Một tiến trình Next.js chứa các module nghiệp vụ. Next route handlers và pages là điểm lắp ghép, không chứa SQL hoặc logic chấm điểm. Chưa có nhu cầu tách microservice, message broker hoặc generic repository.

```text
src/
  app/                          Next pages, layouts, API adapters
    (student)/                  Trang danh sách và phòng làm bài; không đổi URL
    admin/                      Đăng nhập và nhóm (protected)
    api/                        HTTP adapters, xác thực và đọc body
    layout/error/loading/...    File đặc biệt do Next.js nhận diện
  modules/
    exams/
      domain/                   Đề, câu hỏi, DTO công khai
      application/              Use case và contract repository/parser
      infrastructure/           PostgreSQL repository
      presentation/             Danh mục, metadata, cấu hình xáo trộn, hộp thoại bắt đầu
      server.ts                 Ghép adapter, API server công khai
    attempts/
      domain/                   Bài làm, chuẩn hóa đáp án, chấm khách quan
      application/              Bắt đầu, lưu, nộp, hết hạn, review; contract persistence
      infrastructure/           Persistence, CAS revision, pagination
      presentation/             Form câu hỏi, phòng làm bài, hook lưu bài
      server.ts                 Ghép repository, nguồn đề và random
    auth/
      application/              Đăng nhập, kiểm quyền, rate limits qua contract
      infrastructure/           Cookie Next.js, crypto, phiên và rate limits PostgreSQL
      presentation/             Đăng nhập
      server.ts                 Ghép adapter, cấu hình và HTTP client identity
    admin/presentation/         Dashboard, cài đặt đề, chấm bài
  shared/
    domain/                     Lỗi và policy thuần dùng chung
    components/                 UI primitives, Logo/SiteHeader, Dialog, MathText/MathInput
    server/                     Neon adapter, validation/error HTTP
    infrastructure/             Neon HTTP client dùng chung với tooling; cách ly schema E2E theo transaction
    lib/                        API client, định dạng
  styles/                       Base, học sinh, quản trị, breakpoint
scripts/migrations/             SQL migrations có version
private/                        Bộ đề nhập riêng, không version control
tests/                          Unit, browser E2E, synthetic fixtures
```

Domain và application không import Next.js, Neon, React hoặc concrete adapter. Application điều phối nghiệp vụ qua contract trong `application/ports.ts`; infrastructure chứa SQL, cookie, crypto hoặc parser. Các dependency được truyền vào factory tại `server.ts` của module. Module khác truy cập `exams` qua API `exams/server.ts` ở composition root; use case chỉ nhận hàm cấp đề qua contract.

`shared/domain` là phần thuần được domain/application dùng chung. Không cho hai lớp này đi qua `shared/lib`, UI, global `fetch`, biến môi trường hoặc browser storage để truy cập adapter. Các package thuần được phép hiện là Zod và KaTeX; AST checker kiểm tra cả helper trong `shared/domain`, không chỉ import ở module.

`app` là lớp framework adapter: khai báo route, metadata, layout, kiểm quyền và chuyển request tới API server của module. Validation command thuộc application; quy tắc thời lượng, đáp án và nhóm câu thuộc domain. Vì vậy gọi use case trực tiếp trong unit test cũng phải bị từ chối nếu dữ liệu không hợp lệ. Domain/runtime data không được import thẳng vào route; ví dụ JSON mẫu được module `exams/server.ts` công bố từ application.

Các file `layout.tsx`, `error.tsx`, `loading.tsx`, `not-found.tsx`, `robots.ts`, `icon.svg` ở gốc `app` có ý nghĩa riêng với Next.js. Nhóm `(student)` chỉ tổ chức route, không thêm đoạn vào URL và không tạo root layout thứ hai. Trang lấy dữ liệu quản trị kiểm tra quyền trước khi đọc, ngoài kiểm tra của layout/API. Nguồn đối chiếu qua MCP: [Next.js project structure](https://github.com/vercel/next.js/blob/canary/docs/01-app/01-getting-started/02-project-structure.mdx), đồng thời đọc `node_modules/next/dist/docs/app/getting-started/project-structure.md` theo phiên bản trong lockfile.

`server-only` tại composition root, repository và adapter server ngăn server code đi vào client graph. Route/page gọi API đã ghép; presentation chỉ dùng DTO/domain, component và API HTTP. Mã lỗi nghiệp vụ được chuyển thành HTTP status trong HTTP adapter, không mang `NextResponse` hoặc cookie vào application.

Repository là những hàm truy vấn có tên theo nghiệp vụ, thực hiện contract của module. Factory và contract cho phép unit test use case với dependency giả lập, không cần DI container. Chấm khách quan, kiểm tra đáp án, cập nhật điểm tự luận và DTO học sinh là hàm thuần trong domain. Mỗi thay đổi bài làm đều có compare-and-swap bằng `revision` ở chính câu UPDATE.

## Luồng bài làm

```mermaid
sequenceDiagram
    participant S as Trình duyệt học sinh
    participant A as Next API / application
    participant DB as PostgreSQL
    S->>A: Chọn đề + tên + lớp
    A->>DB: Lưu owner hash, snapshot đề, deadline
    A-->>S: Câu hỏi công khai, deadline, revision
    loop Khi có thay đổi
        S->>A: Đáp án + revision
        A->>DB: UPDATE khi revision khớp và chưa hết giờ
        A-->>S: Revision mới hoặc lỗi xung đột
    end
    S->>A: Nộp bài
    A->>A: Chấm khách quan từ snapshot phía server
    A->>DB: Ghi một lần khi chưa nộp và còn giờ
    A-->>S: Điểm khách quan /7, chờ tự luận
    Note over A,DB: Nếu hết giờ, chỉ chấm đáp án đã lưu trước hạn
```

Không tin thời gian hay điểm từ trình duyệt. Các câu UPDATE kiểm tra deadline trực tiếp bằng PostgreSQL, tránh cuộc đua giữa lúc application kiểm tra và lúc ghi. Mỗi lượt giữ snapshot đáp án gốc; thay đổi dữ liệu đề sau này không sửa lịch sử.

Frontend tách `useExamSession` quản lý giao tiếp và persistence khỏi hiển thị. Các autosave được tuần tự hóa; submit chờ request đang lưu kết thúc rồi dùng revision mới. Khi mạng lỗi, state vẫn giữ câu trả lời và bản nháp của cùng tab; khi hết giờ chỉ những câu đã đến máy chủ mới được tính.

Bản nháp trình duyệt được kiểm tra bằng cùng schema snapshot đáp án và policy câu hỏi; chỉ phục hồi khi revision khớp. Dữ liệu nháp hỏng, sai kiểu hoặc thuộc câu khác bị bỏ qua, dùng đáp án máy chủ. `AttemptResult` tách màn kết quả khỏi phòng làm bài. Màn import dùng `useExamImport` để điều phối state/request, `ExamFileUpload` cho file và `ExamDraftEditor` cho bản nháp; `updateDraftQuestion` là policy thuần giữ giả thiết chung của nhóm. Mọi chỉnh sửa bản nháp đều hủy xác nhận duyệt cũ.

## Trạng thái và điểm

- Đang làm: `submitted_at IS NULL`, `grades IS NULL`.
- Đã nộp, chờ chấm: có timestamp và điểm khách quan; grade các ý tự luận còn `null`.
- Chấm dở: điểm tạm tính gồm khách quan và tự luận đã chấm; `reviewed = false`.
- Chấm xong: toàn bộ grade có điểm, `reviewed = true`; điểm cuối cùng trên thang 10.

API học sinh không trả grade từng câu hoặc đáp án gốc. Khi chưa chấm đủ tự luận, DTO tính riêng điểm khách quan để không hiển thị điểm tạm tính trên mẫu số 7. Quản trị viên xem đủ câu sai, đáp án và điểm từng ý.

## Vercel và lưu trữ

Quy trình import đi qua API quản trị riêng, gồm preview và commit. Adapter DOCX giới hạn kích thước ZIP/XML, chỉ đọc `word/document.xml`, từ chối khai báo DTD/entity và chuyển Office Math thành LaTeX. Parser cấu trúc nhận bốn phần và bảng đáp án; Zod kiểm tra lại toàn bộ dữ liệu ngay trước khi ghi. Phần không đọc được trở thành marker bắt buộc sửa, không bị bỏ qua. Không lưu file gốc vào public hoặc database; chỉ lưu nội dung đã kiểm tra, tên nguồn và đáp án.

`questionGroups` là quy tắc dùng chung cho đếm câu, xáo trộn và hiển thị đúng/sai. `prepareQuestions` là hàm thuần với nguồn số ngẫu nhiên truyền vào; application dùng `crypto.randomInt`. Fisher–Yates đảo các nhóm trong từng phần và cập nhật đúng letter key khi đảo A/B/C/D. ID câu và số câu gốc được giữ lại. Chỉ snapshot một lần lúc bắt đầu nên tải lại hoặc đổi cấu hình không gây xáo trộn lại.

Dự án dùng pnpm, có `pnpm-lock.yaml`, trường `packageManager` ghim phiên bản và danh sách dependency được chạy build script trong `pnpm-workspace.yaml`. Vercel tự nhận package manager qua lockfile; `vercel.json` chỉ xác định lệnh build, không ghi đè cơ chế chọn installer.

Neon HTTP driver phù hợp với request ngắn trên serverless, không giữ pool TCP trong tiến trình. Mọi state nghiệp vụ, rate limit và phiên quản trị đều nằm trong PostgreSQL; không dùng biến RAM để làm nguồn dữ liệu chính. Migration chạy có chủ đích, tách khỏi request và build. Seed có tính lặp an toàn và không ghi đè cấu hình.

Ứng dụng không cần scheduler để bảo đảm deadline. Bài quá hạn được chốt khi đọc hoặc ghi tiếp; dashboard chốt tối đa 100 bài quá hạn trong một lần tải để giữ request có giới hạn. Nếu quy mô tăng nhiều, có thể bổ sung job theo lô mà không đổi domain chấm điểm. Tự nộp trên client chỉ là phần UX; điều kiện thời gian vẫn do database thực thi.

## Giới hạn có chủ đích

Cấu hình deploy gồm `DATABASE_URL`, `ADMIN_USERNAME`, `ADMIN_PASSWORD`. Adapter server tự tạo salt/hash scrypt và cache giá trị dẫn xuất; application chỉ nhận hash qua credential contract. HTTP adapter xác định origin từ host của request và protocol được Vercel chuyển tiếp, theo [request headers của Vercel](https://vercel.com/docs/headers/request-headers); không cần nhập domain vào biến môi trường.

E2E dùng schema tạm trong cùng database. Mỗi query E2E đặt `search_path` trong cùng transaction, không fallback sang `public`; cleanup xóa schema sau cả thành công và lỗi. Production vẫn dùng truy vấn HTTP thông thường, không cần schema test hoặc database thứ hai.

- Một tài khoản quản trị cấu hình qua environment; chưa có phân quyền nhiều giáo viên.
- Học sinh định danh bằng tên/lớp và cookie cùng trình duyệt, phù hợp luyện đề. Không xác minh danh tính hoặc chống thi hộ.
- Bài tự luận hỗ trợ văn bản và công thức trực quan qua `MathInput` dùng chung với màn chỉnh nội dung import; chưa có ảnh viết tay hoặc trình vẽ hình. Tiptap/MathLive chỉ thuộc presentation/shared, không đi vào application/domain; dữ liệu vẫn lưu theo định dạng chuỗi hiện có.
- Dữ liệu đề gốc là bản nhập riêng, không nằm trong source public. Đề và đáp án runtime chỉ đọc từ database.
- CSP giữ `unsafe-inline` cho các script/style của Next và KaTeX; chỉ development cho phép `unsafe-eval`. Chưa dùng nonce CSP động vì chưa có yêu cầu làm phát sinh độ phức tạp này.
