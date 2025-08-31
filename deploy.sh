#!/bin/bash

# CivilDoc AI 快速部署脚本
# 支持多种部署平台：Vercel, Netlify, Docker

set -e

echo "🚀 CivilDoc AI 部署脚本"
echo "================================"

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 函数：打印彩色消息
print_message() {
    echo -e "${2}${1}${NC}"
}

# 函数：检查命令是否存在
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# 函数：安装依赖
install_dependencies() {
    print_message "📦 安装项目依赖..." $BLUE
    
    if [ -f "package.json" ]; then
        if command_exists npm; then
            npm install
        elif command_exists yarn; then
            yarn install
        else
            print_message "❌ 未找到 npm 或 yarn" $RED
            exit 1
        fi
    fi
    
    if [ -f "requirements.txt" ]; then
        if command_exists pip; then
            pip install -r requirements.txt
        elif command_exists pip3; then
            pip3 install -r requirements.txt
        else
            print_message "⚠️  未找到 pip，跳过 Python 依赖安装" $YELLOW
        fi
    fi
    
    print_message "✅ 依赖安装完成" $GREEN
}

# 函数：构建项目
build_project() {
    print_message "🔨 构建项目..." $BLUE
    
    if [ -f "package.json" ]; then
        npm run build
    fi
    
    print_message "✅ 项目构建完成" $GREEN
}

# 函数：Vercel 部署
deploy_vercel() {
    print_message "🌍 部署到 Vercel..." $BLUE
    
    if ! command_exists vercel; then
        print_message "📦 安装 Vercel CLI..." $BLUE
        npm install -g vercel
    fi
    
    # 登录检查
    if ! vercel whoami >/dev/null 2>&1; then
        print_message "🔑 请登录 Vercel..." $YELLOW
        vercel login
    fi
    
    # 设置环境变量
    vercel env add UPLOAD_MAX_SIZE production <<< "52428800"
    vercel env add WEBSOCKET_PORT production <<< "3001"
    vercel env add NODE_ENV production <<< "production"
    
    # 部署
    vercel --prod
    
    print_message "✅ Vercel 部署完成！" $GREEN
    print_message "🌐 访问您的应用：$(vercel --scope $(vercel whoami) ls | grep civildoc | awk '{print $2}')" $BLUE
}

# 函数：Netlify 部署
deploy_netlify() {
    print_message "🌐 部署到 Netlify..." $BLUE
    
    if ! command_exists netlify; then
        print_message "📦 安装 Netlify CLI..." $BLUE
        npm install -g netlify-cli
    fi
    
    # 登录检查
    if ! netlify status >/dev/null 2>&1; then
        print_message "🔑 请登录 Netlify..." $YELLOW
        netlify login
    fi
    
    # 初始化（如果需要）
    if [ ! -f ".netlify/state.json" ]; then
        netlify init
    fi
    
    # 设置环境变量
    netlify env:set UPLOAD_MAX_SIZE 52428800
    netlify env:set NODE_ENV production
    
    # 部署
    netlify deploy --prod --dir=public
    
    print_message "✅ Netlify 部署完成！" $GREEN
}

# 函数：Docker 部署
deploy_docker() {
    print_message "🐳 Docker 部署..." $BLUE
    
    if ! command_exists docker; then
        print_message "❌ 请先安装 Docker" $RED
        exit 1
    fi
    
    # 构建镜像
    print_message "🔨 构建 Docker 镜像..." $BLUE
    docker build -t civildoc-ai:latest .
    
    # 停止现有容器（如果存在）
    if docker ps -a | grep -q civildoc-ai-app; then
        print_message "🛑 停止现有容器..." $YELLOW
        docker stop civildoc-ai-app || true
        docker rm civildoc-ai-app || true
    fi
    
    # 运行容器
    print_message "🚀 启动 Docker 容器..." $BLUE
    docker run -d \
        --name civildoc-ai-app \
        -p 3000:3000 \
        -p 3001:3001 \
        -e UPLOAD_MAX_SIZE=52428800 \
        -e WEBSOCKET_PORT=3001 \
        -e NODE_ENV=production \
        -v civildoc_uploads:/app/uploads \
        -v civildoc_logs:/app/logs \
        civildoc-ai:latest
    
    # 等待启动
    sleep 5
    
    # 健康检查
    if curl -f http://localhost:3000/api/health >/dev/null 2>&1; then
        print_message "✅ Docker 部署成功！" $GREEN
        print_message "🌐 应用运行在: http://localhost:3000" $BLUE
    else
        print_message "❌ Docker 部署可能有问题，请检查日志" $RED
        docker logs civildoc-ai-app
    fi
}

# 函数：Docker Compose 部署
deploy_docker_compose() {
    print_message "🐳 Docker Compose 部署..." $BLUE
    
    if ! command_exists docker-compose; then
        print_message "❌ 请先安装 Docker Compose" $RED
        exit 1
    fi
    
    # 停止现有服务
    docker-compose down || true
    
    # 构建并启动服务
    docker-compose up --build -d
    
    # 等待启动
    sleep 10
    
    # 健康检查
    if curl -f http://localhost:3000/api/health >/dev/null 2>&1; then
        print_message "✅ Docker Compose 部署成功！" $GREEN
        print_message "🌐 Next.js 应用: http://localhost:3000" $BLUE
        print_message "📊 Streamlit 应用: http://localhost:8501" $BLUE
    else
        print_message "❌ 部署可能有问题，请检查日志" $RED
        docker-compose logs
    fi
}

# 函数：本地开发环境
setup_local_dev() {
    print_message "💻 设置本地开发环境..." $BLUE
    
    install_dependencies
    
    # 创建必要的目录
    mkdir -p uploads secure-uploads quarantine logs
    
    print_message "✅ 本地开发环境准备完成！" $GREEN
    print_message "🚀 运行以下命令启动开发服务器：" $BLUE
    print_message "   npm run dev              # Next.js 开发服务器" $NC
    print_message "   npm run streamlit        # Streamlit 应用" $NC
}

# 函数：显示帮助
show_help() {
    echo ""
    echo "CivilDoc AI 部署脚本"
    echo ""
    echo "用法: $0 [选项]"
    echo ""
    echo "选项:"
    echo "  vercel              部署到 Vercel"
    echo "  netlify             部署到 Netlify"
    echo "  docker              使用 Docker 部署"
    echo "  docker-compose      使用 Docker Compose 部署"
    echo "  local               设置本地开发环境"
    echo "  build               仅构建项目"
    echo "  help                显示此帮助信息"
    echo ""
    echo "示例:"
    echo "  $0 vercel           # 部署到 Vercel"
    echo "  $0 docker           # Docker 部署"
    echo "  $0 local            # 本地开发环境"
    echo ""
}

# 主逻辑
main() {
    case "$1" in
        "vercel")
            install_dependencies
            build_project
            deploy_vercel
            ;;
        "netlify")
            install_dependencies
            deploy_netlify
            ;;
        "docker")
            deploy_docker
            ;;
        "docker-compose")
            deploy_docker_compose
            ;;
        "local")
            setup_local_dev
            ;;
        "build")
            install_dependencies
            build_project
            ;;
        "help"|"--help"|"-h")
            show_help
            ;;
        "")
            print_message "请选择部署方式：" $YELLOW
            echo "1) Vercel (推荐)"
            echo "2) Netlify"
            echo "3) Docker"
            echo "4) Docker Compose"
            echo "5) 本地开发环境"
            echo "6) 退出"
            
            read -p "请输入选项 (1-6): " choice
            
            case $choice in
                1) main "vercel" ;;
                2) main "netlify" ;;
                3) main "docker" ;;
                4) main "docker-compose" ;;
                5) main "local" ;;
                6) exit 0 ;;
                *) print_message "无效选项" $RED; exit 1 ;;
            esac
            ;;
        *)
            print_message "未知选项: $1" $RED
            show_help
            exit 1
            ;;
    esac
}

# 检查是否在项目根目录
if [ ! -f "package.json" ]; then
    print_message "❌ 请在项目根目录运行此脚本" $RED
    exit 1
fi

# 运行主函数
main "$1"
