# PicklePro Frontend

Frontend mẫu cho website quản lý kinh doanh dịch vụ cho thuê sân Pickleball.

## Công nghệ
- React.js + TypeScript
- Vite
- Tailwind CSS 3
- Node.js / npm để chạy môi trường phát triển

## Cài đặt và chạy
Mở terminal tại thư mục có `package.json`, sau đó chạy:

```bash
npm install
npm run dev
```

Mở địa chỉ Local mà Vite hiển thị trong terminal (thường là http://localhost:5173).

## Kiểm tra bản build
```bash
npm run build
npm run preview
```

## Cấu trúc chính
```text
PicklePro-frontend/
├── public/
├── src/
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── .env.example
├── index.html
├── package.json
├── postcss.config.js
├── tailwind.config.js
├── tsconfig.json
├── tsconfig.app.json
├── tsconfig.node.json
└── vite.config.ts
```

`App.tsx` hiện là giao diện dashboard mẫu, chưa kết nối API hoặc cơ sở dữ liệu.
