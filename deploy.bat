@echo off
setlocal enabledelayedexpansion

:: CivilDoc AI Windows 部署脚本
:: 支持多种部署平台：Vercel, Netlify, Docker

echo.
echo 🚀 CivilDoc AI 部署脚本 (Windows)
echo ================================
echo.

:: 函数：检查命令是否存在
:check_command
where %1 >nul 2>&1
exit /b %errorlevel%

:: 函数：安装依赖
:install_dependencies
echo 📦 安装项目依赖...

if exist package.json (
    call :check_command npm
    if !errorlevel! == 0 (
        npm install
    ) else (
        call :check_command yarn
        if !errorlevel! == 0 (
            yarn install
        ) else (
            echo ❌ 未找到 npm 或 yarn
            exit /b 1
        )
    )
)

if exist requirements.txt (
    call :check_command pip
    if !errorlevel! == 0 (
        pip install -r requirements.txt
    ) else (
        call :check_command pip3
        if !errorlevel! == 0 (
            pip3 install -r requirements.txt
        ) else (
            echo ⚠️  未找到 pip，跳过 Python 依赖安装
        )
    )
)

echo ✅ 依赖安装完成
exit /b 0

:: 函数：构建项目
:build_project
echo 🔨 构建项目...

if exist package.json (
    npm run build
)

echo ✅ 项目构建完成
exit /b 0

:: 函数：Vercel 部署
:deploy_vercel
echo 🌍 部署到 Vercel...

call :check_command vercel
if !errorlevel! neq 0 (
    echo 📦 安装 Vercel CLI...
    npm install -g vercel
)

:: 检查登录状态
vercel whoami >nul 2>&1
if !errorlevel! neq 0 (
    echo 🔑 请登录 Vercel...
    vercel login
)

:: 设置环境变量
echo 52428800 | vercel env add UPLOAD_MAX_SIZE production
echo 3001 | vercel env add WEBSOCKET_PORT production  
echo production | vercel env add NODE_ENV production

:: 部署
vercel --prod

echo ✅ Vercel 部署完成！
exit /b 0

:: 函数：Netlify 部署
:deploy_netlify
echo 🌐 部署到 Netlify...

call :check_command netlify
if !errorlevel! neq 0 (
    echo 📦 安装 Netlify CLI...
    npm install -g netlify-cli
)

:: 检查登录状态
netlify status >nul 2>&1
if !errorlevel! neq 0 (
    echo 🔑 请登录 Netlify...
    netlify login
)

:: 初始化（如果需要）
if not exist .netlify\state.json (
    netlify init
)

:: 设置环境变量
netlify env:set UPLOAD_MAX_SIZE 52428800
netlify env:set NODE_ENV production

:: 部署
netlify deploy --prod --dir=public

echo ✅ Netlify 部署完成！
exit /b 0

:: 函数：Docker 部署
:deploy_docker
echo 🐳 Docker 部署...

call :check_command docker
if !errorlevel! neq 0 (
    echo ❌ 请先安装 Docker
    exit /b 1
)

:: 构建镜像
echo 🔨 构建 Docker 镜像...
docker build -t civildoc-ai:latest .

:: 停止现有容器（如果存在）
docker ps -a | findstr civildoc-ai-app >nul 2>&1
if !errorlevel! == 0 (
    echo 🛑 停止现有容器...
    docker stop civildoc-ai-app >nul 2>&1
    docker rm civildoc-ai-app >nul 2>&1
)

:: 运行容器
echo 🚀 启动 Docker 容器...
docker run -d ^
    --name civildoc-ai-app ^
    -p 3000:3000 ^
    -p 3001:3001 ^
    -e UPLOAD_MAX_SIZE=52428800 ^
    -e WEBSOCKET_PORT=3001 ^
    -e NODE_ENV=production ^
    -v civildoc_uploads:/app/uploads ^
    -v civildoc_logs:/app/logs ^
    civildoc-ai:latest

:: 等待启动
timeout /t 5 /nobreak >nul

:: 健康检查
curl -f http://localhost:3000/api/health >nul 2>&1
if !errorlevel! == 0 (
    echo ✅ Docker 部署成功！
    echo 🌐 应用运行在: http://localhost:3000
) else (
    echo ❌ Docker 部署可能有问题，请检查日志
    docker logs civildoc-ai-app
)
exit /b 0

:: 函数：Docker Compose 部署
:deploy_docker_compose
echo 🐳 Docker Compose 部署...

call :check_command docker-compose
if !errorlevel! neq 0 (
    echo ❌ 请先安装 Docker Compose
    exit /b 1
)

:: 停止现有服务
docker-compose down >nul 2>&1

:: 构建并启动服务
docker-compose up --build -d

:: 等待启动
timeout /t 10 /nobreak >nul

:: 健康检查
curl -f http://localhost:3000/api/health >nul 2>&1
if !errorlevel! == 0 (
    echo ✅ Docker Compose 部署成功！
    echo 🌐 Next.js 应用: http://localhost:3000
    echo 📊 Streamlit 应用: http://localhost:8501
) else (
    echo ❌ 部署可能有问题，请检查日志
    docker-compose logs
)
exit /b 0

:: 函数：本地开发环境
:setup_local_dev
echo 💻 设置本地开发环境...

call :install_dependencies

:: 创建必要的目录
if not exist uploads mkdir uploads
if not exist secure-uploads mkdir secure-uploads
if not exist quarantine mkdir quarantine
if not exist logs mkdir logs

echo ✅ 本地开发环境准备完成！
echo 🚀 运行以下命令启动开发服务器：
echo    npm run dev              # Next.js 开发服务器
echo    npm run streamlit        # Streamlit 应用
exit /b 0

:: 函数：显示帮助
:show_help
echo.
echo CivilDoc AI 部署脚本 (Windows)
echo.
echo 用法: %0 [选项]
echo.
echo 选项:
echo   vercel              部署到 Vercel
echo   netlify             部署到 Netlify  
echo   docker              使用 Docker 部署
echo   docker-compose      使用 Docker Compose 部署
echo   local               设置本地开发环境
echo   build               仅构建项目
echo   help                显示此帮助信息
echo.
echo 示例:
echo   %0 vercel           # 部署到 Vercel
echo   %0 docker           # Docker 部署
echo   %0 local            # 本地开发环境
echo.
exit /b 0

:: 主逻辑
if "%1"=="" goto interactive
if "%1"=="vercel" goto vercel_deploy
if "%1"=="netlify" goto netlify_deploy
if "%1"=="docker" goto docker_deploy
if "%1"=="docker-compose" goto docker_compose_deploy
if "%1"=="local" goto local_setup
if "%1"=="build" goto build_only
if "%1"=="help" goto show_help
if "%1"=="--help" goto show_help
if "%1"=="-h" goto show_help

echo ❌ 未知选项: %1
call :show_help
exit /b 1

:interactive
echo 请选择部署方式：
echo 1) Vercel (推荐)
echo 2) Netlify
echo 3) Docker
echo 4) Docker Compose
echo 5) 本地开发环境
echo 6) 退出
echo.
set /p choice="请输入选项 (1-6): "

if "%choice%"=="1" goto vercel_deploy
if "%choice%"=="2" goto netlify_deploy
if "%choice%"=="3" goto docker_deploy
if "%choice%"=="4" goto docker_compose_deploy
if "%choice%"=="5" goto local_setup
if "%choice%"=="6" exit /b 0

echo ❌ 无效选项
exit /b 1

:vercel_deploy
call :install_dependencies
call :build_project
call :deploy_vercel
exit /b 0

:netlify_deploy
call :install_dependencies
call :deploy_netlify
exit /b 0

:docker_deploy
call :deploy_docker
exit /b 0

:docker_compose_deploy
call :deploy_docker_compose
exit /b 0

:local_setup
call :setup_local_dev
exit /b 0

:build_only
call :install_dependencies
call :build_project
exit /b 0

:: 检查是否在项目根目录
if not exist package.json (
    echo ❌ 请在项目根目录运行此脚本
    exit /b 1
)
