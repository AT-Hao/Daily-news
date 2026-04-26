import React from 'react';
import { Link } from 'react-router-dom';
import { Newspaper, Settings, Mail, ChevronRight, Clock, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

const Home = () => {
  const { user } = useAuth();

  const features = [
    {
      icon: Newspaper,
      title: '浏览新闻',
      description: '查看最新资讯，按分类筛选感兴趣的内容',
      link: '/news',
    },
    {
      icon: Settings,
      title: '个性化设置',
      description: '配置新闻偏好、邮箱和推送时间',
      link: '/settings',
    },
    {
      icon: Mail,
      title: '邮件推送',
      description: '每天定时收到精选新闻邮件',
      link: '/settings',
    },
  ];

  const stats = [
    { label: '新闻分类', value: user?.preferences?.categories?.length || 0 },
    { label: '关注关键词', value: user?.preferences?.keywords?.length || 0 },
    { label: '推送时间', value: user?.scheduleSettings?.enabled ? `${String(user.scheduleSettings.hour).padStart(2, '0')}:${String(user.scheduleSettings.minute).padStart(2, '0')}` : '未设置' },
  ];

  const isEmailConfigured = user?.emailSettings?.smtpHost;
  const isScheduleEnabled = user?.scheduleSettings?.enabled;

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {/* 欢迎区域 */}
      <div className="bg-[#171717] rounded-2xl p-8 text-white">
        <div className="flex items-start justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold mb-2">
              你好，{user?.name}
            </h1>
            <p className="text-gray-400">
              今天想看点什么新闻？
            </p>
          </div>
          <div className="hidden sm:flex items-center space-x-2 bg-white/10 px-4 py-2 rounded-full">
            <Clock className="w-4 h-4 text-gray-400" />
            <span className="text-sm text-gray-300">
              {new Date().toLocaleDateString('zh-CN', { 
                weekday: 'long', 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric' 
              })}
            </span>
          </div>
        </div>

        {/* 状态统计 */}
        <div className="grid grid-cols-3 gap-4">
          {stats.map((stat, index) => (
            <div key={index} className="bg-white/5 rounded-xl p-4">
              <div className="text-2xl font-bold mb-1">{stat.value}</div>
              <div className="text-sm text-gray-400">{stat.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* 功能卡片 */}
      <div>
        <h2 className="text-lg font-semibold text-gray-900 mb-4">快速操作</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {features.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <Link
                key={index}
                to={feature.link}
                className="group bg-white rounded-xl p-6 border border-gray-100 hover:border-gray-200 hover:shadow-sm transition-all"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center group-hover:bg-gray-200 transition-colors">
                    <Icon className="w-5 h-5 text-gray-700" />
                  </div>
                  <ChevronRight className="w-5 h-5 text-gray-300 group-hover:text-gray-500 group-hover:translate-x-1 transition-all" />
                </div>
                <h3 className="font-semibold text-gray-900 mb-1">{feature.title}</h3>
                <p className="text-sm text-gray-500">{feature.description}</p>
              </Link>
            );
          })}
        </div>
      </div>

      {/* 状态提示 */}
      <div className="space-y-4">
        {!isEmailConfigured && (
          <div className="bg-amber-50 border border-amber-100 rounded-xl p-5 flex items-start space-x-4">
            <div className="w-10 h-10 bg-amber-100 rounded-lg flex items-center justify-center flex-shrink-0">
              <Mail className="w-5 h-5 text-amber-600" />
            </div>
            <div className="flex-1">
              <h4 className="font-semibold text-amber-900 mb-1">完成邮箱配置</h4>
              <p className="text-amber-700 text-sm mb-3">
                配置你的邮箱以接收每日新闻推送
              </p>
              <Link 
                to="/settings" 
                className="inline-flex items-center text-sm font-medium text-amber-800 hover:text-amber-900"
              >
                立即设置 <ChevronRight className="w-4 h-4 ml-1" />
              </Link>
            </div>
          </div>
        )}

        {isEmailConfigured && !isScheduleEnabled && (
          <div className="bg-blue-50 border border-blue-100 rounded-xl p-5 flex items-start space-x-4">
            <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
              <Clock className="w-5 h-5 text-blue-600" />
            </div>
            <div className="flex-1">
              <h4 className="font-semibold text-blue-900 mb-1">启用自动推送</h4>
              <p className="text-blue-700 text-sm mb-3">
                设置每日推送时间，自动接收精选新闻
              </p>
              <Link 
                to="/settings" 
                className="inline-flex items-center text-sm font-medium text-blue-800 hover:text-blue-900"
              >
                设置推送时间 <ChevronRight className="w-4 h-4 ml-1" />
              </Link>
            </div>
          </div>
        )}

        {isEmailConfigured && isScheduleEnabled && (
          <div className="bg-green-50 border border-green-100 rounded-xl p-5 flex items-start space-x-4">
            <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center flex-shrink-0">
              <CheckCircle2 className="w-5 h-5 text-green-600" />
            </div>
            <div className="flex-1">
              <h4 className="font-semibold text-green-900 mb-1">配置完成</h4>
              <p className="text-green-700 text-sm">
                你将在每天 {String(user.scheduleSettings.hour).padStart(2, '0')}:{String(user.scheduleSettings.minute).padStart(2, '0')} 收到新闻推送
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Home;