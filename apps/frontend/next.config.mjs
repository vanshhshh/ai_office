/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  async generateBuildId() {
    return null;
  }
};

export default nextConfig;
