import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Đóng gói app thành thư mục .next/standalone gọn nhẹ để chạy trong Docker
  output: "standalone",
  // Cho phép mở dev server qua đường dẫn chuyển tiếp của GitHub Codespaces
  allowedDevOrigins: ["*.app.github.dev"],
  experimental: {
    serverActions: {
      // Codespaces gửi Origin là localhost:3000 nhưng x-forwarded-host là *.app.github.dev,
      // nên phải khai báo để Next.js không chặn Server Actions (đăng nhập, mượn, duyệt...)
      allowedOrigins: ["localhost:3000", "*.app.github.dev"],
    },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
