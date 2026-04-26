const express = require('express');
const emailService = require('../services/emailService');
const newsService = require('../services/newsService');
const { authenticateToken } = require('../middleware/auth');
const router = express.Router();

// 发送测试邮件
router.post('/test', authenticateToken, async (req, res) => {
  try {
    const user = req.user;
    const { targetEmail } = req.body;
    
    // 检查邮箱设置
    if (!user.emailSettings.smtpHost || !user.emailSettings.smtpUser) {
      return res.status(400).json({ 
        error: '请先配置邮箱设置',
        code: 'EMAIL_NOT_CONFIGURED'
      });
    }

    const result = await emailService.sendTestEmail(user, targetEmail);

    res.json({ 
      success: true, 
      message: '测试邮件已发送，请检查你的邮箱',
      recipient: result.recipient
    });
  } catch (error) {
    console.error('发送测试邮件失败:', error);
    // 提供更详细的错误信息
    let errorMessage = error.message;
    
    // 163邮箱常见错误
    if (error.code === 'EAUTH') {
      errorMessage = '认证失败：请检查邮箱账号和授权码是否正确。163邮箱需要使用授权码而非密码。';
    } else if (error.code === 'ECONNECTION') {
      errorMessage = '连接失败：无法连接到SMTP服务器，请检查网络或服务器配置。';
    } else if (error.code === 'ETIMEDOUT') {
      errorMessage = '连接超时：请检查SMTP服务器地址和端口是否正确。163邮箱建议使用端口465。';
    }
    
    res.status(500).json({ 
      error: '发送测试邮件失败',
      message: errorMessage,
      code: error.code || 'EMAIL_SEND_FAILED',
      details: error.message
    });
  }
});

// 手动发送新闻邮件
router.post('/send', authenticateToken, async (req, res) => {
  try {
    const user = req.user;
    
    // 检查邮箱设置
    if (!user.emailSettings.smtpHost || !user.emailSettings.smtpUser) {
      return res.status(400).json({ 
        error: '请先配置邮箱设置',
        code: 'EMAIL_NOT_CONFIGURED'
      });
    }

    // 获取新闻
    const articles = await newsService.fetchNewsForUser(user);
    
    if (articles.length === 0) {
      return res.status(400).json({ 
        error: '暂无新闻可发送',
        code: 'NO_ARTICLES'
      });
    }

    // 限制新闻数量
    const selectedArticles = articles.slice(0, 10);

    // 发送邮件
    const result = await emailService.sendNewsEmail(user, selectedArticles);

    res.json({
      success: true,
      message: '新闻邮件已发送',
      articleCount: selectedArticles.length,
      ...result
    });
  } catch (error) {
    console.error('发送新闻邮件失败:', error);
    res.status(500).json({ 
      error: '发送新闻邮件失败',
      message: error.message,
      code: 'EMAIL_SEND_FAILED'
    });
  }
});

// 获取发送历史
router.get('/history', authenticateToken, async (req, res) => {
  try {
    const { limit = 20 } = req.query;
    const history = await emailService.getEmailHistory(
      req.user._id, 
      parseInt(limit)
    );

    res.json({ history });
  } catch (error) {
    res.status(500).json({ error: '获取发送历史失败' });
  }
});

module.exports = router;