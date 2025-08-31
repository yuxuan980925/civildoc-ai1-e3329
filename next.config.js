/** @type {import('next').NextConfig} */
const nextConfig = {
  // Enable experimental features for file uploads
  experimental: {
    serverComponentsExternalPackages: ['multer']
  },
  
  // API configuration
  api: {
    bodyParser: {
      sizeLimit: '50mb',
    },
    responseLimit: '50mb',
  },
  
  // Static file serving
  async rewrites() {
    return [
      {
        source: '/',
        destination: '/public/index.html'
      },
      {
        source: '/demo',
        destination: '/public/demo.html'
      },
      {
        source: '/partner',
        destination: '/public/partner-demo.html'
      },
      {
        source: '/partner-demo',
        destination: '/public/partner-demo.html'
      },
      {
        source: '/deploy',
        destination: '/public/deploy.html'
      }
    ]
  },
  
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
    UPLOAD_MAX_SIZE: '52428800', // 50MB
    WEBSOCKET_PORT: '3001',
    NODE_ENV: process.env.NODE_ENV || 'production'
  },
  
  // Build configuration
  output: 'standalone',
  
  // Image optimization
  images: {
    unoptimized: true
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
