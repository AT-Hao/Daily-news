import React, { useState, useEffect } from 'react';
import { Search, Calendar, ExternalLink, Loader2, RefreshCw } from 'lucide-react';
import api from '../services/api';

const News = () => {
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [category, setCategory] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const categories = [
    { value: '', label: '全部' },
    { value: 'daily-news', label: '每日新闻' },
    { value: 'business', label: '商业' },
    { value: 'entertainment', label: '娱乐' },
    { value: 'general', label: '综合' },
    { value: 'health', label: '健康' },
    { value: 'science', label: '科学' },
    { value: 'sports', label: '体育' },
    { value: 'technology', label: '技术' },
  ];

  useEffect(() => {
    fetchNews();
  }, [category, page]);

  const fetchNews = async () => {
    try {
      setLoading(true);
      const response = await api.get('/news/latest', {
        params: { category, page, limit: 20 },
      });
      
      setArticles(response.data.articles);
      setTotalPages(response.data.pagination.pages);
    } catch (error) {
      console.error('获取新闻失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) {
      fetchNews();
      return;
    }

    try {
      setLoading(true);
      const response = await api.get('/news/search', {
        params: { q: searchQuery, page, limit: 20 },
      });
      
      setArticles(response.data.articles);
      setTotalPages(response.data.pagination.pages);
    } catch (error) {
      console.error('搜索新闻失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now - date;
    const hours = Math.floor(diff / (1000 * 60 * 60));
    
    if (hours < 1) return '刚刚';
    if (hours < 24) return `${hours}小时前`;
    return date.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' });
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* 页面标题 */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-[#171717]">新闻中心</h1>
        <button
          onClick={fetchNews}
          disabled={loading}
          className="flex items-center space-x-2 px-4 py-2 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 text-gray-700 text-sm font-medium disabled:opacity-50 transition-all"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span>刷新</span>
        </button>
      </div>

      {/* 搜索和筛选 */}
      <div className="bg-white rounded-xl border border-gray-100 p-4 space-y-4">
        <form onSubmit={handleSearch} className="flex gap-3">
          <div className="flex-1 relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="搜索新闻..."
              className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-lg focus:bg-white focus:border-[#171717] focus:ring-2 focus:ring-gray-100 transition-all"
            />
          </div>
          <button
            type="submit"
            className="px-6 py-3 bg-[#171717] hover:bg-[#404040] text-white font-medium rounded-lg transition-all"
          >
            搜索
          </button>
        </form>

        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              key={cat.value}
              onClick={() => {
                setCategory(cat.value);
                setPage(1);
              }}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                category === cat.value
                  ? 'bg-[#171717] text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* 新闻列表 */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-gray-400" />
        </div>
      ) : articles.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-xl border border-gray-100">
          <p className="text-gray-500">暂无新闻</p>
        </div>
      ) : (
        <div className="space-y-4">
          {articles.map((article) => (
            <article
              key={article._id}
              className="bg-white rounded-xl border border-gray-100 p-6 hover:border-gray-200 hover:shadow-sm transition-all"
            >
              <div className="flex gap-5">
                {article.urlToImage && (
                  <div className="hidden sm:block flex-shrink-0">
                    <img
                      src={article.urlToImage}
                      alt={article.title}
                      className="w-40 h-28 object-cover rounded-lg bg-gray-100"
                      onError={(e) => { e.target.style.display = 'none'; }}
                    />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 text-xs text-gray-500 mb-2">
                    {article.category && (
                      <span className="px-2 py-1 bg-gray-100 text-gray-700 rounded font-medium">
                        {categories.find(c => c.value === article.category)?.label || article.category}
                      </span>
                    )}
                    <span>{article.source?.name}</span>
                    <span>·</span>
                    <span className="flex items-center">
                      <Calendar className="w-3 h-3 mr-1" />
                      {formatDate(article.publishedAt)}
                    </span>
                  </div>
                  
                  <h2 className="text-lg font-semibold text-[#171717] mb-2 line-clamp-2">
                    <a
                      href={article.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:underline"
                    >
                      {article.title}
                    </a>
                  </h2>
                  
                  <p className="text-gray-600 text-sm line-clamp-2 mb-3">
                    {article.description}
                  </p>
                  
                  <a
                    href={article.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center text-sm font-medium text-[#171717] hover:underline"
                  >
                    阅读全文 <ExternalLink className="w-4 h-4 ml-1" />
                  </a>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* 分页 */}
      {totalPages > 1 && (
        <div className="flex justify-center gap-2 pt-4">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="px-4 py-2 border border-gray-200 rounded-lg disabled:opacity-50 hover:bg-gray-50 font-medium text-sm"
          >
            上一页
          </button>
          <span className="px-4 py-2 text-gray-600 text-sm">
            第 {page} / {totalPages} 页
          </span>
          <button
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
            className="px-4 py-2 border border-gray-200 rounded-lg disabled:opacity-50 hover:bg-gray-50 font-medium text-sm"
          >
            下一页
          </button>
        </div>
      )}
    </div>
  );
};

export default News;