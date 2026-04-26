const cron = require('node-cron');
const User = require('../models/User');
const newsService = require('./newsService');
const emailService = require('./emailService');

class SchedulerService {
  constructor() {
    this.tasks = new Map();
  }

  // 启动所有用户的定时任务
  async startAll() {
    console.log('🔄 启动定时任务调度器...');
    
    try {
      // 获取所有启用了定时推送的用户
      const users = await User.find({
        'scheduleSettings.enabled': true,
        isActive: true
      });

      for (const user of users) {
        this.scheduleUser(user);
      }

      console.log(`✅ 已为 ${users.length} 个用户启动定时任务`);
    } catch (error) {
      console.error('启动定时任务失败:', error);
    }
  }

  // 为单个用户创建定时任务
  scheduleUser(user) {
    // 先停止现有任务
    this.stopUser(user._id);

    const { hour, minute } = user.scheduleSettings;
    
    // 创建cron表达式 (每天指定时间执行)
    const cronExpression = `${minute} ${hour} * * *`;

    console.log(`📅 为用户 ${user.name} 设置定时任务: 每天 ${hour}:${minute.toString().padStart(2, '0')}`);

    const task = cron.schedule(cronExpression, async () => {
      try {
        await this.sendDailyNews(user._id);
      } catch (error) {
        console.error(`❌ 定时任务执行失败 (用户 ${user.name}):`, error.message);
      }
    }, {
      timezone: user.scheduleSettings.timezone || 'Asia/Shanghai'
    });

    this.tasks.set(user._id.toString(), task);
  }

  // 停止用户的定时任务
  stopUser(userId) {
    const task = this.tasks.get(userId.toString());
    if (task) {
      task.stop();
      this.tasks.delete(userId.toString());
    }
  }

  // 发送每日新闻
  async sendDailyNews(userId) {
    try {
      const user = await User.findById(userId);
      
      if (!user || !user.isActive || !user.scheduleSettings.enabled) {
        console.log(`⏭️ 用户 ${userId} 已禁用推送，跳过`);
        return;
      }

      // 检查邮箱设置
      if (!user.emailSettings.smtpHost || !user.emailSettings.smtpUser) {
        console.log(`⏭️ 用户 ${user.name} 未配置邮箱，跳过`);
        return;
      }

      console.log(`📧 开始为用户 ${user.name} 发送每日新闻...`);

      // 获取新闻
      const articles = await newsService.fetchNewsForUser(user);
      
      if (articles.length === 0) {
        console.log(`⚠️ 用户 ${user.name} 暂无新闻可发送`);
        return;
      }

      // 发送邮件
      const selectedArticles = articles.slice(0, 10);
      await emailService.sendNewsEmail(user, selectedArticles);

      console.log(`✅ 已成功为用户 ${user.name} 发送 ${selectedArticles.length} 条新闻`);
    } catch (error) {
      console.error(`❌ 为用户 ${userId} 发送每日新闻失败:`, error.message);
    }
  }

  // 立即为单个用户发送新闻
  async sendNow(userId) {
    await this.sendDailyNews(userId);
  }

  // 停止所有任务
  stopAll() {
    console.log('🛑 停止所有定时任务...');
    
    for (const [userId, task] of this.tasks) {
      task.stop();
    }
    
    this.tasks.clear();
    console.log('✅ 所有定时任务已停止');
  }
}

module.exports = new SchedulerService();