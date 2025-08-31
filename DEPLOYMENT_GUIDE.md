# 🚀 CivilDoc AI 部署指南

## 📋 目录
- [部署概览](#部署概览)
- [Vercel 部署（推荐）](#vercel-部署推荐)
- [Netlify 部署](#netlify-部署)
- [Streamlit Cloud 部署](#streamlit-cloud-部署)
- [Docker 部署](#docker-部署)
- [环境变量配置](#环境变量配置)
- [故障排除](#故障排除)

## 🌟 部署概览

CivilDoc AI 项目包含两个主要组件：
1. **Next.js 应用**：主要的前端界面和API端点
2. **Streamlit 应用**：数据分析和文档管理界面

### 支持的部署平台
- ✅ **Vercel** - 推荐用于Next.js应用
- ✅ **Netlify** - 静态文件托管
- ✅ **Streamlit Cloud** - Streamlit应用专用
- ✅ **Docker** - 完整容器化解决方案

## 🔥 Vercel 部署（推荐）

### 前提条件
- GitHub 账户
- Vercel 账户（免费）

### 快速部署步骤

#### 1. 一键部署
[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/yuxuan980925/civildoc-ai1)

#### 2. 手动部署

```bash
# 1. 安装 Vercel CLI
npm i -g vercel

# 2. 克隆仓库
git clone https://github.com/yuxuan980925/civildoc-ai1.git
cd civildoc-ai1

# 3. 安装依赖
npm install

# 4. 登录 Vercel
vercel login

# 5. 部署
vercel --prod
```

#### 3. 环境变量配置

在 Vercel 仪表板中配置以下环境变量：

```bash
UPLOAD_MAX_SIZE=52428800
WEBSOCKET_PORT=3001
NODE_ENV=production
```

#### 4. 域名配置

部署完成后，Vercel 会提供：
- 默认域名：`https://civildoc-ai-xxx.vercel.app`
- 自定义域名：在设置中添加

### Vercel 特性
- ✅ 自动 HTTPS
- ✅ 全球 CDN
- ✅ 自动缩放
- ✅ API 路由支持
- ✅ 文件上传支持（50MB）

## 🌐 Netlify 部署

### 快速部署

#### 1. 一键部署
[![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start/deploy?repository=https://github.com/yuxuan980925/civildoc-ai1)

#### 2. 手动部署

```bash
# 1. 安装 Netlify CLI
npm install -g netlify-cli

# 2. 克隆仓库
git clone https://github.com/yuxuan980925/civildoc-ai1.git
cd civildoc-ai1

# 3. 登录 Netlify
netlify login

# 4. 初始化部署
netlify init

# 5. 部署
netlify deploy --prod
```

#### 3. 构建设置

在 Netlify 仪表板中配置：

```bash
# 构建命令
npm run build

# 发布目录
public

# 环境变量
UPLOAD_MAX_SIZE=52428800
NODE_ENV=production
```

### Netlify 特性
- ✅ 静态文件托管
- ✅ 表单处理
- ✅ 重定向规则
- ✅ 分支预览
- ❌ 服务器端API（仅静态）

## 📊 Streamlit Cloud 部署

### 步骤

1. **访问 Streamlit Cloud**
   - 前往 [share.streamlit.io](https://share.streamlit.io)
   - 使用 GitHub 账户登录

2. **部署应用**
   ```
   Repository: yuxuan980925/civildoc-ai1
   Branch: main
   Main file path: streamlit_app.py
   ```

3. **配置 Secrets**
   在 Streamlit Cloud 设置中添加：
   ```toml
   [secrets]
   UPLOAD_MAX_SIZE = "52428800"
   ```

4. **访问应用**
   - URL: `https://civildoc-ai1.streamlit.app`

### Streamlit 特性
- ✅ 自动重部署
- ✅ 内置认证
- ✅ 秘密管理
- ✅ 资源监控

## 🐳 Docker 部署

### Dockerfile

```dockerfile
# 创建多阶段构建 Dockerfile
FROM node:18-alpine AS base

# 安装依赖
FROM base AS deps
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production

# 构建阶段
FROM base AS builder
WORKDIR /app
COPY . .
COPY --from=deps /app/node_modules ./node_modules
RUN npm run build

# 生产阶段
FROM base AS runner
WORKDIR /app

ENV NODE_ENV production

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

EXPOSE 3000

ENV PORT 3000

CMD ["node", "server.js"]
```

### Docker Compose

```yaml
version: '3.8'
services:
  civildoc-ai:
    build: .
    ports:
      - "3000:3000"
      - "3001:3001"
    environment:
      - UPLOAD_MAX_SIZE=52428800
      - WEBSOCKET_PORT=3001
      - NODE_ENV=production
    volumes:
      - ./uploads:/app/uploads
      - ./logs:/app/logs
```

### 部署命令

```bash
# 构建镜像
docker build -t civildoc-ai .

# 运行容器
docker run -p 3000:3000 -p 3001:3001 civildoc-ai

# 使用 Docker Compose
docker-compose up -d
```

## ⚙️ 环境变量配置

### 必需的环境变量

| 变量名 | 描述 | 默认值 | 示例 |
|--------|------|--------|------|
| `UPLOAD_MAX_SIZE` | 文件上传大小限制（字节） | `52428800` | `52428800` (50MB) |
| `WEBSOCKET_PORT` | WebSocket 服务端口 | `3001` | `3001` |
| `NODE_ENV` | 运行环境 | `development` | `production` |

### 可选的环境变量

| 变量名 | 描述 | 默认值 |
|--------|------|--------|
| `RATE_LIMIT_WINDOW` | 速率限制窗口（毫秒） | `900000` |
| `RATE_LIMIT_MAX_REQUESTS` | 最大请求数 | `20` |
| `LOG_LEVEL` | 日志级别 | `info` |

## 🔧 故障排除

### 常见问题

#### 1. 文件上传失败
```bash
# 检查文件大小限制
curl -X POST -F "file=@test.pdf" https://your-domain.com/api/upload

# 解决方案：
# - 确认 UPLOAD_MAX_SIZE 环境变量
# - 检查网络连接
# - 验证文件类型支持
```

#### 2. WebSocket 连接失败
```javascript
// 检查 WebSocket 连接
const ws = new WebSocket('wss://your-domain.com:3001');
ws.onerror = (error) => console.error('WebSocket error:', error);

// 解决方案：
// - 确认 WEBSOCKET_PORT 配置
// - 检查防火墙设置
// - 验证 WSS 支持
```

#### 3. API 路由 404 错误
```bash
# 检查 API 路由
curl https://your-domain.com/api/documents

# 解决方案：
# - 确认 pages/api 目录结构
# - 检查 Next.js 配置
# - 验证部署日志
```

### 调试技巧

#### 1. 查看部署日志
```bash
# Vercel
vercel logs

# Netlify
netlify logs

# Docker
docker logs container-name
```

#### 2. 本地测试
```bash
# 开发模式
npm run dev

# 生产构建测试
npm run build
npm start
```

#### 3. 健康检查
```bash
# 检查应用状态
curl https://your-domain.com/api/health

# 检查文件上传
curl -X POST -F "file=@test.pdf" https://your-domain.com/api/upload
```

## 📈 性能优化

### 1. CDN 配置
```javascript
// next.config.js
module.exports = {
  assetPrefix: process.env.CDN_URL,
  images: {
    domains: ['cdn.example.com']
  }
}
```

### 2. 缓存策略
```javascript
// 静态资源缓存
export async function headers() {
  return [
    {
      source: '/static/(.*)',
      headers: [
        {
          key: 'Cache-Control',
          value: 'public, max-age=31536000, immutable'
        }
      ]
    }
  ]
}
```

### 3. 数据库连接池
```javascript
// 生产环境数据库配置
const dbConfig = {
  connectionLimit: 10,
  acquireTimeout: 60000,
  timeout: 60000
}
```

## 🔐 安全配置

### 1. HTTPS 重定向
```javascript
// 强制 HTTPS
if (process.env.NODE_ENV === 'production' && !req.secure) {
  return res.redirect(301, `https://${req.headers.host}${req.url}`)
}
```

### 2. 安全头设置
```javascript
// 安全头配置
const securityHeaders = [
  {
    key: 'X-Frame-Options',
    value: 'DENY'
  },
  {
    key: 'Content-Security-Policy',
    value: "default-src 'self'"
  }
]
```

### 3. 文件上传安全
```javascript
// 文件类型验证
const allowedTypes = ['image/*', 'application/pdf']
const maxSize = 50 * 1024 * 1024 // 50MB
```

## 📞 支持

如果遇到部署问题，请：

1. 查看 [GitHub Issues](https://github.com/yuxuan980925/civildoc-ai1/issues)
2. 检查部署平台的状态页面
3. 参考本文档的故障排除部分
4. 联系技术支持

---

## 🎉 部署成功！

恭喜！您的 CivilDoc AI 应用已成功部署。现在您可以：

- 🌐 访问主页面
- 📤 测试文件上传功能
- 🤖 体验 AI 助手功能
- 📊 使用 Streamlit 数据分析

**记住**：定期更新代码并监控应用性能！
