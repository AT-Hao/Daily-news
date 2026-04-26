const mongoose = require('mongoose');

const newsArticleSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true
  },
  description: {
    type: String
  },
  content: {
    type: String
  },
  url: {
    type: String,
    required: true
  },
  urlToImage: {
    type: String
  },
  publishedAt: {
    type: Date,
    required: true
  },
  source: {
    id: String,
    name: String
  },
  author: {
    type: String
  },
  category: {
    type: String,
    enum: ['business', 'daily-news', 'entertainment', 'general', 'health', 'science', 'sports', 'technology']
  },
  fetchedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// 索引
newsArticleSchema.index({ publishedAt: -1 });
newsArticleSchema.index({ category: 1 });
newsArticleSchema.index({ title: 'text', description: 'text', content: 'text' });

module.exports = mongoose.model('NewsArticle', newsArticleSchema);