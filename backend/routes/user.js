const express = require('express');
const User = require('../models/User');
const schedulerService = require('../services/schedulerService');
const { authenticateToken } = require('../middleware/auth');
const router = express.Router();

// 获取当前用户信息
router.get('/me', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-emailSettings.smtpPass');
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: '获取用户信息失败' });
  }
});

// 更新用户偏好设置
router.put('/preferences', authenticateToken, async (req, res) => {
  try {
    const { categories, keywords, language, country } = req.body;
    
    const user = await User.findByIdAndUpdate(
      req.user._id,
      {
        $set: {
          'preferences.categories': categories || req.user.preferences.categories,
          'preferences.keywords': keywords || req.user.preferences.keywords,
          'preferences.language': language || req.user.preferences.language,
          'preferences.country': country || req.user.preferences.country
        }
      },
      { new: true }
    ).select('-emailSettings.smtpPass');

    res.json(user);
  } catch (error) {
    res.status(500).json({ error: '更新偏好设置失败' });
  }
});

// 更新邮箱设置
router.put('/email-settings', authenticateToken, async (req, res) => {
  try {
    const { smtpHost, smtpPort, smtpUser, smtpPass, fromEmail, fromName } = req.body;
    
    const user = await User.findByIdAndUpdate(
      req.user._id,
      {
        $set: {
          'emailSettings.smtpHost': smtpHost,
          'emailSettings.smtpPort': smtpPort,
          'emailSettings.smtpUser': smtpUser,
          'emailSettings.smtpPass': smtpPass,
          'emailSettings.fromEmail': fromEmail || smtpUser,
          'emailSettings.fromName': fromName,
          'emailSettings.isVerified': false
        }
      },
      { new: true }
    ).select('-emailSettings.smtpPass');

    res.json(user);
  } catch (error) {
    res.status(500).json({ error: '更新邮箱设置失败' });
  }
});

// 更新推送计划设置
router.put('/schedule', authenticateToken, async (req, res) => {
  try {
    const { enabled, hour, minute, timezone } = req.body;
    
    const user = await User.findByIdAndUpdate(
      req.user._id,
      {
        $set: {
          'scheduleSettings.enabled': enabled !== undefined ? enabled : req.user.scheduleSettings.enabled,
          'scheduleSettings.hour': hour !== undefined ? hour : req.user.scheduleSettings.hour,
          'scheduleSettings.minute': minute !== undefined ? minute : req.user.scheduleSettings.minute,
          'scheduleSettings.timezone': timezone || req.user.scheduleSettings.timezone
        }
      },
      { new: true }
    ).select('-emailSettings.smtpPass');

    // 更新定时任务
    if (user.scheduleSettings.enabled) {
      schedulerService.scheduleUser(user);
      console.log(`🔄 用户 ${user.name} 更新推送计划: 每天 ${user.scheduleSettings.hour}:${String(user.scheduleSettings.minute).padStart(2, '0')}`);
    } else {
      schedulerService.stopUser(user._id);
      console.log(`🛑 用户 ${user.name} 已禁用推送计划`);
    }

    res.json(user);
  } catch (error) {
    res.status(500).json({ error: '更新推送计划失败' });
  }
});

// 获取推送邮箱列表
router.get('/push-emails', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('pushEmails');
    res.json(user.pushEmails || []);
  } catch (error) {
    res.status(500).json({ error: '获取推送邮箱列表失败' });
  }
});

// 添加推送邮箱
router.post('/push-emails', authenticateToken, async (req, res) => {
  try {
    const { email, name } = req.body;
    
    if (!email) {
      return res.status(400).json({ error: '邮箱地址不能为空' });
    }
    
    // 验证邮箱格式
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ error: '邮箱格式不正确' });
    }
    
    // 检查是否已存在
    const user = await User.findById(req.user._id);
    const exists = user.pushEmails.some(e => e.email.toLowerCase() === email.toLowerCase());
    if (exists) {
      return res.status(400).json({ error: '该邮箱已存在于推送列表中' });
    }
    
    const newPushEmail = {
      email: email.toLowerCase().trim(),
      name: name || '',
      isActive: true,
      createdAt: new Date()
    };
    
    user.pushEmails.push(newPushEmail);
    await user.save();
    
    res.json({ message: '添加成功', pushEmail: newPushEmail });
  } catch (error) {
    res.status(500).json({ error: '添加推送邮箱失败' });
  }
});

// 更新推送邮箱状态
router.put('/push-emails/:id', authenticateToken, async (req, res) => {
  try {
    const { isActive, name } = req.body;
    
    const user = await User.findById(req.user._id);
    const pushEmail = user.pushEmails.id(req.params.id);
    
    if (!pushEmail) {
      return res.status(404).json({ error: '推送邮箱不存在' });
    }
    
    if (isActive !== undefined) {
      pushEmail.isActive = isActive;
    }
    if (name !== undefined) {
      pushEmail.name = name;
    }
    
    await user.save();
    res.json({ message: '更新成功', pushEmail });
  } catch (error) {
    res.status(500).json({ error: '更新推送邮箱失败' });
  }
});

// 删除推送邮箱
router.delete('/push-emails/:id', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    
    // 使用 pull 方法删除子文档
    user.pushEmails.pull(req.params.id);
    await user.save();
    
    res.json({ message: '删除成功' });
  } catch (error) {
    res.status(500).json({ error: '删除推送邮箱失败' });
  }
});

// 删除账户
router.delete('/account', authenticateToken, async (req, res) => {
  try {
    // 停止该用户的定时任务
    schedulerService.stopUser(req.user._id);
    
    await User.findByIdAndDelete(req.user._id);
    res.json({ message: '账户已删除' });
  } catch (error) {
    res.status(500).json({ error: '删除账户失败' });
  }
});

module.exports = router;