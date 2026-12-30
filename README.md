# ETA — Externship Talent Accelerator (coded prototype)

Prototype HTML/CSS/JS thuần (không build step) cho 5 trang theo Figma
`TCP x VOCO (adapt)` › page **Redesign** (`3172:3041`), đã điều chỉnh UI, visual
hierarchy và bổ sung transition / micro-interaction.

| Trang | File | Ghi chú |
|---|---|---|
| Home | `index.html` | |
| Become our partner | `partner.html` | |
| Blog | `blog.html` | Figma chưa có — thiết kế theo cùng hệ thống |
| Blog detail | `blog-detail.html` | Figma chưa có — bài mẫu |
| Form đăng ký | `register.html` | Đóng / Mở theo thời gian · flow PCE & trường khác |
| Design system | `design-system.html` | Token, typography, component, motion + kết quả rà soát (render bằng CSS thật của site) |

## Chạy local

Source chạy trực tiếp, không cần build (ES modules cần HTTP, không mở file trực tiếp):

```bash
cd site && python3 -m http.server 5173
```

Mở http://localhost:5173

### Build production (Vercel tự chạy khi deploy)

```bash
cd site && npm install && npm run build   # → dist/
npm run preview                            # xem dist ở http://localhost:5174
```

`build.mjs` (esbuild): nén + nhúng CSS của từng trang vào `<style>` (không còn request CSS chặn hiển thị), gộp + nén JS (`main.js`, `register.js` + chunk chung). `vercel.json` trỏ `outputDirectory: dist`.

### Test các trạng thái form

| URL | Kết quả |
|---|---|
| `register.html` | Tự chọn trạng thái theo `data-opens-at` / `data-closes-at` |
| `register.html?state=closed` | Ép trạng thái **Đóng** (countdown tới ngày mở lại) |
| `register.html?state=open` | Ép trạng thái **Mở** |
| `register.html?demo=1` | Thanh demo: đổi trạng thái + điền dữ liệu mẫu WSU / trường khác. Trên localhost và `*.vercel.app`, nút đổi trạng thái tự hiện; trên tên miền riêng thì không |

Thời gian mở/đóng khai báo trên `<main data-reg …>` trong `register.html` để backend/CMS render:

```html
<main class="lp-reg" data-reg
      data-opens-at="2026-10-01T00:00:00+07:00"
      data-closes-at="2026-10-31T23:59:59+07:00"
      data-next-opens-at="2027-01-05T09:00:00+07:00">
```

## Flow form

```
Trường = Western Sydney University | Global Pathways  →  PCE (3 bước)
  1 Thông tin → 2 Đơn ứng tuyển (3 nguyện vọng) → 3 Tải lên CV → popup "Đăng ký thành công"

Trường = Trường khác  →  2 bước
  1 Thông tin (+ ô Tên trường) → 2 Thời điểm tham gia → popup "Cảm ơn bạn đã quan tâm"
```

Lựa chọn trường được đưa lên **đầu bước 1** (dạng radio card) vì nó quyết định số bước;
stepper tự đổi 3 ↔ 2 bước ngay khi chọn.

## Thay đổi so với Figma (UI & visual hierarchy)

**Home** bám sát Figma `Homepage (3172:3042)`: cùng thứ tự section, layout, cỡ chữ (H2 30px), màu,
nút (bo góc 8px, `#3862e5` / `#eef2ff`), chữ hero dạng vector gốc, lộ trình 4 tuần bố trí như Figma
(W1 W2 · tiêu đề / lịch · W3 W4, đường lượn nối các tuần). Chỉ bổ sung chuyển động, không đổi bố cục.

Nút chính dùng nền `--color-blue-600` (`#3862e5`, chữ trắng 5.1:1 — đạt WCAG AA) thay cho `#4e7fff` của Figma (3.6:1).
Toàn bộ token, component và kết quả rà soát: xem `design-system.html`.

Các trang khác:
- **Form**: 2 cột trên desktop (bên trái sticky: tiêu đề, countdown hạn chót, stepper dọc, hỗ trợ), lựa chọn trường đưa lên đầu dạng radio card, validate inline tiếng Việt, đếm từ 100–200, không cho chọn trùng công việc, nút ↑↓ đổi thứ tự nguyện vọng.
- **Form đối tác**: nút Figma ghi "Đặt câu hỏi" → đổi thành **"Gửi thông tin"** cho đúng hành động.

## Motion inventory

| Hiệu ứng | Ở đâu | Cách bật |
|---|---|---|
| Hero hiển thị ngay (không animate để tối ưu LCP), chỉ 3 chip nổi bật vào | Hero Home | CSS |
| Split-text reveal (từng chữ trượt lên) | Tiêu đề H2 | `data-split` |
| Reveal khi vào viewport (fade/scale/clip/left/right) | Card, ảnh, đoạn văn | `data-reveal="…"`, stagger bằng `data-stagger` |
| Badge hero dịch nhẹ theo chuột | Hero Home | `data-scene` + `data-depth` |
| Nút: đổi màu + nhấc 1px khi hover (200ms) | Toàn site | `.lp-btn` |
| Card nghiêng thẳng lại + nhấc lên khi hover (600ms ease-in-out) | Lộ trình, Hướng dẫn đăng ký, ảnh Lịch khóa | CSS |
| Con trỏ chuột di chuyển & click trên màn hình laptop | Hướng dẫn đăng ký | CSS |
| Spotlight theo con trỏ | Card | `data-spotlight` |
| Cột logo/ảnh chạy dọc, nghiêng | Đối tác | `.lp-columns` |
| Compass xoay theo scroll | Sứ mệnh, footer | `data-rotate-scroll` |
| Bong bóng chat hiện lần lượt | Câu hỏi thường gặp | `data-chat` |
| Carousel clip-wipe (swipe, phím ←→) | Hero partner, dự án | `data-carousel` |
| Header thu nhỏ khi cuộn (luôn hiển thị) | Toàn site | tự động |
| Page transition (cross-document View Transitions) | Toàn site | CSS `@view-transition` (Chrome 126+, Safari 18.2+; trình duyệt khác chuyển trang bình thường) |
| Step slide + animate chiều cao, FLIP reorder, dropzone, countdown digit roll, confetti | Form | `register.js` |

Tất cả đều tắt khi người dùng bật **prefers-reduced-motion**. Nội dung `data-reveal` chỉ bị ẩn khi JS chạy (script inline trong `<head>` gắn class `js` vào `<html>`).

## Cấu trúc

```
site/
├─ index.html · partner.html · blog.html · blog-detail.html · register.html
├─ assets/
│  ├─ css/  main.css (tokens, base, components, motion) · home · partner · blog · register
│  ├─ js/   main.js · register.js
│  │        modules/ motion.js · ui.js · select.js · validate.js · widgets.js
│  └─ img/  SVG minh họa (vector gốc từ Figma), ảnh đã nén JPEG 1400px
└─ README.md
```

- Token đặt tên theo Tailwind CSS v4 (site không cần cài Tailwind): `--color-*`, `--text-*`, `--spacing-*`, `--radius-*`, `--shadow-*`, `--container-*`, `--ease-*`. Số của spacing tính như Tailwind: `--spacing-4` = 16px (`p-4`). `--dur-*` là token riêng.
- CSS nằm trong `@layer theme, base, components`. Đưa vào dự án Tailwind v4: chuyển nội dung `:root` trong `main.css` sang `@theme static { }`; utility class của dự án sẽ đè được class `lp-*`. Lưu ý `radius`, `shadow` theo thang TCP nên khác giá trị mặc định của Tailwind (ví dụ `rounded-md` = 16px).
- Prefix class `lp-`; token theo TCP design system (Inter, thang spacing/radius/shadow TCP) + màu brand ETA từ biến Figma.
- Icon: **Lucide 0.460.0** nhúng sẵn dạng SVG inline (không tải CDN).
- Font: **Inter** variable tự host (`assets/fonts`, Latin + tiếng Việt, preload). Hero các trang hiển thị ngay, không chạy hiệu ứng xuất hiện (tối ưu FCP/LCP).
- Header/footer đang lặp ở mỗi trang (không có build step) — khi tích hợp nên tách thành partial/component.

## Việc cần làm khi tích hợp (TODO)

- [ ] `register.js` → submit: POST `FormData` lên API thật; thay upload CV giả lập bằng progress thật.
- [ ] Danh sách công việc + thời gian thực nghiệm trong bước 2 đang là **placeholder** → lấy từ API.
- [ ] Bài blog, testimonial (tên/chức danh), video Hiệu trưởng & doanh nghiệp là **nội dung mẫu**.
- [ ] Link chưa có đích: chatbot ESI, fanpage, Facebook/LinkedIn, Chính sách bảo mật, Điều khoản, bản EN.
- [ ] `partner.html` → form đối tác & bản tin blog đang giả lập gửi thành công.
- [ ] Ảnh `goal-*.png`, `calendar.png`, `partners-*.png` export 1x từ Figma — nên export lại SVG/2x.
- [ ] Hỏi lại ngày mở/đóng đăng ký thực tế (giá trị hiện tại là ví dụ).

