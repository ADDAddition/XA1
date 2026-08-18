import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  async redirects() {
    return [
      { source: "/app.html", destination: "/app", permanent: true },
      { source: "/affiliate.html", destination: "/affiliate", permanent: true },
      { source: "/faq.html", destination: "/faq", permanent: true },
      { source: "/legal.html", destination: "/legal", permanent: true },
      { source: "/contact.html", destination: "/contact", permanent: true },
      { source: "/index.html", destination: "/", permanent: true },
    ];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};

export default nextConfig;
