const isProd = process.env.NODE_ENV === "production"
import { createRequire } from "module"
const require = createRequire(import.meta.url)
let nextVersion = "0.0.0"
try {
  nextVersion = require("next/package.json").version
} catch {}
const includeSwcMinify = (() => {
  const major = Number((nextVersion.split(".")[0]) || "0")
  return major > 0 && major < 15
})()

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  ...(includeSwcMinify ? { swcMinify: true } : {}),
  compress: true,
  poweredByHeader: false,
  output: "standalone",
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  experimental: {
    optimizePackageImports: ["lucide-react", "date-fns"],
    typedRoutes: true,
  },
  compiler: {
    removeConsole: isProd ? { exclude: ["error", "warn"] } : false,
  },
  images: {
    formats: ["image/avif", "image/webp"],
  },
  async headers() {
    return [
      {
        source: "/:all*(svg|jpg|jpeg|png|gif|ico|webp|avif)",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      {
        source: "/fonts/(.*)",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
    ]
  },
  async rewrites() {
    return [
      {
        source: "/bmdc/:path*",
        destination: "http://127.0.0.1:8000/:path*",
      },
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
