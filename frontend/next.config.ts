import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  images: {
    formats: ["image/avif", "image/webp"],
  },
  async rewrites() {
    return [
      {
        source: "/favicon.ico",
        destination: "/brand/nsu-logo.png",
      },
      {
        source: "/api/backend/:path*",
        destination: `${(process.env.NEXT_PUBLIC_API_URL || (process.env.VERCEL ? "https://nsu-chatbot-a2by.onrender.com" : "http://localhost:8000")).replace(/\/+$/, "")}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
