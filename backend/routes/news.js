const express = require('express');
const newsService = require('../services/newsService');
const benzhiService = require('../services/benzhiService');
const NewsArticle = require('../models/NewsArticle');
const { authenticateToken, optionalAuth } = require('../middleware/auth');
const router = express.Router();

// 示例新闻数据（用于演示）
const sampleArticles = [
  {
    title: '人工智能在医疗领域的突破性进展',
    description: '最新的AI技术正在改变医疗诊断方式，准确率提升至95%以上',
    content: '人工智能技术在医疗领域的应用取得了重大突破...',
    url: 'https://example.com/ai-medical',
    urlToImage: null,
    publishedAt: new Date(),
    source: { id: 'tech-news', name: '科技日报' },
    author: '张三',
    category: 'technology'
  },
  {
    title: '全球股市今日大幅上涨',
    description: '受利好消息影响，全球主要股市指数今日普遍上涨',
    content: '今日全球股市表现强劲...',
    url: 'https://example.com/stock-market',
    urlToImage: null,
    publishedAt: new Date(Date.now() - 3600000),
    source: { id: 'finance-news', name: '财经网' },
    author: '李四',
    category: 'business'
  },
  {
    title: '新型电动车续航里程突破1000公里',
    description: '某知名车企发布新款电动车，续航里程创行业新高',
    content: '在今日的车展上，某车企发布了革命性的电动车型...',
    url: 'https://example.com/ev-news',
    urlToImage: null,
    publishedAt: new Date(Date.now() - 7200000),
    source: { id: 'auto-news', name: '汽车之家' },
    author: '王五',
    category: 'technology'
  },
  {
    title: '科学家发现新的深海物种',
    description: '海洋生物学家在太平洋深处发现了前所未见的生物种类',
    content: '这次发现将改写我们对深海生态系统的认识...',
    url: 'https://example.com/deep-sea',
    urlToImage: null,
    publishedAt: new Date(Date.now() - 10800000),
    source: { id: 'science-news', name: '科学探索' },
    author: '赵六',
    category: 'science'
  }
];

// 获取最新新闻
router.get('/latest', optionalAuth, async (req, res) => {
  try {
    const { category, limit = 20, page = 1 } = req.query;
    
    // 如果是每日新闻分类，从 benzhi.online 获取
    if (category === 'daily-news') {
      const articles = await benzhiService.fetchDailyNews();
      
      res.json({
        articles,
        pagination: {
          page: 1,
          limit: articles.length,
          total: articles.length,
          pages: 1
        }
      });
      return;
    }
    
    const query = category ? { category } : {};
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    let articles = await NewsArticle.find(query)
      .sort({ publishedAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    // 如果数据库为空，返回示例数据
    if (articles.length === 0) {
      articles = category 
        ? sampleArticles.filter(a => a.category === category)
        : sampleArticles;
    }

    const total = articles.length;

    res.json({
      articles,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.max(1, Math.ceil(total / parseInt(limit)))
      }
    });
  } catch (error) {
    console.error('获取新闻失败:', error);
    res.status(500).json({ error: '获取新闻失败' });
  }
});

// 搜索新闻
router.get('/search', optionalAuth, async (req, res) => {
  try {
    const { q, limit = 20, page = 1 } = req.query;
    
    if (!q) {
      return res.status(400).json({ error: '请提供搜索关键词' });
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    // 首先搜索本地数据库
    let articles = await NewsArticle.find(
      { $text: { $search: q } },
      { score: { $meta: 'textScore' } }
    )
      .sort({ score: { $meta: 'textScore' }, publishedAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    // 如果本地没有结果，尝试从外部API获取
    if (articles.length === 0 && process.env.NEWSAPI_KEY) {
      const apiArticles = await newsService.searchNews(q);
      articles = await newsService.saveArticles(apiArticles, 'general');
    }

    // 如果仍然没有结果，返回示例数据（用于演示）
    if (articles.length === 0) {
      // 根据搜索关键词过滤示例数据
      const filteredSamples = sampleArticles.filter(article => 
        article.title.toLowerCase().includes(q.toLowerCase()) ||
        article.description.toLowerCase().includes(q.toLowerCase()) ||
        article.content.toLowerCase().includes(q.toLowerCase())
      );
      
      if (filteredSamples.length > 0) {
        articles = filteredSamples;
      }
    }

    const total = articles.length;

    res.json({
      articles,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.max(1, Math.ceil(total / parseInt(limit)))
      }
    });
  } catch (error) {
    console.error('搜索新闻失败:', error);
    res.status(500).json({ error: '搜索新闻失败' });
  }
});

// 获取新闻详情
router.get('/:id', optionalAuth, async (req, res) => {
  try {
    const article = await NewsArticle.findById(req.params.id);
    
    if (!article) {
      return res.status(404).json({ error: '新闻不存在' });
    }

    res.json(article);
  } catch (error) {
    res.status(500).json({ error: '获取新闻详情失败' });
  }
});

// 获取个性化新闻（需要登录）
router.get('/personalized/feed', authenticateToken, async (req, res) => {
  try {
    const articles = await newsService.fetchNewsForUser(req.user);
    
    res.json({
      articles: articles.slice(0, 50),
      user: {
        name: req.user.name,
        preferences: req.user.preferences
      }
    });
  } catch (error) {
    res.status(500).json({ error: '获取个性化新闻失败' });
  }
});

// 手动刷新新闻（需要登录）
router.post('/refresh', authenticateToken, async (req, res) => {
  try {
    const articles = await newsService.fetchNewsForUser(req.user);
    
    res.json({
      message: '新闻刷新成功',
      count: articles.length,
      articles: articles.slice(0, 20)
    });
  } catch (error) {
    res.status(500).json({ error: '刷新新闻失败' });
  }
});

module.exports = router;