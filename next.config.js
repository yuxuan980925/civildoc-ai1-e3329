/** @type {import('next').NextConfig} */
const nextConfig = {
  // Static file serving - use trailingSlash for better compatibility
  trailingSlash: false,
  
  // Security headers
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-Frame-Options',
            value: 'DENY'
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff'
          },
          {
            key: 'X-XSS-Protection',
            value: '1; mode=block'
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin'
          }
        ]
      }
    ]
  },
  
  // Environment variables
  env: {
    UPLOAD_MAX_SIZE: process.env.UPLOAD_MAX_SIZE || '52428800',
    WEBSOCKET_PORT: process.env.WEBSOCKET_PORT || '3001',
    NODE_ENV: process.env.NODE_ENV || 'production'
  },
  
  // Webpack configuration for file uploads
  webpack: (config, { isServer }) => {
    if (isServer) {
      config.externals.push({
        'utf-8-validate': 'commonjs utf-8-validate',
        'bufferutil': 'commonjs bufferutil',
      })
    }
    return config
  }
}

module.exports = nextConfig
