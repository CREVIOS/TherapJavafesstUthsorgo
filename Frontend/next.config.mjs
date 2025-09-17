/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  async rewrites() {
    return [
      {
        source: "/api/v1/:path*",
        destination: "http://localhost:8081/api/v1/:path*",
      },
    ]
  },
  webpack: (config, { isServer }) => {
    // Avoid bundling native 'canvas' in the browser and during SSR resolution
    config.resolve = config.resolve || {}
    config.resolve.alias = {
      ...(config.resolve.alias || {}),
      canvas: false,
    }
    if (!isServer) {
      config.resolve.fallback = {
        ...(config.resolve.fallback || {}),
        canvas: false,
        fs: false,
        path: false,
        crypto: false,
        stream: false,
      }
    } else {
      // Prevent Next from attempting to resolve native bindings server-side
      config.externals = config.externals || []
      config.externals.push('canvas')
    }
    return config
  },
}

export default nextConfig
