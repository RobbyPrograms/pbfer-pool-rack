/** @type {import('next').NextConfig} */
const nextConfig = {
  // Allow verification builds without overwriting the running local preview.
  distDir: process.env.NEXT_BUILD_DIR || ".next",
  reactStrictMode: true,
  transpilePackages: ["three", "@react-three/fiber", "@react-three/drei"],
};

export default nextConfig;
