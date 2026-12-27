import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self'" },
];

const nextConfig: NextConfig = {
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  /* config options here */
  // Cloudflare Workers cần bản `workerd` của pg-cloudflare; không khai báo thì build chỉ chép bản rỗng.
  outputFileTracingIncludes: { "/*": ["./node_modules/pg-cloudflare/**"] },
  // Không bật cacheComponents: trên Cloudflare Workers nó làm Worker treo (lỗi 1101). OpenNext chưa hỗ trợ đầy đủ,
  // xem https://github.com/opennextjs/opennextjs-cloudflare/pull/1318.
  // Mặc định nằm góc trái dưới, đè lên nút mở rộng sidebar.
  devIndicators: { position: "bottom-right" },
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
