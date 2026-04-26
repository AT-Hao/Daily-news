const axios = require('axios');
const NewsArticle = require('../models/NewsArticle');
const benzhiService = require('./benzhiService');

const NEWSAPI_BASE_URL = 'https://newsapi.org/v2';

class NewsService {
  constructor() {
    this.apiKey = process.env.NEWSAPI_KEY;
  }

  // 从NewsAPI获取新闻
  async fetchFromAPI(category = 'general', language = 'en', country = null, pageSize = 20) {
    try {
      // 构建参数：country和language不能同时使用某些组合
      const params = {
        category,
        pageSize,
        apiKey: this.apiKey
      };
      
      // 优先使用language，如果不支持再尝试country
      if (language) {
        params.language = language;
      }
      
      if (country && !language) {
        params.country = country;
      }

      const response = await axios.get(`${NEWSAPI_BASE_URL}/top-headlines`, { params });

      return response.data.articles || [];
    } catch (error) {
      // 如果是语言不支持错误，尝试不指定语言
      if (error.response?.data?.message?.includes('language')) {
        console.warn(`语言 ${language} 不支持，尝试使用默认语言`);
        try {
          const response = await axios.get(`${NEWSAPI_BASE_URL}/top-headlines`, {
            params: {
              category,
              pageSize,
              apiKey: this.apiKey
            }
          });
          return response.data.articles || [];
        } catch (retryError) {
          console.error('获取新闻重试失败:', retryError.message);
          return [];
        }
      }
      console.error('获取新闻失败:', error.message);
      return [];
    }
  }

  // 搜索新闻
  async searchNews(query, language = 'en', pageSize = 20) {
    try {
      const params = {
        q: query,
        sortBy: 'publishedAt',
        pageSize,
        apiKey: this.apiKey
      };
      
      // 只有指定了支持的语言才添加
      if (language) {
        params.language = language;
      }

      const response = await axios.get(`${NEWSAPI_BASE_URL}/everything`, { params });

      return response.data.articles || [];
    } catch (error) {
      // 如果是语言不支持错误，尝试不指定语言
      if (error.response?.data?.message?.includes('language')) {
        console.warn(`语言 ${language} 不支持，尝试不指定语言`);
        try {
          const response = await axios.get(`${NEWSAPI_BASE_URL}/everything`, {
            params: {
              q: query,
              sortBy: 'publishedAt',
              pageSize,
              apiKey: this.apiKey
            }
          });
          return response.data.articles || [];
        } catch (retryError) {
          console.error('搜索新闻重试失败:', retryError.message);
          return [];
        }
      }
      console.error('搜索新闻失败:', error.message);
      return [];
    }
  }

  // 保存新闻到数据库
  async saveArticles(articles, category) {
    const savedArticles = [];
    
    for (const article of articles) {
      try {
        // 检查是否已存在
        const existing = await NewsArticle.findOne({ url: article.url });
        if (existing) {
          savedArticles.push(existing);
          continue;
        }

        const newArticle = new NewsArticle({
          title: article.title,
          description: article.description,
          content: article.content,
          url: article.url,
          urlToImage: article.urlToImage,
          publishedAt: new Date(article.publishedAt),
          source: article.source,
          author: article.author,
          category
        });

        await newArticle.save();
        savedArticles.push(newArticle);
      } catch (error) {
        console.error('保存文章失败:', error.message);
      }
    }

    return savedArticles;
  }

  // 根据用户偏好获取新闻
  async fetchNewsForUser(user) {
    const { categories, keywords } = user.preferences;
    const allArticles = [];

    // 获取各个分类的新闻
    if (categories && categories.length > 0) {
      for (const category of categories) {
        let articles;
        // 每日新闻分类特殊处理
        if (category === 'daily-news') {
          articles = await benzhiService.fetchDailyNews();
        } else {
          articles = await this.fetchFromAPI(category);
        }
        const saved = await this.saveArticles(articles, category);
        allArticles.push(...saved);
      }
    }

    // 根据关键词搜索新闻
    if (keywords && keywords.length > 0) {
      for (const keyword of keywords) {
        const articles = await this.searchNews(keyword);
        const saved = await this.saveArticles(articles, 'general');
        allArticles.push(...saved);
      }
    }

    // 去重并按时间排序
    const uniqueArticles = [...new Map(allArticles.map(a => [a.url, a])).values()];
    return uniqueArticles.sort((a, b) => b.publishedAt - a.publishedAt);
  }

  // 获取最新的新闻
  async getLatestNews(limit = 50, category = null) {
    const query = category ? { category } : {};
    return await NewsArticle.find(query)
      .sort({ publishedAt: -1 })
      .limit(limit);
  }
}

module.exports = new NewsService();