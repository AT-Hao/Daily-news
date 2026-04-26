#!/bin/bash

# Daily News App - Docker 一键部署脚本
# 用法: ./deploy.sh [install|start|stop|restart|update|logs|backup]

set -e

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 项目目录
PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"

# 打印带颜色的信息
print_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# 检查 Docker 是否安装
check_docker() {
    if ! command -v docker &> /dev/null; then
        print_error "Docker 未安装，请先安装 Docker"
        echo "安装命令: curl -fsSL https://get.docker.com | sh"
        exit 1
    fi

    if ! command -v docker-compose &> /dev/null; then
        print_error "Docker Compose 未安装，请先安装 Docker Compose"
        exit 1
    fi

    print_success "Docker 和 Docker Compose 已安装"
}

# 安装 Docker 和 Docker Compose
install_docker() {
    print_info "正在安装 Docker..."
    
    if command -v docker &> /dev/null; then
        print_warning "Docker 已安装，跳过安装"
    else
        curl -fsSL https://get.docker.com | sh
        sudo usermod -aG docker $USER
        print_success "Docker 安装完成"
    fi

    if command -v docker-compose &> /dev/null; then
        print_warning "Docker Compose 已安装，跳过安装"
    else
        sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
        sudo chmod +x /usr/local/bin/docker-compose
        print_success "Docker Compose 安装完成"
    fi

    print_warning "请退出并重新登录以应用 Docker 用户组权限"
}

# 初始化环境配置
init_env() {
    if [ ! -f "$PROJECT_DIR/.env" ]; then
        print_info "创建环境配置文件..."
        cp "$PROJECT_DIR/.env.example" "$PROJECT_DIR/.env"
        
        # 生成随机 JWT_SECRET
        JWT_SECRET=$(openssl rand -base64 48 2>/dev/null || head -c 64 /dev/urandom | base64)
        sed -i "s/JWT_SECRET=.*/JWT_SECRET=$JWT_SECRET/" "$PROJECT_DIR/.env"
        
        print_warning "请编辑 .env 文件配置必要参数："
        print_warning "  - NEWSAPI_KEY: 从 https://newsapi.org/ 获取"
        print_warning "  - CLIENT_URL: 你的服务器 IP 或域名"
        print_warning "  - MONGO_PASSWORD: MongoDB 密码（可选）"
        
        read -p "是否现在编辑 .env 文件? (y/n) " -n 1 -r
        echo
        if [[ $REPLY =~ ^[Yy]$ ]]; then
            ${EDITOR:-nano} "$PROJECT_DIR/.env"
        fi
    else
        print_warning ".env 文件已存在，跳过初始化"
    fi
}

# 启动服务
start() {
    print_info "正在启动服务..."
    
    check_docker
    
    cd "$PROJECT_DIR"
    
    # 检查 .env 文件
    if [ ! -f ".env" ]; then
        print_error "未找到 .env 文件，请先运行：./deploy.sh init"
        exit 1
    fi
    
    # 检查 NEWSAPI_KEY 是否已配置
    if grep -q "NEWSAPI_KEY=your-newsapi-key" .env; then
        print_error "NEWSAPI_KEY 未配置！"
        print_error "请编辑 .env 文件，设置你的 NewsAPI 密钥"
        print_error "免费获取：https://newsapi.org/"
        exit 1
    fi
    
    # 构建并启动
    docker-compose up -d --build
    
    # 等待服务启动
    print_info "等待服务启动..."
    sleep 5
    
    # 检查服务状态
    if docker-compose ps | grep -q "Up"; then
        print_success "服务启动成功！"
        echo
        print_info "应用访问地址："
        CLIENT_URL=$(grep CLIENT_URL .env | cut -d= -f2)
        echo "  - 前端页面: ${GREEN}${CLIENT_URL}${NC}"
        echo "  - API 文档: ${GREEN}${CLIENT_URL}/api/health${NC}"
        echo
        print_info "查看日志: ${YELLOW}./deploy.sh logs${NC}"
        print_info "停止服务: ${YELLOW}./deploy.sh stop${NC}"
    else
        print_error "服务启动失败，请查看日志"
        docker-compose logs
        exit 1
    fi
}

# 停止服务
stop() {
    print_info "正在停止服务..."
    cd "$PROJECT_DIR"
    docker-compose down
    print_success "服务已停止"
}

# 重启服务
restart() {
    print_info "正在重启服务..."
    stop
    start
}

# 查看日志
logs() {
    cd "$PROJECT_DIR"
    if [ -z "$2" ]; then
        docker-compose logs -f --tail=100
    else
        docker-compose logs -f --tail=100 "$2"
    fi
}

# 更新应用
update() {
    print_info "正在更新应用..."
    
    cd "$PROJECT_DIR"
    
    # 拉取最新代码（如果是 git 仓库）
    if [ -d ".git" ]; then
        git pull
    fi
    
    # 重建并启动
    docker-compose down
    docker-compose up -d --build
    
    # 清理旧镜像
    docker image prune -f
    
    print_success "应用更新完成"
}

# 备份数据
backup() {
    BACKUP_DIR="/backup/daily-news-$(date +%Y%m%d_%H%M%S)"
    mkdir -p "$BACKUP_DIR"
    
    print_info "正在备份数据到 $BACKUP_DIR..."
    
    cd "$PROJECT_DIR"
    
    # 备份 MongoDB
    docker-compose exec -T mongodb mongodump \
        --uri="mongodb://admin:$(grep MONGO_PASSWORD .env | cut -d= -f2)@localhost:27017/daily-news?authSource=admin" \
        --out=/tmp/backup 2>/dev/null || {
        print_warning "MongoDB 备份失败，尝试使用默认密码..."
        docker-compose exec -T mongodb mongodump \
            --uri="mongodb://admin:password@localhost:27017/daily-news?authSource=admin" \
            --out=/tmp/backup
    }
    
    docker cp news-app-mongodb:/tmp/backup "$BACKUP_DIR/mongodb"
    
    # 备份配置文件
    cp .env "$BACKUP_DIR/"
    
    print_success "备份完成: $BACKUP_DIR"
    
    # 清理旧备份（保留最近 7 天）
    find /backup -name "daily-news-*" -type d -mtime +7 -exec rm -rf {} + 2>/dev/null || true
}

# 显示状态
status() {
    cd "$PROJECT_DIR"
    docker-compose ps
}

# 显示帮助
show_help() {
    echo "Daily News App - Docker 部署脚本"
    echo
    echo "用法: ./deploy.sh [命令]"
    echo
    echo "命令:"
    echo "  install    安装 Docker 和 Docker Compose"
    echo "  init       初始化环境配置"
    echo "  start      启动所有服务"
    echo "  stop       停止所有服务"
    echo "  restart    重启所有服务"
    echo "  update     更新应用（拉取最新代码并重建）"
    echo "  logs       查看日志 [service_name]"
    echo "  status     查看服务状态"
    echo "  backup     备份数据"
    echo "  help       显示帮助信息"
    echo
    echo "示例:"
    echo "  ./deploy.sh start          # 启动服务"
    echo "  ./deploy.sh logs backend   # 查看后端日志"
    echo "  ./deploy.sh update         # 更新应用"
}

# 主函数
main() {
    case "${1:-help}" in
        install)
            install_docker
            ;;
        init)
            init_env
            ;;
        start)
            init_env
            start
            ;;
        stop)
            stop
            ;;
        restart)
            restart
            ;;
        update)
            update
            ;;
        logs)
            logs "$@"
            ;;
        status)
            status
            ;;
        backup)
            backup
            ;;
        help|--help|-h)
            show_help
            ;;
        *)
            print_error "未知命令: $1"
            show_help
            exit 1
            ;;
    esac
}

main "$@"
