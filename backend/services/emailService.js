const nodemailer = require('nodemailer');
const EmailLog = require('../models/EmailLog');
const NewsArticle = require('../models/NewsArticle');

class EmailService {
  // 创建邮件传输器
  createTransporter(emailSettings) {
    const { smtpHost, smtpPort, smtpUser, smtpPass } = emailSettings;
    
    // 针对163邮箱的特殊配置
    const is163 = smtpHost && smtpHost.includes('163.com');
    
    return nodemailer.createTransport({
      pool: true,              // 启用连接池
      maxConnections: 3,       // 最大连接数
      maxMessages: 50,         // 每个连接最多发送50封邮件
      rateDelta: 1000,         // 速率限制间隔(ms)
      rateLimit: 1,            // 每次间隔最多发送1封
      host: smtpHost,
      port: smtpPort || 587,
      secure: smtpPort === 465,
      auth: {
        user: smtpUser,
        pass: smtpPass
      },
      tls: {
        rejectUnauthorized: false
      },
      // 163邮箱需要启用SSL
      ...(is163 && {
        port: 465,
        secure: true,
        tls: {
          rejectUnauthorized: false,
          minVersion: 'TLSv1.2'
        }
      })
    });
  }

  // 生成邮件HTML模板
  generateEmailTemplate(articles, userName) {
    const date = new Date().toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      weekday: 'long'
    });

    const articlesHtml = articles.map((article, index) => `
      <tr>
        <td style="padding: 28px 0; border-bottom: 1px solid #f0f0f0;">
          <table width="100%" cellpadding="0" cellspacing="0">
            <tr>
              <td style="vertical-align: top;">
                <span style="display: inline-block; width: 24px; height: 24px; background-color: #171717; color: #fff; font-size: 12px; font-weight: 500; text-align: center; line-height: 24px; border-radius: 4px; margin-right: 12px; vertical-align: top;">${String(index + 1).padStart(2, '0')}</span>
                <div style="display: inline-block; width: calc(100% - 40px); vertical-align: top;">
                  <h3 style="margin: 0 0 10px 0; font-size: 17px; font-weight: 500; line-height: 1.5; letter-spacing: -0.01em;">
                    <a href="${article.url}" style="color: #171717; text-decoration: none; transition: color 0.2s;">${article.title}</a>
                  </h3>
                  <p style="margin: 0 0 12px 0; color: #525252; font-size: 14px; line-height: 1.7;">
                    ${article.description || '暂无描述'}
                  </p>
                  <p style="margin: 0; color: #737373; font-size: 12px; letter-spacing: 0.02em;">
                    ${article.source?.name || '未知来源'} · ${new Date(article.publishedAt).toLocaleString('zh-CN')}
                  </p>
                </div>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    `).join('');

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>每日新闻推送</title>
      </head>
      <body style="margin: 0; padding: 0; background-color: #fafafa; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', sans-serif; -webkit-font-smoothing: antialiased;">
        <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #fafafa;">
          <tr>
            <td align="center" style="padding: 40px 20px;">
              <table width="640" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 12px; box-shadow: 0 1px 3px rgba(0,0,0,0.04);">
                <!-- Header -->
                <tr>
                  <td style="padding: 48px 48px 32px 48px;">
                    <table width="100%" cellpadding="0" cellspacing="0">
                      <tr>
                        <td>
                          <p style="margin: 0 0 8px 0; color: #737373; font-size: 12px; text-transform: uppercase; letter-spacing: 0.1em; font-weight: 500;">Daily News</p>
                          <h1 style="margin: 0 0 12px 0; color: #171717; font-size: 28px; font-weight: 600; letter-spacing: -0.02em; line-height: 1.3;">
                            Antonio的每日新闻
                          </h1>
                          <p style="margin: 0; color: #525252; font-size: 15px; letter-spacing: 0.01em;">
                            ${date}
                          </p>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
                
                <!-- Divider -->
                <tr>
                  <td style="padding: 0 48px;">
                    <table width="100%" cellpadding="0" cellspacing="0">
                      <tr>
                        <td style="border-top: 1px solid #e5e5e5;"></td>
                      </tr>
                    </table>
                  </td>
                </tr>
                
                <!-- Greeting -->
                <tr>
                  <td style="padding: 32px 48px 0 48px;">
                    <p style="margin: 0; color: #171717; font-size: 16px; font-weight: 500; letter-spacing: -0.01em;">
                      你好，${userName}
                    </p>
                    <p style="margin: 8px 0 0 0; color: #737373; font-size: 14px; line-height: 1.6;">
                      今天为你精选了 ${articles.length} 条重要资讯
                    </p>
                  </td>
                </tr>
                
                <!-- Articles -->
                <tr>
                  <td style="padding: 24px 48px 48px 48px;">
                    <table width="100%" cellpadding="0" cellspacing="0">
                      ${articlesHtml}
                    </table>
                  </td>
                </tr>
                
                <!-- Footer -->
                <tr>
                  <td style="padding: 32px 48px; background-color: #fafafa; border-radius: 0 0 12px 12px;">
                    <table width="100%" cellpadding="0" cellspacing="0">
                      <tr>
                        <td style="text-align: center;">
                          <p style="margin: 0 0 8px 0; color: #a3a3a3; font-size: 12px; letter-spacing: 0.02em;">
                            由 每日新闻推送 自动发送
                          </p>
                          <p style="margin: 0; color: #d4d4d4; font-size: 11px; letter-spacing: 0.02em;">
                            如需取消订阅，请在应用设置中关闭推送
                          </p>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;
  }

  // 发送测试邮件
  async sendTestEmail(user, targetEmail) {
    const { emailSettings, pushEmails } = user;
    
    if (!emailSettings.smtpHost || !emailSettings.smtpUser) {
      throw new Error('邮箱设置不完整');
    }

    // 确定测试邮件接收者
    let recipient = targetEmail;
    if (!recipient) {
      // 如果没有指定，使用第一个活跃的推送邮箱
      const activePushEmail = pushEmails?.find(pe => pe.isActive);
      if (activePushEmail) {
        recipient = activePushEmail.email;
      } else {
        throw new Error('没有启用的推送邮箱，请先添加推送邮箱');
      }
    }

    const transporter = this.createTransporter(emailSettings);
    
    // 验证连接
    await transporter.verify();

    const mailOptions = {
      from: `"${emailSettings.fromName || '每日新闻推送'}" <${emailSettings.fromEmail || emailSettings.smtpUser}>`,
      to: recipient,
      subject: '【测试】每日新闻推送 - 邮箱验证',
      html: `
        <h2>邮箱验证成功！</h2>
        <p>这是一封测试邮件，用于验证你的邮箱设置是否正确。</p>
        <p>如果你收到了这封邮件，说明你的邮箱配置可以正常工作。</p>
        <p><strong>测试接收邮箱：</strong>${recipient}</p>
        <hr>
        <p style="color: #999; font-size: 12px;">每日新闻推送应用</p>
      `
    };

    const result = await transporter.sendMail(mailOptions);
    
    // 关闭连接
    transporter.close();
    
    // 更新验证状态
    user.emailSettings.isVerified = true;
    await user.save();

    return { ...result, recipient };
  }

  // 发送新闻邮件
  async sendNewsEmail(user, articles) {
    const { emailSettings, name, pushEmails } = user;
    
    if (!emailSettings.smtpHost || !emailSettings.smtpUser) {
      throw new Error('邮箱设置不完整');
    }

    // 获取活跃的推送邮箱列表
    const activePushEmails = pushEmails?.filter(pe => pe.isActive) || [];
    if (activePushEmails.length === 0) {
      throw new Error('没有启用的推送邮箱');
    }

    const transporter = this.createTransporter(emailSettings);
    const html = this.generateEmailTemplate(articles, name);
    const subject = `每日新闻推送 - ${new Date().toLocaleDateString('zh-CN')}`;
    const from = `"${emailSettings.fromName || '每日新闻推送'}" <${emailSettings.fromEmail || emailSettings.smtpUser}>`;

    const results = [];
    const errors = [];

    // 发送给所有活跃的推送邮箱
    for (const pushEmail of activePushEmails) {
      // 创建发送记录
      const emailLog = new EmailLog({
        user: user._id,
        recipient: pushEmail.email,
        subject,
        articleCount: articles.length,
        status: 'pending'
      });
      await emailLog.save();

      try {
        const mailOptions = {
          from,
          to: pushEmail.email,
          subject,
          html
        };

        const result = await transporter.sendMail(mailOptions);

        // 更新发送记录
        emailLog.status = 'sent';
        emailLog.sentAt = new Date();
        await emailLog.save();

        results.push({ email: pushEmail.email, messageId: result.messageId });
        
        // 添加发送间隔，避免触发速率限制
        if (activePushEmails.indexOf(pushEmail) < activePushEmails.length - 1) {
          await new Promise(resolve => setTimeout(resolve, 1000));
        }
      } catch (error) {
        // 更新失败记录
        emailLog.status = 'failed';
        emailLog.error = error.message;
        await emailLog.save();

        errors.push({ email: pushEmail.email, error: error.message });
        console.error(`❌ 发送邮件到 ${pushEmail.email} 失败:`, error.message);
      }
    }

    // 关闭连接
    transporter.close();
    
    // 更新用户最后发送时间
    user.lastSentAt = new Date();
    await user.save();

    if (errors.length > 0 && results.length === 0) {
      throw new Error(`所有邮件发送失败: ${errors.map(e => e.email).join(', ')}`);
    }

    return { 
      success: true, 
      sentCount: results.length,
      failedCount: errors.length,
      results,
      errors: errors.length > 0 ? errors : undefined
    };
  }

  // 获取发送历史
  async getEmailHistory(userId, limit = 20) {
    return await EmailLog.find({ user: userId })
      .sort({ createdAt: -1 })
      .limit(limit);
  }
}

module.exports = new EmailService();