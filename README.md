# Daily News - 每日新闻推送

一个简约、优雅的每日新闻推送应用。基于本地账号系统，支持个性化新闻订阅和定时邮件推送。

## 功能特性

- 🔐 本地账号注册/登录
- 📰 新闻浏览和智能搜索
- ⚙️ 个性化偏好设置（分类、关键词）
- 📧 多邮箱服务支持（Gmail、Outlook、QQ、163等）
- ⏰ 定时自动推送
- 📱 响应式设计，支持移动端

## 设计特点

- 极简主义设计风格
- 高级灰黑白配色方案
- 流畅的动画过渡效果
- 清晰的信息层级
- 舒适的阅读体验

## 技术栈

- **前端**: React 18 + Vite + Tailwind CSS 4
- **后端**: Node.js + Express + MongoDB
- **认证**: JWT Token
- **部署**: Docker + Docker Compose

## 快速开始

### 环境要求

- Node.js 18+
- MongoDB 5.0+
- NewsAPI 账号（可选，用于获取新闻）

### 安装步骤

1. 克隆项目
```bash
git clone <repository-url>
cd news-app
```

2. 安装依赖
```bash
# 后端
cd backend && npm install

# 前端
cd ../frontend && npm install
```

3. 配置环境变量
```bash
# 后端配置
cd ../backend
cp .env.example .env
# 编辑 .env 文件，配置 MongoDB 和 NewsAPI

# 前端配置
cd ../frontend
cp .env.example .env
# 编辑 .env 文件，配置 API 地址
```

4. 启动服务
```bash
# 启动 MongoDB
mongod

# 启动后端（新终端）
cd backend && npm run dev

# 启动前端（新终端）
cd frontend && npm run dev
```

5. 访问应用
打开浏览器访问 http://localhost:5174

### Docker 部署

```bash
# 配置环境变量
cp .env.example .env
# 编辑 .env 文件

# 启动所有服务
docker-compose up -d

# 访问应用
# 前端: http://localhost
# 后端: http://localhost:5000
```

## 使用指南

1. **注册账号**: 访问登录页面，点击"立即注册"创建账号
2. **配置偏好**: 在设置页面选择感兴趣的新闻分类和关键词
3. **设置邮箱**: 填写 SMTP 服务器信息（支持 Gmail、Outlook、QQ、163等）
4. **发送测试**: 验证邮箱配置是否正确
5. **启用推送**: 设置每日推送时间并启用自动推送
6. **浏览新闻**: 在新闻中心查看最新资讯

## API 文档

### 认证接口
- `POST /api/auth/register` - 用户注册
- `POST /api/auth/login` - 用户登录
- `GET /api/auth/verify` - 验证 Token

### 用户接口
- `GET /api/user/me` - 获取用户信息
- `PUT /api/user/preferences` - 更新偏好设置
- `PUT /api/user/email-settings` - 更新邮箱设置
- `PUT /api/user/schedule` - 更新推送计划

### 新闻接口
- `GET /api/news/latest` - 获取最新新闻
- `GET /api/news/search` - 搜索新闻

### 邮件接口
- `POST /api/email/test` - 发送测试邮件
- `POST /api/email/send` - 手动发送新闻邮件
- `GET /api/email/history` - 获取发送历史

## 邮箱配置说明

### Gmail
- SMTP服务器: smtp.gmail.com
- 端口: 587
- 注意: 需要使用应用专用密码，而非 Gmail 登录密码
- 开启两步验证后，在 Google 账号设置中生成应用密码

### Outlook
- SMTP服务器: smtp.office365.com
- 端口: 587

### QQ邮箱
- SMTP服务器: smtp.qq.com
- 端口: 587
- 需要在 QQ 邮箱设置中开启 SMTP 服务并获取授权码

### 163邮箱
- SMTP服务器: smtp.163.com
- 端口: 587
- 需要在邮箱设置中开启 SMTP 服务

## 项目结构

```
news-app/
├── backend/              # 后端服务
│   ├── config/          # 配置文件
│   ├── middleware/      # 中间件
│   ├── models/          # 数据模型
│   ├── routes/          # API路由
│   ├── services/        # 业务逻辑
│   └── server.js        # 入口文件
├── frontend/            # 前端应用
│   ├── src/
│   │   ├── components/  # 组件
│   │   ├── contexts/    # 状态管理
│   │   ├── pages/       # 页面
│   │   └── services/    # API服务
│   └── index.html
├── docker-compose.yml   # Docker配置
└── README.md
```

## 更新日志

### v1.0.0
- 移除第三方 OAuth 登录，改为本地账号系统
- 全新 UI 设计，更简约高级
- 优化移动端体验
- 支持多邮箱服务商
- 添加定时自动推送功能

## 许可证

MIT License