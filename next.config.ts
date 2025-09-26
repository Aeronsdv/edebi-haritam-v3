/** @type {import('next').NextConfig} */
const nextConfig = {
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
