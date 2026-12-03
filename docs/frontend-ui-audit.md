# Báo cáo refactor giao diện ReMarket

## Thư viện và phụ thuộc

- Đã gỡ `@copilotkit/react-core` khỏi web và `@copilotkit/react-native` khỏi Expo. Đã bỏ CSS của popup, ngoại lệ PostCSS, selector vendor và lớp polyfill fetch cũ. Lockfile giảm từ 1.569 xuống 1.203 bản package. Các mục được giữ lại có cùng phiên bản và thông tin phân giải.
- Cây phụ thuộc runtime của web không còn UI component library trong các nhóm đã kiểm tra. Mã màn hình và component của Expo không import Radix UI. Theo phạm vi đã xác nhận, ReMarket giữ Expo Router. `expo-router@58.0.32` vẫn khai báo `@radix-ui/react-slot` và `@radix-ui/react-tabs` như phụ thuộc bắc cầu. Cấu hình Expo của ReMarket nhắm Android và iOS, còn Expo Router dùng Radix Tabs cho trình điều hướng native tabs trên web.

| Phụ thuộc giữ lại | Vai trò |
| --- | --- |
| React, React DOM, React Native, Vite và Expo | Render, build, API nền tảng và vòng đời ứng dụng. |
| React Router, Expo Router, Expo Metro Runtime, React Native Screens và Safe Area Context | Điều hướng, deep link, tích hợp trình điều hướng native và vùng an toàn. |
| Expo vector icons, image, font và các module Expo | Glyph, ảnh, font, chọn tệp, thông báo, lưu trữ an toàn, mã định danh và dịch vụ thiết bị. Expo cung cấp fetch có stream trên native. |
| Expo DOM WebView và React Native Worklets | Phụ thuộc của nền tảng Expo. Expo Router và Expo Modules Core có tích hợp với các package này. |
| Tailwind CSS, PostCSS và Autoprefixer | Sinh utility CSS từ token của dự án và xử lý tương thích CSS cho web. |
| TanStack Query, Socket.IO Client, Zod, NetInfo và Base64 JS | Cache và mutation, cập nhật realtime, kiểm tra dữ liệu, kết nối mạng và giải mã thông tin token. |
| AG-UI Client và RxJS | Đọc và chuẩn hóa stream AG-UI trong API client dùng chung. Hai package đã có trong cây phụ thuộc của dự án. |
| `@copilotkit/runtime` | Runtime AI phía Express. |
| TypeScript, ESLint, Vitest, Testing Library, jsdom và Expo Doctor | Kiểm tra kiểu, chất lượng mã, kiểm thử và chẩn đoán môi trường. |

## Component và design system

- Xây cửa sổ `MarketplaceAi`, transcript và composer `AssistantThread`, renderer `AssistantResult`, `IconButton`, `Checkbox`, `Switch` và hành vi menu `useMenu`. Checkbox dùng chung hỗ trợ trạng thái chọn một phần trong giỏ hàng. Trợ lý giữ tạo, chọn và xóa phiên, lịch sử, stream, hủy phản hồi, thử lại cùng mã lượt và thẻ sản phẩm, số liệu, nguồn FAQ. Web tải cửa sổ khi mở lần đầu. Expo giữ màn hình React Native của dự án và dùng chung lifecycle stream với web.
- Tái sử dụng `Button`, `Select`, `Textarea`, `Spinner`, `InlineAlert`, `ConfirmDialog`, `ProductCard`, `Tabs`, `Dialog`, `Drawer`, `ImageViewer` và nhóm `Radio` native trên web. Expo tái sử dụng `Button`, `Field`, `Sheet`, `SelectField`, `ProductCard`, `IconButton`, `HoverPressable` và thư viện primitive nội bộ.
- Tách tab nội dung có `tabpanel` khỏi bộ lọc trạng thái có `aria-pressed`. Menu hỗ trợ phím mũi tên, Home, End, Escape và trả focus. Modal đánh dấu phần bên ngoài là `inert`; sheet và trình xem ảnh Expo đọc cài đặt giảm chuyển động của hệ điều hành. Checkout dùng `fieldset` và `legend` cho phương thức giao nhận.
- `packages/shared/ui-tokens.json` chứa màu, typography, khoảng cách, radius, shadow, breakpoint, lớp hiển thị và motion. Web xuất biến CSS qua Tailwind. Expo dùng chung giá trị cho primitive và khoảng đệm bố cục. Dự án dùng giao diện sáng trên web và mobile.

## Hiệu năng và xác minh

- Cùng cấu hình Vite, tổng JS và CSS trong production build giảm từ khoảng **17,31 MB xuống 1,38 MB**. Tổng gzip giảm từ **4,00 MB xuống 0,40 MB**. Đây là tổng tài nguyên phát hành. JS và CSS tham chiếu trực tiếp từ `index.html` khoảng **169 kB gzip** sau thay đổi, so với **167 kB** trước đó. Chunk trợ lý tải theo yêu cầu khoảng **84 kB gzip**. Vite vẫn cảnh báo chunk JS đầu vào khoảng **517 kB** trước gzip.
- Kiểm tra tương phản theo cặp token text và nền đã dùng cho giao diện. Chromium kiểm tra cửa sổ trợ lý tại 1.440×900, 768×800, 360×740 và 320×480, gồm cây accessibility, giảm chuyển động, kích thước, stream, hủy, giữ bản nháp, Escape, focus trap và phục hồi focus. Bộ browser smoke của dự án kiểm tra thêm luồng tài khoản, tin đăng, quản trị, giỏ hàng, thanh toán, đơn hàng và nhắn tin.
- Đã qua lint, type-check, 716 test trong các workspace, 65 test tích hợp PostgreSQL, 49 kiểm tra browser smoke, build production, kiểm tra hợp đồng API và cài đặt frozen. Các test tích hợp chạy trong schema PostgreSQL tạo riêng. Mô phỏng Expo push cũng buộc lượt vừa xếp hàng đến hạn nếu chênh lệch đồng hồ PostgreSQL và Node khiến lượt chưa thể gửi ở lần đầu.
- Giới hạn xác minh gồm TalkBack, VoiceOver, thao tác trên thiết bị Android/iOS thật và phân tích hiệu năng trên mạng sản xuất. Hai kiểm tra trực tuyến còn lại của Expo Doctor cần gửi metadata tới Expo và React Native Directory. Cơ chế duyệt tự động từ chối lần chạy qua mạng. Android và iOS đã xuất được bundle production.

## Danh mục tệp

- Cấu hình và tài liệu gồm `FRONTEND_CONVENTIONS.md`, `docs/ai-integration-plan.md`, `apps/web/package.json`, `apps/web/postcss.config.js`, `apps/web/tailwind.config.js`, `apps/mobile/package.json`, `packages/api-client/package.json`, `packages/shared/ui-tokens.json` và `pnpm-lock.yaml`.
- Trợ lý web trong `apps/web/src/components/MarketplaceAi/` gồm `MarketplaceAi.tsx`, `MarketplaceAiLauncher.tsx`, `AssistantThread.tsx`, `AssistantResult.tsx`, `MarketplaceAi.test.tsx` và `marketplace-ai.css`. `apps/web/src/services/assistantSession.ts` thay cho `copilotSession.ts`.
- UI web trong `apps/web/src/components/common/` gồm `Button/IconButton.tsx`, `Choice/Choice.tsx`, `Dialog/Dialog.tsx`, `Dialog/Dialog.test.tsx`, `Drawer/Drawer.tsx`, `ImageViewer/ImageViewer.tsx`, `InlineAlert/InlineAlert.tsx`, `Menu/useMenu.ts` và `Tabs/Tabs.tsx`. `Menu/useMenu.ts` thay cho `apps/web/src/hooks/useDismiss.ts`.
- Điều hướng, style và kiểm thử web gồm `MarketplaceHeader/components/AccountMenu.tsx`, `MarketplaceHeader/components/CategoryBar.tsx`, `hooks/perimeterHover.ts`, `hooks/usePointerInteractions.ts`, `layouts/AdminShell/admin.css`, `styles/globals.css`, `styles/interactions.css`, `styles/typography.css` và `tests/admin-pages.test.tsx` trong `apps/web/src/`.
- Màn hình web trong `apps/web/src/pages/` gồm `AccountDeletionPage/AccountDeletionPage.tsx`, `AdminCategoriesPage/AdminCategoriesPage.tsx`, `AdminProductsPage/AdminProductsPage.tsx`, `AdminReportsPage/AdminReportsPage.tsx`, `AdminUsersPage/AdminUserProducts.tsx`, `AdminUsersPage/AdminUsersPage.test.tsx`, `CartPage/CartPage.tsx`, `CartPage/sections/CartSellerCard.tsx`, `CheckoutPage/CheckoutPage.tsx`, `SellerProfilePage/SellerProfilePage.tsx`, `SellerProfilePage/SellerProfilePage.test.tsx` và `SellerProfilePage/hooks/useSellerProfile.ts`.
- Expo trong `apps/mobile/src/` gồm `app/(tabs)/index.tsx`, `components/HoverPressable.tsx`, `components/MarketplaceHeader.tsx`, `components/ProductCards.tsx`, `components/ProductGallery.tsx`, `components/Sheet.tsx`, `components/ui.tsx`, `features/assistant-results.tsx`, `features/assistant-thread.tsx` và `services/assistant-platform.ts`. Đã xóa `services/assistant-fetch.ts`.
- API client thêm `packages/api-client/src/assistant.ts` và `assistant.test.ts`. `assistant-result.ts` và `assistant-result.test.ts` thay cho `apps/mobile/src/services/assistant-results.ts` và `assistant-results.test.ts`. Làm ổn định fixture trong `apps/api/tests/integration/mobile.test.ts`.
