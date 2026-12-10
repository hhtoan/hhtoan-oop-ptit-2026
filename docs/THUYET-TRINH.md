# Tài liệu ôn thuyết trình

Tài liệu gồm 4 phần, theo đúng thứ tự thầy hay hỏi:

1. Nghiệp vụ
2. Thiết kế
3. Code chạy thế nào khi bấm từng nút
4. Câu hỏi thường gặp

Các link `file.ts:dòng` bấm được trên GitHub và trong VS Code / Codespace.

---

## 1. Nghiệp vụ

### 1.1. Hai vai trò

| Vai trò | Làm được gì |
| ------- | ----------- |
| **Độc giả** (READER) | Đăng ký, đăng nhập, sửa hồ sơ. Tìm tài liệu theo tên / tác giả / thể loại. Gửi yêu cầu mượn. Xem phiếu đang mượn, hạn trả, tiền phạt và lịch sử. |
| **Thủ thư** (LIBRARIAN) | Thêm / sửa / xóa Sách và Tạp chí. Duyệt hoặc từ chối yêu cầu mượn. Ghi nhận trả. Khóa / mở khóa độc giả. Xem thống kê. |

### 1.2. Vòng đời một phiếu mượn

```mermaid
stateDiagram-v2
    [*] --> PENDING: Độc giả bấm "Mượn"
    PENDING --> BORROWED: Thủ thư "Duyệt"
    PENDING --> REJECTED: Thủ thư "Từ chối"
    BORROWED --> RETURNED: Thủ thư "Ghi nhận trả"
    RETURNED --> [*]
    REJECTED --> [*]
```

Viết dạng chữ:
- PENDING → BORROWED → RETURNED (luồng bình thường)
- PENDING → REJECTED (bị từ chối)

Trạng thái tài liệu đi song song với phiếu:
- Khi phiếu được **duyệt**: tài liệu chuyển `AVAILABLE → BORROWED`.
- Khi phiếu được **trả**: tài liệu chuyển `BORROWED → AVAILABLE`.

### 1.3. Năm luật nghiệp vụ, và luật nằm ở đâu trong code

| # | Luật | Vị trí trong code |
| - | ---- | ----------------- |
| 1 | Tạo yêu cầu mượn bị từ chối nếu: độc giả bị khóa, hoặc tài liệu không AVAILABLE, hoặc tài liệu đã có phiếu PENDING/BORROWED. Hợp lệ thì tạo phiếu PENDING. | [`LoanManager.createLoanRequest`](../src/services/LoanManager.ts#L20) |
| 2 | Duyệt: phiếu chuyển BORROWED, ngày mượn = hôm nay, hạn trả = ngày mượn + số ngày theo loại, tài liệu chuyển BORROWED. Thủ thư cũng có thể từ chối. | [`Loan.approve`](../src/domain/Loan.ts#L68), [`Loan.reject`](../src/domain/Loan.ts#L79) |
| 3 | Trả: ngày trả = hôm nay, tính tiền phạt, phiếu chuyển RETURNED, tài liệu chuyển AVAILABLE. Tất cả trong **1 transaction**. | [`Loan.markReturned`](../src/domain/Loan.ts#L85), [`LoanManager.saveLoanAndItem`](../src/services/LoanManager.ts#L58) |
| 4 | Quá hạn = phiếu BORROWED có hạn trả trước hôm nay. | [`Loan.isOverdue`](../src/domain/Loan.ts#L44), [`LoanRepository.findOverdue`](../src/repositories/LoanRepository.ts#L95) |
| 5 | Không xóa tài liệu đang có phiếu PENDING/BORROWED. | [`Librarian.deleteItem`](../src/domain/Librarian.ts#L33) |

**Quy định mượn và phạt:**

| Loại | Thời hạn mượn | Phạt mỗi ngày trễ |
| ---- | ------------- | ----------------- |
| Sách | 14 ngày | 5.000 đ |
| Tạp chí | 7 ngày | 2.000 đ |

Các con số này là hằng số `static readonly` trong [`Book.ts`](../src/domain/Book.ts) và [`Magazine.ts`](../src/domain/Magazine.ts).

---

## 2. Thiết kế

### 2.1. Kiến trúc phân tầng

Mỗi thao tác đều đi qua các tầng theo cùng một thứ tự:

```
 Trang giao diện (src/app/.../page.tsx)         ← người dùng bấm nút trong form
        │ gửi form
        ▼
 Server Action (src/app/actions/*.ts)           ← kiểm tra vai trò, đọc dữ liệu form
        │ gọi
        ▼
 Domain + Service (src/domain, src/services)    ← LUẬT NGHIỆP VỤ, các lớp OOP
        │ gọi
        ▼
 Repository (src/repositories)                  ← SQL + chuyển dòng dữ liệu ↔ đối tượng
        │ SQL
        ▼
 PostgreSQL (db/schema.sql)
```

Mỗi tầng chỉ làm một việc:
- **Trang giao diện** chỉ hiển thị, không có SQL.
- **Repository** chỉ đọc/ghi dữ liệu, không chứa luật nghiệp vụ.
- **Luật nghiệp vụ** chỉ nằm trong `domain` và `services`.

### 2.2. Sơ đồ lớp

```mermaid
classDiagram
    class User {
        <<abstract>>
        #id: number
        #fullName: string
        #email: string
        -password: string
        +login(email, password) boolean
        +updateProfile(fullName, email) void
        +getRole()* UserRole
    }
    class Reader {
        -locked: boolean
        +isLocked() boolean
        +setLocked(value) void
        +searchItems(keyword) LibraryItem[]
        +viewLoanHistory() Loan[]
    }
    class Librarian {
        +addItem(item)
        +updateItem(item)
        +deleteItem(itemId)
        +lockReader(reader)
        +unlockReader(reader)
        +viewStatistics()
    }
    class LibraryItem {
        <<abstract>>
        #id: number
        #title: string
        #author: string
        #category: string
        -status: ItemStatus
        +getStatus() ItemStatus
        +setStatus(status) void
        +calculateLoanPeriod()* number
        +calculateFine(overdueDays)* number
    }
    class Book {
        -publisher: string
        -publishYear: number
        +calculateLoanPeriod() 14
        +calculateFine(d) d × 5000
    }
    class Magazine {
        -issueNumber: number
        -publicationCycle: string
        +calculateLoanPeriod() 7
        +calculateFine(d) d × 2000
    }
    class Loan {
        -reader: Reader
        -item: LibraryItem
        -requestDate, borrowDate, dueDate, returnDate
        -fineAmount: number
        -status: LoanStatus
        +isOverdue() boolean
        +calculateFine() number
        +approve() void
        +reject() void
        +markReturned() void
    }
    class ILoanManager {
        <<interface>>
        +createLoanRequest(reader, item) Loan
        +approveLoan(loan)
        +rejectLoan(loan)
        +returnItem(loan)
        +getOverdueLoans() Loan[]
    }
    class LoanManager

    User <|-- Reader
    User <|-- Librarian
    LibraryItem <|-- Book
    LibraryItem <|-- Magazine
    Loan --> Reader
    Loan --> LibraryItem
    ILoanManager <|.. LoanManager
```

Ký hiệu trong sơ đồ: `#` = protected, `-` = private, `+` = public, `*` = abstract.

### 2.3. Ánh xạ lớp sang bảng CSDL

Phần này hay bị hỏi: "kế thừa thì lưu vào bảng thế nào?"

| Lớp | Bảng |
| --- | ---- |
| `User` (`Reader`, `Librarian`) | `users`. Cột `role` cho biết là lớp con nào. |
| `LibraryItem` (phần chung) | `library_items`. Cột `item_type` = `BOOK` / `MAGAZINE`. |
| `Book` (phần riêng) | `books` (`item_id` trỏ về `library_items.id`) |
| `Magazine` (phần riêng) | `magazines` (`item_id` trỏ về `library_items.id`) |
| `Loan` | `loans` (`reader_id` → `users`, `item_id` → `library_items`) |

- **Khi đọc**, Repository JOIN các bảng lại. Hàm **factory** [`LibraryItemRepository.toItem`](../src/repositories/LibraryItemRepository.ts#L37) nhìn cột `item_type` để `new Book(...)` hoặc `new Magazine(...)`. Tương tự, [`UserRepository.toUser`](../src/repositories/UserRepository.ts#L26) nhìn `role` để tạo `Reader` hoặc `Librarian`.
- **Khi ghi**, Repository ghi bảng cha `library_items` trước, rồi ghi bảng con `books` / `magazines`, tất cả trong 1 transaction.

### 2.4. Bốn tính chất OOP (thầy chắc chắn hỏi)

| Tính chất | Ở đâu | Nói thế nào |
| --------- | ----- | ----------- |
| **Trừu tượng** | `abstract class User`, `abstract class LibraryItem`, `interface ILoanManager` | `LibraryItem` chỉ khai báo "mỗi tài liệu phải biết tính hạn mượn và tiền phạt", chưa nói tính thế nào. Không thể `new LibraryItem()`. `ILoanManager` mô tả nghiệp vụ mượn trả mà không lộ cách cài đặt. |
| **Kế thừa** | `Reader`, `Librarian` extends `User`. `Book`, `Magazine` extends `LibraryItem`. | Phần chung (id, tên, email, `login()`...) viết 1 lần ở lớp cha. Lớp con gọi `super(...)` rồi thêm phần riêng. |
| **Đóng gói** | `password` private trong `User`. `status` private trong `LibraryItem`. Các phương thức `approve()` / `markReturned()` trong `Loan`. | Bên ngoài không đọc được mật khẩu, chỉ có thể gọi `login()` để kiểm tra. Muốn đổi trạng thái phiếu thì bắt buộc gọi `approve()`, và hàm này kiểm tra điều kiện trước, nên dữ liệu không bao giờ sai trạng thái. |
| **Đa hình** | [`Loan.calculateFine`](../src/domain/Loan.ts#L63) gọi `item.calculateFine(...)` | `Loan` không biết `item` là Sách hay Tạp chí, cũng không có `if/switch`. Lúc chạy, JavaScript tự gọi đúng hàm của `Book` (5.000 đ/ngày) hoặc `Magazine` (2.000 đ/ngày). Hạn mượn (`calculateLoanPeriod`) cũng vậy. |

---

## 3. Code chạy thế nào khi bấm nút

Mọi nút trong app đều là một `<form action={...}>`. Khi bấm, Next.js gửi dữ liệu form lên server và gọi **Server Action** tương ứng (hàm trong `src/app/actions`). Xong việc, action **chuyển hướng** (redirect) về trang cũ kèm thông báo trên URL:
- thành công: `?message=...`
- có lỗi: `?error=...`

Việc chuyển hướng này do hàm chung [`runAndRedirect`](../src/lib/actionResult.ts#L8) lo. Lỗi nghiệp vụ được `throw new Error("...")` ở tầng domain/service, và `runAndRedirect` bắt lại để hiện cho người dùng.

### 3.1. Thủ thư bấm "Thêm tài liệu" (ví dụ thêm một Sách)

1. **Giao diện**: form ở [`ItemForm.tsx:27`](../src/components/ItemForm.tsx#L27). Chọn "Sách" thì form hiện ô Nhà xuất bản / Năm. Chọn "Tạp chí" thì hiện Số phát hành / Định kỳ. Việc đổi ô dùng `useState`, chạy ngay trên trình duyệt.
2. Bấm nút thì gọi [`saveItemAction`](../src/app/actions/items.ts#L31):
   - `requireLibrarian()` kiểm tra người bấm là thủ thư. Nếu không phải thì đá về trang chủ.
   - Form không có `id` nghĩa là **thêm mới**.
3. [`buildItem`](../src/app/actions/items.ts#L11) đọc form, kiểm tra không để trống, rồi tạo **đối tượng** `new Book(...)` hoặc `new Magazine(...)`.
4. Gọi `librarian.addItem(item)` ([`Librarian.ts:24`](../src/domain/Librarian.ts#L24)). Thủ thư là người có quyền thêm tài liệu.
5. Thủ thư giao cho [`LibraryItemRepository.create`](../src/repositories/LibraryItemRepository.ts#L72):
   - Mở **transaction**.
   - `INSERT INTO library_items ... RETURNING id` để lấy id mới.
   - [`saveDetails`](../src/repositories/LibraryItemRepository.ts#L128): vì `item instanceof Book` nên `INSERT INTO books`.
   - `COMMIT`. Nếu một câu lỗi thì `ROLLBACK` cả hai, không bao giờ có dòng `library_items` mà thiếu dòng `books`.
6. Quay lại `runAndRedirect` → chuyển về `/admin/items?message=Đã thêm "..."`. Trang tải lại danh sách mới.

```
ItemForm (bấm) → saveItemAction → buildItem → new Book(...)
  → librarian.addItem(book) → LibraryItemRepository.create
     → BEGIN; INSERT library_items; INSERT books; COMMIT
  → redirect /admin/items?message=...
```

**Sửa** chạy y hệt, chỉ khác: form có `id`, gọi `librarian.updateItem()` → `UPDATE library_items` + `UPDATE books/magazines` ([`LibraryItemRepository.update`](../src/repositories/LibraryItemRepository.ts#L88)).

### 3.2. Thủ thư bấm "Xóa" (luật 5)

1. [`deleteItemAction`](../src/app/actions/items.ts#L50) gọi `librarian.deleteItem(id)` ([`Librarian.ts:33`](../src/domain/Librarian.ts#L33)).
2. `deleteItem` hỏi [`LoanRepository.hasActiveLoan`](../src/repositories/LoanRepository.ts#L104): có phiếu PENDING/BORROWED nào không?
   - **Có** → `throw new Error("Không thể xóa: ...")` → trang hiện thông báo đỏ.
   - **Không** → [`LibraryItemRepository.delete`](../src/repositories/LibraryItemRepository.ts#L99): trong 1 transaction, xóa `books`, `magazines`, rồi `library_items`.

### 3.3. Độc giả bấm "Mượn" (luật 1)

1. Trang [`/items`](../src/app/items/page.tsx#L51) có form `borrowAction` kèm `itemId` ẩn.
2. [`borrowAction`](../src/app/actions/loans.ts#L20):
   - `requireReader()` lấy đối tượng `Reader` đang đăng nhập.
   - `LibraryItemRepository.findById(itemId)` lấy đối tượng tài liệu (Book hoặc Magazine).
3. [`LoanManager.createLoanRequest(reader, item)`](../src/services/LoanManager.ts#L20) kiểm tra lần lượt:
   - `reader.isLocked()`? → lỗi "Tài khoản đang bị khóa".
   - `item.isAvailable()`? → lỗi "Tài liệu đang được mượn".
   - `loanRepository.hasActiveLoan(itemId)`? → lỗi "Đã có người đăng ký mượn".
4. Hợp lệ thì `new Loan(0, reader, item, today())`. Trạng thái mặc định là PENDING. Sau đó `LoanRepository.create` chạy `INSERT INTO loans`.
5. Chuyển về `/items?message=Đã gửi yêu cầu mượn ...`.

### 3.4. Thủ thư bấm "Duyệt" (luật 2)

1. [`approveLoanAction`](../src/app/actions/loans.ts#L32) → `LoanRepository.findById(loanId)`. Repository JOIN 3 bảng rồi dựng đối tượng `Loan` có sẵn `Reader` và `Book`/`Magazine` bên trong ([`toLoan`](../src/repositories/LoanRepository.ts#L54)).
2. [`LoanManager.approveLoan(loan)`](../src/services/LoanManager.ts#L35) gọi:
3. [`loan.approve()`](../src/domain/Loan.ts#L68), hàm của chính đối tượng phiếu:
   - Phiếu không phải PENDING → lỗi.
   - `borrowDate = hôm nay`.
   - `dueDate = borrowDate + item.calculateLoanPeriod()` ← **đa hình**: Sách +14, Tạp chí +7.
   - `status = BORROWED`, `item.setStatus(BORROWED)`.
4. [`saveLoanAndItem`](../src/services/LoanManager.ts#L58): trong **1 transaction**, `UPDATE loans` + `UPDATE library_items SET status`.
5. Thông báo "Đã duyệt phiếu #7, hạn trả 9/12/2026".

**Từ chối** thì gọi `loan.reject()`, chỉ đổi trạng thái thành REJECTED rồi `UPDATE loans`.

### 3.5. Thủ thư bấm "Ghi nhận trả" (luật 3, chỗ thể hiện ĐA HÌNH rõ nhất)

1. [`returnLoanAction`](../src/app/actions/loans.ts#L52) → `findById` → [`LoanManager.returnItem(loan)`](../src/services/LoanManager.ts#L47).
2. [`loan.markReturned()`](../src/domain/Loan.ts#L85):
   - `returnDate = hôm nay`.
   - `fineAmount = this.calculateFine()`.
3. [`Loan.calculateFine()`](../src/domain/Loan.ts#L63):
   ```ts
   return this.item.calculateFine(this.getOverdueDays());
   ```
   - Nếu `item` là `Book` thì chạy [`Book.calculateFine`](../src/domain/Book.ts#L30): số ngày × 5.000.
   - Nếu `item` là `Magazine` thì chạy [`Magazine.calculateFine`](../src/domain/Magazine.ts#L30): số ngày × 2.000.
4. `status = RETURNED`, `item.setStatus(AVAILABLE)`.
5. `saveLoanAndItem` lưu phiếu và tài liệu trong 1 transaction.
6. Thông báo "Đã ghi nhận trả phiếu #4. Tiền phạt: 30.000 đ". Phiếu #4 trong dữ liệu mẫu là sách trễ 6 ngày: 6 × 5.000 = 30.000 đ.

Phiếu đang quá hạn nhưng chưa trả vẫn hiện "tiền phạt tạm tính". Bảng [`LoanTable`](../src/components/LoanTable.tsx) gọi `loan.calculateFine()`, tính đến hôm nay vì chưa có ngày trả.

### 3.6. Đăng nhập

1. [`loginAction`](../src/app/actions/auth.ts#L14) → `UserRepository.findByEmail(email)`. Repository tạo `Librarian` hoặc `Reader` theo cột `role`.
2. `user.login(email, password)` ([`User.ts:38`](../src/domain/User.ts#L38)) so mật khẩu với `password` **private** đã băm bằng bcrypt. Bên ngoài không bao giờ đọc được mật khẩu.
3. Đúng thì [`startSession`](../src/lib/auth.ts#L17) lưu id vào cookie, rồi chuyển về `/`. Trang chủ thấy là `Librarian` thì vào `/admin/loans`, là `Reader` thì vào `/items`.
4. Mỗi trang sau đó gọi `requireReader()` / `requireLibrarian()` ([`auth.ts`](../src/lib/auth.ts#L43)). Hàm này đọc cookie, lấy user từ CSDL, kiểm tra bằng `instanceof`.

### 3.7. Khóa / mở khóa độc giả

[`setReaderLockAction`](../src/app/actions/readers.ts#L8) → `librarian.lockReader(reader)` ([`Librarian.ts:40`](../src/domain/Librarian.ts#L40)):
- `reader.setLocked(true)` đổi thuộc tính private `locked` qua setter.
- [`UserRepository.updateLocked`](../src/repositories/UserRepository.ts#L74) chạy `UPDATE users SET is_locked`.

Từ đó, khi độc giả này bấm "Mượn", luật 1 chặn lại.

### 3.8. Khi chỉ mở trang (đọc dữ liệu)

| Trang | Gọi gì |
| ----- | ------ |
| `/items` | [`reader.searchItems(keyword)`](../src/domain/Reader.ts#L30) → `LibraryItemRepository.search` → `SELECT ... WHERE title ILIKE ... OR author ILIKE ... OR category ILIKE ...` → `toItem` tạo Book/Magazine. |
| `/my-loans` | [`reader.viewLoanHistory()`](../src/domain/Reader.ts#L35) → `LoanRepository.findByReader`. Trang tự chia "đang mượn" và "lịch sử". |
| `/admin/loans` | `findByStatus(PENDING)`, `findByStatus(BORROWED)`, `LoanManager.getOverdueLoans()`. |
| `/admin/stats` | [`librarian.viewStatistics()`](../src/domain/Librarian.ts#L50): đếm tổng tài liệu, số đang mượn, danh sách quá hạn. |

---

## 4. Câu hỏi thầy hay hỏi và gợi ý trả lời

**Vì sao `User` và `LibraryItem` là abstract class?**
Vì trong thực tế không có "người dùng chung chung" hay "tài liệu chung chung". Chỉ có Độc giả / Thủ thư, Sách / Tạp chí. Lớp abstract giữ phần chung và ép lớp con phải cài đặt `calculateLoanPeriod()`, `calculateFine()`, `getRole()`.

**Abstract class khác interface thế nào? Sao `ILoanManager` lại là interface?**
- Abstract class có thể chứa thuộc tính và code dùng chung, ví dụ `login()` trong `User`.
- Interface chỉ là "hợp đồng": danh sách phương thức, không có code.
- `ILoanManager` chỉ mô tả nghiệp vụ mượn trả. Sau này có thể viết cài đặt khác, ví dụ một bản giả để test, mà code gọi không phải sửa.

**Đa hình ở đâu? Nếu không dùng đa hình thì sao?**
Ở `Loan.calculateFine()` (mục 3.5). Không dùng đa hình thì phải viết:
```ts
if (item.type === 'BOOK') fine = days * 5000;
else if (item.type === 'MAGAZINE') fine = days * 2000;
```
và lặp lại `if` này ở mọi chỗ cần tính phạt hay hạn mượn.

**Nếu thêm loại tài liệu mới, ví dụ DVD, thì sửa những gì?**
- Tạo `class DVD extends LibraryItem`, override `calculateLoanPeriod()` và `calculateFine()`.
- Thêm bảng `dvds` và một nhánh trong factory `toItem`.
- **Không phải sửa `Loan` hay `LoanManager`.** Đó là lợi ích của đa hình: mở rộng mà không sửa code cũ.

**Vì sao `password` là private mà `id`, `fullName`, `email` là protected?**
- `protected`: lớp con (`Reader`, `Librarian`) cần dùng, ví dụ `Reader.viewLoanHistory()` dùng `this.id`.
- Mật khẩu thì không lớp nào cần đọc. Chỉ `User.login()` được so sánh, nên để `private` là chặt nhất.

**Vì sao không gán thẳng `loan.status = 'BORROWED'` mà phải gọi `loan.approve()`?**
Đóng gói: `approve()` kiểm tra phiếu đang PENDING, tài liệu đang trống, rồi đổi **cùng lúc** ngày mượn, hạn trả, trạng thái phiếu và trạng thái tài liệu. Gán thẳng thì dễ quên một bước làm dữ liệu sai.

**Transaction để làm gì?**
Khi trả sách phải sửa 2 bảng (`loans` và `library_items`). Nếu sửa được bảng này mà lỗi ở bảng kia, dữ liệu sẽ mâu thuẫn, ví dụ phiếu đã trả mà sách vẫn "đang mượn". Transaction đảm bảo **cả hai cùng thành công hoặc cùng hủy**. Xem [`withTransaction`](../src/lib/db.ts#L21).

**Vì sao không dùng ORM?**
Đề yêu cầu tự viết Repository để thấy rõ việc chuyển dòng dữ liệu thành đối tượng. Ví dụ `toItem()` là một **factory**: nhận dòng dữ liệu, trả về đúng đối tượng `Book` hoặc `Magazine`.

**`static readonly LOAN_DAYS` là gì?**
- `static`: hằng số thuộc về lớp, không thuộc từng đối tượng. Mọi cuốn sách đều mượn 14 ngày.
- `readonly`: không gán lại được.
- Muốn đổi quy định thì chỉ sửa đúng 1 chỗ.

**Repository là gì, sao không viết SQL thẳng trong trang?**
Repository gom hết SQL của một bảng vào một lớp. Trang và lớp nghiệp vụ chỉ làm việc với đối tượng (`Book`, `Loan`...), không cần biết SQL. Đổi CSDL hay sửa câu SQL thì chỉ sửa trong Repository.

---

## Kịch bản demo gợi ý (khoảng 5 phút)

1. Đăng nhập `admin@library.local` / `admin123`, vào **Thống kê**: 10 tài liệu, 2 đang mượn, 1 phiếu quá hạn.
2. **Tài liệu**: thêm một Tạp chí. Chỉ cho thầy thấy form đổi ô khi đổi loại. Thử **Xóa** "Clean Code" (đang mượn) để thấy bị chặn.
3. Đăng xuất. **Đăng ký** một độc giả mới → tìm "văn học" → bấm **Mượn** "Số đỏ". Bấm Mượn lần nữa để thấy bị chặn.
4. Đăng nhập lại thủ thư → **Phiếu mượn** → **Duyệt** "Số đỏ": hạn trả = hôm nay + 14.
5. Bấm **Ghi nhận trả** phiếu #4 (quá hạn) → phạt 30.000 đ. Mở [`Loan.calculateFine`](../src/domain/Loan.ts#L63) để giải thích đa hình.
6. **Độc giả** → Khóa độc giả vừa tạo → đăng nhập độc giả đó, bấm Mượn thì bị chặn.
