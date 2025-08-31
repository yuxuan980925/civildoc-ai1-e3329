# 🚀 CivilDoc AI 一键部署

## 🎯 快速部署链接

### 🌟 推荐部署方式

#### 1. Vercel 部署（推荐）
[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/yuxuan980925/civildoc-ai1&project-name=civildoc-ai&repository-name=civildoc-ai&env=UPLOAD_MAX_SIZE,WEBSOCKET_PORT&envDescription=Environment%20variables%20for%20file%20upload%20and%20WebSocket&envLink=https://github.com/yuxuan980925/civildoc-ai1#environment-variables)

**特点：**
- ✅ 最佳性能和稳定性
- ✅ 自动HTTPS和CDN
- ✅ 支持API端点和文件上传
- ✅ 全球分布式部署

#### 2. Netlify 部署
[![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start/deploy?repository=https://github.com/yuxuan980925/civildoc-ai1)

**特点：**
- ✅ 静态文件托管
- ✅ 表单处理支持
- ✅ 分支预览功能
- ❌ 不支持服务器端API

#### 3. Streamlit Cloud 部署
[![Open in Streamlit](https://static.streamlit.io/badges/streamlit_badge_black_white.svg)](https://share.streamlit.io/new?repo=yuxuan980925/civildoc-ai1&branch=main&mainModule=streamlit_app.py)

**特点：**
- ✅ 专为Streamlit优化
- ✅ 自动重部署
- ✅ 内置认证系统
- ✅ 免费使用

## 🛠️ 手动部署选项

### 方式一：使用部署脚本

#### Linux/Mac:
```bash
git clone https://github.com/yuxuan980925/civildoc-ai1.git
cd civildoc-ai1
./deploy.sh vercel  # 或 netlify, docker
```

#### Windows:
```cmd
git clone https://github.com/yuxuan980925/civildoc-ai1.git
cd civildoc-ai1
deploy.bat vercel  # 或 netlify, docker
```

### 方式二：命令行部署

#### Vercel CLI:
```bash
npm i -g vercel
git clone https://github.com/yuxuan980925/civildoc-ai1.git
cd civildoc-ai1
npm install
vercel --prod
```

#### Netlify CLI:
```bash
npm i -g netlify-cli
git clone https://github.com/yuxuan980925/civildoc-ai1.git
cd civildoc-ai1
netlify deploy --prod --dir=public
```

#### Docker:
```bash
git clone https://github.com/yuxuan980925/civildoc-ai1.git
cd civildoc-ai1
docker build -t civildoc-ai .
docker run -p 3000:3000 -p 3001:3001 civildoc-ai
```

## ⚙️ 环境变量配置

### 必需的环境变量：

| 变量名 | 默认值 | 描述 |
|--------|--------|------|
| `UPLOAD_MAX_SIZE` | `52428800` | 文件上传大小限制（50MB） |
| `WEBSOCKET_PORT` | `3001` | WebSocket服务端口 |
| `NODE_ENV` | `production` | 运行环境 |

### 在部署平台设置：

#### Vercel:
1. 进入项目设置 → Environment Variables
2. 添加上述环境变量

#### Netlify:
1. 进入项目设置 → Environment variables
2. 添加上述环境变量

#### Streamlit Cloud:
1. 进入应用设置 → Secrets
2. 添加secrets.toml格式的配置

## 🌐 部署后访问

### 主要URL结构：
- **主页**: `/`
- **演示页面**: `/demo`
- **合伙人展示**: `/partner`
- **文件上传API**: `/api/upload`
- **健康检查**: `/api/health`

### 功能验证：
1. 访问主页确认部署成功
2. 测试演示页面功能
3. 验证文件上传功能
4. 检查API端点响应

## 🔧 故障排除

### 常见问题及解决方案：

#### 1. 部署失败
```bash
# 检查部署日志
vercel logs  # Vercel
netlify logs  # Netlify

# 本地测试
npm run build
npm start
```

#### 2. 文件上传不工作
- 确认环境变量设置正确
- 检查文件大小是否超限
- 验证网络连接

#### 3. API端点404
- 确认pages/api目录结构
- 检查Next.js配置
- 验证TypeScript编译

## 📊 性能监控

### 部署后检查项目：

#### 1. 健康检查
```bash
curl https://your-domain.com/api/health
```

#### 2. 性能测试
```bash
# 文件上传测试
curl -X POST -F "file=@test.pdf" https://your-domain.com/api/upload

# 页面加载测试
curl -w "%{time_total}" https://your-domain.com/
```

#### 3. 功能验证
- ✅ 页面正常加载
- ✅ 文件上传功能
- ✅ WebSocket连接
- ✅ API响应正常

## 🚀 高级部署选项

### 1. 自定义域名
- **Vercel**: 项目设置 → Domains
- **Netlify**: 项目设置 → Domain management

### 2. HTTPS配置
- **Vercel**: 自动配置
- **Netlify**: 自动配置
- **Docker**: 需要反向代理(Nginx)

### 3. CDN优化
- **Vercel**: 内置全球CDN
- **Netlify**: 内置CDN
- **Docker**: 可配置Cloudflare

## 📞 获取帮助

如果遇到部署问题：

1. 📚 查看[完整部署指南](./DEPLOYMENT_GUIDE.md)
2. 🐛 检查[GitHub Issues](https://github.com/yuxuan980925/civildoc-ai1/issues)
3. 📖 参考各平台官方文档
4. 💬 在GitHub创建新Issue

---

## 🎉 部署成功！

部署完成后，您的CivilDoc AI应用将具备：

- 🌐 **全功能Web界面**
- 📤 **安全文件上传**
- 🤖 **AI助手功能**
- 📊 **实时进度追踪**
- 🔒 **企业级安全**

立即开始使用您的AI文档助手！
