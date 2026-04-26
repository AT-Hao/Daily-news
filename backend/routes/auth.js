const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const benzhiService = require('../services/benzhiService');
const router = express.Router();

// 生成JWT Token
const generateToken = (user) => {
  return jwt.sign(
    { 
      userId: user._id,
      email: user.email,
      name: user.name
    },
    process.env.JWT_SECRET || 'default-secret',
    { expiresIn: process.env.JWT_EXPIRE || '7d' }
  );
};

// 注册
router.post('/register', async (req, res) => {
  try {
    const { email, name, password } = req.body;

    // 验证输入
    if (!email || !name || !password) {
      return res.status(400).json({ 
        error: '请填写所有必填字段',
        code: 'MISSING_FIELDS'
      });
    }

    // 验证邮箱格式
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ 
        error: '请输入有效的邮箱地址',
        code: 'INVALID_EMAIL'
      });
    }

    // 验证密码长度
    if (password.length < 6) {
      return res.status(400).json({ 
        error: '密码至少需要6个字符',
        code: 'WEAK_PASSWORD'
      });
    }

    // 检查邮箱是否已存在
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(409).json({ 
        error: '该邮箱已被注册',
        code: 'EMAIL_EXISTS'
      });
    }

    // 创建新用户
    const user = new User({
      email: email.toLowerCase(),
      name: name.trim(),
      password,
      preferences: {
        categories: ['general', 'technology', 'business', 'daily-news'],
        keywords: [],
        language: 'zh',
        country: 'cn'
      }
    });

    await user.save();

    // 生成token
    const token = generateToken(user);

    res.status(201).json({
      message: '注册成功',
      token,
      user: {
        id: user._id,
        email: user.email,
        name: user.name,
        preferences: user.preferences
      }
    });
  } catch (error) {
    console.error('注册失败:', error);
    res.status(500).json({ 
      error: '注册失败，请稍后重试',
      code: 'REGISTRATION_FAILED'
    });
  }
});

// 登录
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    // 验证输入
    if (!email || !password) {
      return res.status(400).json({ 
        error: '请填写邮箱和密码',
        code: 'MISSING_FIELDS'
      });
    }

    // 查找用户
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(401).json({ 
        error: '邮箱或密码错误',
        code: 'INVALID_CREDENTIALS'
      });
    }

    // 验证密码
    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      return res.status(401).json({ 
        error: '邮箱或密码错误',
        code: 'INVALID_CREDENTIALS'
      });
    }

    // 检查账号状态
    if (!user.isActive) {
      return res.status(403).json({ 
        error: '账号已被禁用',
        code: 'ACCOUNT_DISABLED'
      });
    }

    // 生成token
    const token = generateToken(user);

    // 异步清理一周前的新闻数据（不阻塞登录响应）
    benzhiService.cleanupOldNews().catch(error => {
      console.error('登录时清理旧新闻失败:', error);
    });

    res.json({
      message: '登录成功',
      token,
      user: {
        id: user._id,
        email: user.email,
        name: user.name,
        preferences: user.preferences,
        emailSettings: {
          isVerified: user.emailSettings.isVerified,
          smtpHost: user.emailSettings.smtpHost
        }
      }
    });
  } catch (error) {
    console.error('登录失败:', error);
    res.status(500).json({ 
      error: '登录失败，请稍后重试',
      code: 'LOGIN_FAILED'
    });
  }
});

// 验证Token
router.get('/verify', async (req, res) => {
  const authHeader = req.headers.authorization;
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: '未提供Token' });
  }

  const token = authHeader.substring(7);

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'default-secret');
    
    // 获取最新用户信息
    const user = await User.findById(decoded.userId).select('-password');
    if (!user) {
      return res.status(401).json({ error: '用户不存在' });
    }

    res.json({ 
      valid: true, 
      user: {
        id: user._id,
        email: user.email,
        name: user.name,
        preferences: user.preferences,
        emailSettings: {
          isVerified: user.emailSettings.isVerified,
          smtpHost: user.emailSettings.smtpHost
        }
      }
    });
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token已过期，请重新登录' });
    }
    res.status(401).json({ error: 'Token无效' });
  }
});

// 登出
router.post('/logout', (req, res) => {
  res.json({ message: '登出成功' });
});

module.exports = router;