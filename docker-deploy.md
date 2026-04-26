# Docker 快速部署指南

## 🚀 一键部署

### 1. 准备环境

确保服务器已安装 Docker 和 Docker Compose：

```bash
# Ubuntu/Debian
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER

# 安装 Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose
```

### 2. 上传代码

```bash
# 将项目上传到服务器（或使用 git clone）
git clone https://github.com/你的用户名/news-app.git /opt/news-app
cd /opt/news-app
```

### 3. 配置环境变量

```bash
# 复制环境变量模板
cp .env.example .env

# 编辑环境变量
nano .env
```

**必须修改的变量：**
```env
# 生成强密码（至少32位）
JWT_SECRET=你的强密码-请使用随机字符串

# NewsAPI 密钥（用于获取新闻，免费申请：https://newsapi.org/）
NEWSAPI_KEY=你的newsapi-key

# 你的服务器 IP 或域名
CLIENT_URL=http://你的服务器IP 或 https://你的域名
```

### 4. 启动服务

```bash
# 构建并启动所有服务
docker-compose up -d --build

# 查看运行状态
docker-compose ps

# 查看日志
docker-compose logs -f
```

### 5. 访问应用

- **前端页面**：http://你的服务器IP
- **后端 API**：http://你的服务器IP/api

---

## 📁 项目结构

```
news-app/
├── backend/              # 后端服务
│   ├── Dockerfile        # 后端 Docker 配置
│   └── ...
├── frontend/             # 前端服务
│   ├── Dockerfile        # 前端 Docker 配置
│   └── ...
├── docker-compose.yml    # Docker Compose 配置
├── .env.example          # 环境变量模板
└── docker-deploy.md      # 本部署文档
```

---

## 🔧 常用命令

```bash
# 启动服务
docker-compose up -d

# 停止服务
docker-compose down

# 重启服务
docker-compose restart

# 查看日志
docker-compose logs -f

# 查看后端日志
docker-compose logs -f backend

# 查看前端日志
docker-compose logs -f frontend

# 进入后端容器调试
docker-compose exec backend sh

# 进入 MongoDB 容器
docker-compose exec mongodb mongosh -u admin -p password

# 更新代码后重新构建
docker-compose up -d --build

# 清理未使用的镜像和卷
docker system prune -a
```

---

## 📊 服务说明

| 服务 | 容器名 | 端口 | 说明 |
|------|--------|------|------|
| MongoDB | news-app-mongodb | 27017 | 数据库（可选暴露） |
| Backend | news-app-backend | 5000 | Node.js API |
| Frontend | news-app-frontend | 80 | Nginx + React |

---

## 🔒 安全配置

### 1. 修改 MongoDB 密码

编辑 `docker-compose.yml` 中的 MongoDB 密码：
```yaml
environment:
  MONGO_INITDB_ROOT_USERNAME: admin
  MONGO_INITDB_ROOT_PASSWORD: 你的强密码
```

然后更新后端的连接字符串中的密码。

### 2. 配置 HTTPS（推荐）

如果你有域名，使用 Nginx Proxy Manager 或手动配置 SSL：

```bash
# 安装 certbot
sudo apt install certbot

# 获取证书
sudo certbot certonly --standalone -d 你的域名

# 修改 docker-compose.yml 挂载证书
```

或者使用反向代理（如 Nginx Proxy Manager）容器：

```yaml
# 在 docker-compose.yml 中添加
  npm:
    image: jc21/nginx-proxy-manager:latest
    ports:
      - "81:81"
      - "443:443"
    volumes:
      - npm_data:/data
      - npm_letsencrypt:/etc/letsencrypt
```

### 3. 防火墙设置

```bash
# 只开放 80 和 443 端口
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
```

---

## 💾 数据备份

### 备份 MongoDB

```bash
# 创建备份目录
mkdir -p /backup

# 备份数据库
docker-compose exec mongodb mongodump --uri="mongodb://admin:password@localhost:27017/daily-news?authSource=admin" --out=/backup/$(date +%Y%m%d)

# 复制到宿主机
docker cp news-app-mongodb:/backup/$(date +%Y%m%d) /backup/
```

### 自动备份脚本

创建 `/opt/backup.sh`：
```bash
#!/bin/bash
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/backup/$DATE"

# 备份 MongoDB
docker-compose exec -T mongodb mongodump \
  --uri="mongodb://admin:password@localhost:27017/daily-news?authSource=admin" \
  --out=/tmp/backup

docker cp news-app-mongodb:/tmp/backup "$BACKUP_DIR"

# 保留最近 7 天的备份
find /backup -type d -mtime +7 -exec rm -rf {} + 2>/dev/null

echo "备份完成: $BACKUP_DIR"
```

添加定时任务：
```bash
chmod +x /opt/backup.sh
crontab -e

# 添加以下行（每天凌晨 3 点备份）
0 3 * * * /opt/backup.sh >> /var/log/backup.log 2>&1
```

---

## 🐛 故障排查

### 1. 容器无法启动

```bash
# 查看详细日志
docker-compose logs -f [service_name]

# 检查端口占用
sudo netstat -tulpn | grep 80
sudo netstat -tulpn | grep 5000
```

### 2. 数据库连接失败

```bash
# 检查 MongoDB 是否运行
docker-compose ps

# 进入 MongoDB 容器测试
docker-compose exec mongodb mongosh -u admin -p password
```

### 3. 前端无法访问后端

```bash
# 检查后端日志
docker-compose logs backend

# 在容器内测试 API
docker-compose exec frontend wget -O- http://backend:5000/api/health
```

### 4. 重建容器

```bash
# 完全重建（包括数据）
docker-compose down -v
docker-compose up -d --build

# 仅重建代码（保留数据）
docker-compose down
docker-compose up -d --build
```

---

## 📈 性能优化

### 1. 限制容器资源

在 `docker-compose.yml` 中添加资源限制：

```yaml
services:
  backend:
    deploy:
      resources:
        limits:
          cpus: '1'
          memory: 512M
        reservations:
          cpus: '0.5'
          memory: 256M
```

### 2. 启用缓存

前端已经配置了 Nginx 静态资源缓存（1年）。

### 3. MongoDB 优化

```yaml
services:
  mongodb:
    command: mongod --wiredTigerCacheSizeGB 0.5
```

---

## 🔄 更新应用

```bash
cd /opt/news-app

# 拉取最新代码
git pull

# 重新构建并启动
docker-compose down
docker-compose up -d --build

# 清理旧镜像
docker image prune -f
```

---

## 📞 需要帮助？

如果遇到问题，请提供：
1. `docker-compose logs` 的输出
2. `docker-compose ps` 的状态
3. 服务器的操作系统和版本

祝你部署顺利！
