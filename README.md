# Hệ thống Quản lý Thư viện trực tuyến

Đây là bài tập lớn môn **Kỹ thuật Lập trình Hướng đối tượng**. Ứng dụng giúp một thư viện nhỏ quản lý việc mượn – trả tài liệu:
độc giả tìm sách, gửi yêu cầu mượn trên web; thủ thư duyệt yêu cầu, ghi nhận trả và hệ thống tự tính tiền phạt nếu trả trễ.

Báo cáo kỹ thuật đầy đủ nằm ở [docs/BAO-CAO-KY-THUAT.docx](docs/BAO-CAO-KY-THUAT.docx).

## Ứng dụng làm được gì

**Độc giả**
- Đăng ký tài khoản, đăng nhập, sửa hồ sơ.
- Tìm tài liệu theo tên, tác giả hoặc thể loại.
- Gửi yêu cầu mượn và xem lại lịch sử mượn của mình (kèm tiền phạt nếu có).

**Thủ thư**
- Thêm, sửa, xóa Sách và Tạp chí.
- Duyệt hoặc từ chối yêu cầu mượn, ghi nhận khi độc giả trả.
- Xem danh sách phiếu quá hạn, khóa/mở khóa độc giả, xem thống kê.

Một vài quy định của thư viện:
- Sách được mượn 14 ngày, trễ mỗi ngày phạt 5.000 đ. Tạp chí được mượn 7 ngày, trễ mỗi ngày phạt 2.000 đ.
- Độc giả bị khóa thì không gửi yêu cầu mượn được.
- Tài liệu đang có người mượn (hoặc đang chờ duyệt) thì không cho người khác mượn và không xóa được.

## Công nghệ

- Next.js (App Router) + TypeScript + Tailwind CSS.
- PostgreSQL, truy cập bằng thư viện `pg` với SQL viết tay. Dự án **không dùng ORM**: các lớp Repository tự chuyển
  từng dòng dữ liệu thành đối tượng.
- `bcryptjs` để băm mật khẩu.
- Docker / Docker Compose để chạy nhanh trên máy bất kỳ.

## Chạy thử

Bạn chọn **một** trong ba cách dưới đây.

### Cách 1: Chạy tất cả bằng Docker

Máy chỉ cần có Docker. Ở thư mục dự án, chạy:

```bash
docker compose up -d --build
```

Lần đầu sẽ mất vài phút để build. Xong thì mở http://localhost:3000. PostgreSQL tự tạo bảng và nạp dữ liệu mẫu ngay lần chạy đầu tiên.

Vài lệnh hay dùng:

| Muốn làm gì | Lệnh |
| ----------- | ---- |
| Xem log của app | `docker compose logs -f app` |
| Tắt (vẫn giữ dữ liệu) | `docker compose down` |
| Tắt và xóa sạch dữ liệu, lần sau nạp lại dữ liệu mẫu | `docker compose down -v` |
| Sửa code xong, chạy bản mới | `docker compose up -d --build` |

### Cách 2: Chạy code trên máy, chỉ để CSDL trong Docker

Cách này tiện khi đang sửa code vì trang tự cập nhật. Cần Node.js 20 trở lên và Docker.

```bash
npm install
docker compose up -d db
npm run dev
```

Mở http://localhost:3000.

Lưu ý: cách 1 và cách 2 cùng dùng cổng 3000, nên đừng chạy `npm run dev` khi container `library-app` vẫn đang bật.

Một số lệnh khác:
- Xóa sạch và nạp lại dữ liệu mẫu: `npm run db:reset`
- Kiểm tra code: `npm run lint` và `npm run build`
- Nếu máy đã cài sẵn PostgreSQL (không dùng Docker): tạo file `.env` theo mẫu `.env.example`, rồi chạy
  `psql "$DATABASE_URL" -f db/schema.sql -f db/seed.sql` trước khi `npm run dev`.

### Cách 3: Dùng CSDL trên Supabase

Không cần Docker. Project Supabase `library-oop` đã có sẵn bảng và dữ liệu mẫu.

1. Vào Supabase, mở project `library-oop`, bấm **Connect** và chọn **Session pooler**, rồi sao chép chuỗi kết nối.
2. Tạo file `.env` ở thư mục gốc, thay `[YOUR-PASSWORD]` bằng mật khẩu database:
   ```
   DATABASE_URL=postgresql://postgres.xxxx:[YOUR-PASSWORD]@aws-...pooler.supabase.com:5432/postgres
   ```
3. Chạy `npm install` rồi `npm run dev`.

Muốn nạp lại dữ liệu mẫu thì mở **SQL Editor** trên Supabase, chạy lần lượt `db/schema.sql` và `db/seed.sql`.

Các bảng trên Supabase đã bật RLS để không ai đọc được dữ liệu qua API công khai. App kết nối bằng user `postgres` nên vẫn dùng bình thường.

### Tài khoản để đăng nhập thử

| Vai trò | Email | Mật khẩu |
| ------- | ----- | -------- |
| Thủ thư | `admin@library.local` | `admin123` |
| Độc giả | `an@library.local` | `reader123` |
| Độc giả | `binh@library.local` | `reader123` |

Dữ liệu mẫu có 6 sách, 4 tạp chí và 6 phiếu mượn ở đủ các trạng thái. Phiếu số 4 của Bình đang trễ hạn 6 ngày.

Gợi ý một vòng demo:
1. Đăng ký một độc giả mới, vào trang **Tài liệu**, tìm một cuốn sách và bấm **Mượn**.
2. Đăng xuất, đăng nhập bằng tài khoản thủ thư, vào **Phiếu mượn** và bấm **Duyệt**.
3. Bấm **Ghi nhận trả** cho phiếu số 4 để thấy tiền phạt 30.000 đ.
4. Vào **Thống kê** để xem số liệu tổng.

## Bốn tính chất hướng đối tượng trong code

| Tính chất | Xem ở đâu | Thể hiện thế nào |
| --------- | --------- | ---------------- |
| **Trừu tượng** | `src/domain/User.ts`, `src/domain/LibraryItem.ts`, `src/services/ILoanManager.ts` | `User` và `LibraryItem` là lớp trừu tượng. `LibraryItem` chỉ khai báo `calculateLoanPeriod()` và `calculateFine()`, để lớp con tự viết. `ILoanManager` là interface, lớp `LoanManager` cài đặt nó. |
| **Kế thừa** | `src/domain/Reader.ts`, `Librarian.ts`, `Book.ts`, `Magazine.ts` | `Reader` và `Librarian` kế thừa `User`. `Book` và `Magazine` kế thừa `LibraryItem` và gọi `super(...)` trong hàm khởi tạo. |
| **Đóng gói** | `src/domain/User.ts`, `Reader.ts`, `LibraryItem.ts`, `Loan.ts` | Mật khẩu là `private`, chỉ dùng bên trong `login()`. Trạng thái khóa, trạng thái tài liệu cũng là `private` và chỉ đổi qua phương thức. Phiếu mượn chỉ đổi trạng thái qua `approve()`, `reject()`, `markReturned()`, và các hàm này đều kiểm tra điều kiện trước. |
| **Đa hình** | `src/domain/Loan.ts`, `Book.ts`, `Magazine.ts` | `Loan.calculateFine()` chỉ gọi `this.item.calculateFine(overdueDays)`, không cần if/else theo loại tài liệu. Sách tự tính 5.000 đ/ngày, Tạp chí tự tính 2.000 đ/ngày. Hạn mượn 14 hay 7 ngày cũng làm theo cách này. |

Ngoài ra, `LibraryItemRepository.toItem()` đóng vai trò **factory**: đọc cột `item_type` để tạo `Book` hay `Magazine`.
`UserRepository.toUser()` cũng vậy, dựa vào `role` để tạo `Reader` hay `Librarian`.

## Cấu trúc thư mục

```
db/                 tạo bảng (schema.sql) và dữ liệu mẫu (seed.sql)
src/domain/         các lớp nghiệp vụ: User, Reader, Librarian, LibraryItem, Book, Magazine, Loan
src/services/       ILoanManager và LoanManager: các quy tắc mượn – trả
src/repositories/   câu lệnh SQL và chuyển dữ liệu thành đối tượng
src/lib/            kết nối CSDL, đăng nhập, xử lý ngày tháng
src/app/            các trang giao diện; app/actions xử lý khi người dùng bấm nút
src/components/     các phần giao diện dùng chung (bảng phiếu mượn, form tài liệu...)
docs/               báo cáo kỹ thuật
```

Ví dụ khi thủ thư bấm **Duyệt**: hàm trong `app/actions/loans.ts` gọi `LoanManager.approveLoan(loan)`.
Hàm này gọi `loan.approve()` để đổi trạng thái phiếu và tài liệu, rồi lưu cả hai xuống CSDL trong cùng một transaction.

## Vài điểm cần biết

- **Đăng nhập được làm đơn giản**: mật khẩu được băm bằng bcrypt. Nhập đúng email và mật khẩu thì id người dùng được lưu vào cookie,
  và mỗi trang tự kiểm tra vai trò trước khi hiển thị. Cách này đủ cho bài tập nhưng chưa đủ an toàn cho hệ thống thật.
- Các phương thức có đọc/ghi CSDL đều trả về `Promise<...>` (ví dụ `searchItems(keyword): Promise<LibraryItem[]>`),
  vì truy vấn PostgreSQL là bất đồng bộ. Tên phương thức và tham số giữ đúng như sơ đồ lớp.
- Ký hiệu `#` trong sơ đồ lớp nghĩa là `protected`, nên trong code dùng từ khóa `protected`.
- So với sơ đồ lớp, `ILoanManager` có thêm `rejectLoan(loan)` để thủ thư từ chối yêu cầu mượn.
- Muốn đổi số ngày mượn hay mức phạt thì sửa các hằng số `LOAN_DAYS`, `FINE_PER_DAY` trong `Book.ts` và `Magazine.ts`.
