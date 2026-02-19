import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  serverExternalPackages: ["iyzipay"],
  webpack: (config, { isServer }) => {
    if (isServer) {
      config.externals = Array.isArray(config.externals) ? config.externals : config.externals ? [config.externals] : [];
      if (!config.externals.includes("iyzipay")) {
        config.externals.push("iyzipay");
      }
    }
    return config;
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**", // Tüm domainlere izin ver
      },
      {
        protocol: "http",
        hostname: "books.google.com", // Google Books HTTP resimlerine izin ver
      },
      {
        protocol: "https",
        hostname: "books.google.com", // Google Books HTTPS resimlerine izin ver
      },
    ],
  },
};

module.exports = nextConfig;
