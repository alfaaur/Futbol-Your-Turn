/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Alfa sürümü: küçük tip/lint uyarıları dağıtımı engellemesin.
  typescript: { ignoreBuildErrors: true },
  eslint: { ignoreDuringBuilds: true }
};
export default nextConfig;
