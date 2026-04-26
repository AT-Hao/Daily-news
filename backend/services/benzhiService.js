const axios = require('axios');
const { parseString } = require('xml2js');
const NewsArticle = require('../models/NewsArticle');

const BENZHI_API_URL = 'https://benzhi.online/api/daily-news';
const CACHE_DURATION = 60 * 1000; // 1分钟缓存

class BenzhiService {
  constructor() {
    // 用于限流控制
    this.lastCallTime = 0;
    this.minInterval = 6000; // 最少间隔6秒（每分钟最多10次）
  }

  // 检查是否可以调用（限流）
  canMakeRequest() {
    const now = Date.now();
    if (now - this.lastCallTime < this.minInterval) {
      return false;
    }
    return true;
  }

  // 获取今日日期字符串
  getTodayString() {
    return new Date().toISOString().split('T')[0];
  }

  // 从数据库获取当日新闻（带缓存检查）
  async getCachedDailyNews() {
    try {
      const today = this.getTodayString();
      const todayStart = new Date(today);
      const todayEnd = new Date(today);
      todayEnd.setDate(todayEnd.getDate() + 1);

      // 查找今日最新获取的新闻
      const latestArticle = await NewsArticle.findOne({
        category: 'daily-news',
        publishedAt: {
          $gte: todayStart,
          $lt: todayEnd
        }
      }).sort({ fetchedAt: -1 });

      if (!latestArticle) {
        return null;
      }

      // 检查是否在缓存时间内（1分钟内）
      const now = new Date();
      const cacheExpiry = new Date(latestArticle.fetchedAt.getTime() + CACHE_DURATION);
      
      if (now <= cacheExpiry) {
        console.log('使用缓存的每日新闻，缓存剩余:', Math.round((cacheExpiry - now) / 1000), '秒');
        // 返回今日所有缓存的新闻
        return await NewsArticle.find({
          category: 'daily-news',
          publishedAt: {
            $gte: todayStart,
            $lt: todayEnd
          }
        }).sort({ publishedAt: -1 });
      }

      return null; // 缓存过期
    } catch (error) {
      console.error('读取缓存新闻失败:', error);
      return null;
    }
  }

  // 保存每日新闻到数据库
  async saveDailyNews(articles) {
    const savedArticles = [];
    const now = new Date();

    for (const article of articles) {
      try {
        // 检查是否已存在
        const existing = await NewsArticle.findOne({ url: article.url });
        if (existing) {
          // 更新fetchedAt时间
          existing.fetchedAt = now;
          await existing.save();
          savedArticles.push(existing);
          continue;
        }

        const newArticle = new NewsArticle({
          title: article.title,
          description: article.description,
          content: article.content,
          url: article.url,
          urlToImage: article.urlToImage,
          publishedAt: article.publishedAt,
          source: article.source,
          author: article.author,
          category: 'daily-news',
          fetchedAt: now
        });

        await newArticle.save();
        savedArticles.push(newArticle);
      } catch (error) {
        console.error('保存每日新闻失败:', error.message);
      }
    }

    console.log(`成功保存 ${savedArticles.length} 条每日新闻到数据库`);
    return savedArticles;
  }

  // 从 benzhi.online 获取每日新闻（带缓存）
  async fetchDailyNews(date) {
    // 如果没有提供日期，使用今天（今天的数据走缓存逻辑）
    if (!date) {
      // 先检查缓存
      const cachedNews = await this.getCachedDailyNews();
      if (cachedNews && cachedNews.length > 0) {
        return cachedNews;
      }

      // 缓存不存在或已过期，从API获取
      date = this.getTodayString();
    }

    // 检查限流
    if (!this.canMakeRequest()) {
      console.warn('API调用频率过高，请稍后再试');
      // 如果限流，尝试返回缓存数据（即使已过期）
      const cachedNews = await NewsArticle.find({
        category: 'daily-news',
        publishedAt: {
          $gte: new Date(date),
          $lt: new Date(new Date(date).setDate(new Date(date).getDate() + 1))
        }
      }).sort({ publishedAt: -1 });
      
      if (cachedNews.length > 0) {
        console.log('API限流，返回过期缓存数据');
        return cachedNews;
      }
      return [];
    }

    try {
      this.lastCallTime = Date.now();
      
      const response = await axios.get(BENZHI_API_URL, {
        params: { date },
        headers: {
          'Accept': 'application/xml'
        },
        timeout: 10000
      });

      // 解析XML
      const articles = await this.parseXML(response.data);
      
      // 保存到数据库（如果是今天的数据）
      if (date === this.getTodayString()) {
        await this.saveDailyNews(articles);
      }
      
      return articles;
    } catch (error) {
      if (error.response) {
        // API返回错误
        if (error.response.status === 429) {
          console.error('API调用频率超限:', error.message);
        } else if (error.response.status === 400) {
          console.error('日期参数错误（仅支持最近5天）:', error.message);
        } else {
          console.error('获取每日新闻失败:', error.message);
        }
      } else {
        console.error('获取每日新闻失败:', error.message);
      }
      
      // 发生错误时，尝试返回缓存数据
      const cachedNews = await NewsArticle.find({
        category: 'daily-news',
        publishedAt: {
          $gte: new Date(date),
          $lt: new Date(new Date(date).setDate(new Date(date).getDate() + 1))
        }
      }).sort({ publishedAt: -1 });
      
      return cachedNews.length > 0 ? cachedNews : [];
    }
  }

  // 解析XML响应
  parseXML(xmlData) {
    return new Promise((resolve, reject) => {
      parseString(xmlData, { explicitArray: false }, (err, result) => {
        if (err) {
          console.error('XML解析失败:', err);
          reject(err);
          return;
        }

        try {
          const dailyNews = result.dailyNews;
          if (!dailyNews || !dailyNews.item) {
            resolve([]);
            return;
          }

          // 确保item是数组
          const items = Array.isArray(dailyNews.item) ? dailyNews.item : [dailyNews.item];
          
          const articles = items.map((item, index) => ({
            title: item.title || '',
            description: item.summary || '',
            content: item.summary || '',
            url: item.link || '',
            urlToImage: null,
            publishedAt: new Date(dailyNews.$.date || Date.now()),
            source: { 
              id: 'benzhi', 
              name: '本质新闻' 
            },
            author: null,
            category: 'daily-news'
          }));

          resolve(articles);
        } catch (parseError) {
          console.error('解析XML内容失败:', parseError);
          reject(parseError);
        }
      });
    });
  }

  // 清理一周前的新闻数据
  async cleanupOldNews() {
    try {
      const oneWeekAgo = new Date();
      oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

      const result = await NewsArticle.deleteMany({
        category: 'daily-news',
        fetchedAt: { $lt: oneWeekAgo }
      });

      console.log(`清理完成：删除了 ${result.deletedCount} 条一周前的每日新闻`);
      return result.deletedCount;
    } catch (error) {
      console.error('清理旧新闻失败:', error);
      return 0;
    }
  }
}

module.exports = new BenzhiService();
