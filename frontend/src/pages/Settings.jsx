import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import api from '../services/api';
import { 
  Mail, 
  Bell, 
  Tag, 
  Save, 
  Send, 
  CheckCircle2, 
  AlertCircle,
  Loader2,
  Clock,
  ChevronRight,
  ChevronDown,
  Plus,
  Trash2,
  Settings2,
  X
} from 'lucide-react';

// 分类配置
const categories = [
  { value: 'daily-news', label: '每日新闻' },
  { value: 'business', label: '商业' },
  { value: 'entertainment', label: '娱乐' },
  { value: 'general', label: '综合' },
  { value: 'health', label: '健康' },
  { value: 'science', label: '科学' },
  { value: 'sports', label: '体育' },
  { value: 'technology', label: '技术' },
];

// 邮箱服务商预设配置
const emailProviders = [
  { 
    value: '', 
    label: '自定义', 
    smtpHost: '', 
    smtpPort: 587,
    domain: ''
  },
  { 
    value: 'gmail', 
    label: 'Gmail', 
    smtpHost: 'smtp.gmail.com', 
    smtpPort: 587,
    domain: 'gmail.com',
    helpText: '需使用应用专用密码（非登录密码）'
  },
  { 
    value: 'outlook', 
    label: 'Outlook / Hotmail', 
    smtpHost: 'smtp.office365.com', 
    smtpPort: 587,
    domain: 'outlook.com',
    helpText: '使用你的邮箱密码'
  },
  { 
    value: 'qq', 
    label: 'QQ邮箱', 
    smtpHost: 'smtp.qq.com', 
    smtpPort: 465,
    domain: 'qq.com',
    helpText: '需使用授权码（非登录密码）'
  },
  { 
    value: '163', 
    label: '163邮箱', 
    smtpHost: 'smtp.163.com', 
    smtpPort: 465,
    domain: '163.com',
    helpText: '需使用授权码（非登录密码）'
  },
  { 
    value: '126', 
    label: '126邮箱', 
    smtpHost: 'smtp.126.com', 
    smtpPort: 465,
    domain: '126.com',
    helpText: '需使用授权码（非登录密码）'
  },
  { 
    value: 'yahoo', 
    label: 'Yahoo邮箱', 
    smtpHost: 'smtp.mail.yahoo.com', 
    smtpPort: 587,
    domain: 'yahoo.com',
    helpText: '需使用应用密码'
  },
];

const Settings = () => {
  const { user, refreshUser } = useAuth();
  const [activeTab, setActiveTab] = useState('preferences');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);

  const [preferences, setPreferences] = useState({
    categories: user?.preferences?.categories || ['general', 'technology', 'business'],
    keywords: user?.preferences?.keywords?.join(', ') || '',
  });

  const [emailSettings, setEmailSettings] = useState({
    smtpHost: user?.emailSettings?.smtpHost || '',
    smtpPort: user?.emailSettings?.smtpPort || 587,
    smtpUser: user?.emailSettings?.smtpUser || '',
    smtpPass: '',
    fromEmail: user?.emailSettings?.fromEmail || '',
    fromName: user?.emailSettings?.fromName || 'Daily News',
  });

  const [scheduleSettings, setScheduleSettings] = useState({
    enabled: user?.scheduleSettings?.enabled || false,
    hour: user?.scheduleSettings?.hour || 8,
    minute: user?.scheduleSettings?.minute || 0,
  });

  // 推送邮箱相关状态
  const [pushEmails, setPushEmails] = useState([]);
  const [showAddPushEmail, setShowAddPushEmail] = useState(false);
  const [newPushEmail, setNewPushEmail] = useState({ email: '', name: '' });
  const [loadingPushEmails, setLoadingPushEmails] = useState(false);
  const [testEmailTarget, setTestEmailTarget] = useState('');

  // 邮箱服务器设置展开状态
  const [showServerSettings, setShowServerSettings] = useState(false);

  const [selectedProvider, setSelectedProvider] = useState('');
  const [emailUsername, setEmailUsername] = useState('');

  // 根据用户已保存的邮箱设置自动检测服务商
  useEffect(() => {
    if (user?.emailSettings?.smtpUser) {
      const email = user.emailSettings.smtpUser;
      const domain = email.split('@')[1];
      
      // 查找匹配的服务商
      const matchedProvider = emailProviders.find(p => p.domain === domain);
      if (matchedProvider) {
        setSelectedProvider(matchedProvider.value);
        setEmailUsername(email.split('@')[0]);
      } else {
        setSelectedProvider('');
        setEmailUsername(email);
      }
    }
  }, [user?.emailSettings?.smtpUser]);

  // 加载推送邮箱列表
  useEffect(() => {
    if (activeTab === 'email') {
      loadPushEmails();
    }
  }, [activeTab]);

  const loadPushEmails = async () => {
    try {
      setLoadingPushEmails(true);
      const response = await api.get('/user/push-emails');
      setPushEmails(response.data || []);
    } catch (error) {
      console.error('加载推送邮箱列表失败:', error);
    } finally {
      setLoadingPushEmails(false);
    }
  };

  const showMessage = (text, type = 'success') => {
    setMessage({ text, type });
    setTimeout(() => setMessage(null), 5000);
  };

  const savePreferences = async () => {
    try {
      setLoading(true);
      await api.put('/user/preferences', {
        ...preferences,
        keywords: preferences.keywords.split(',').map(k => k.trim()).filter(k => k),
      });
      await refreshUser();
      showMessage('偏好设置已保存');
    } catch (error) {
      showMessage('保存失败: ' + (error.response?.data?.error || error.message), 'error');
    } finally {
      setLoading(false);
    }
  };

  const saveEmailSettings = async () => {
    try {
      setLoading(true);
      await api.put('/user/email-settings', emailSettings);
      await refreshUser();
      showMessage('邮箱设置已保存');
      setShowServerSettings(false);
    } catch (error) {
      showMessage('保存失败: ' + (error.response?.data?.error || error.message), 'error');
    } finally {
      setLoading(false);
    }
  };

  const sendTestEmail = async (targetEmail) => {
    try {
      setLoading(true);
      const response = await api.post('/email/test', { targetEmail });
      await refreshUser(); // 刷新用户信息以更新验证状态
      showMessage(`测试邮件已发送至 ${response.data?.recipient || targetEmail || '推送邮箱'}`);
    } catch (error) {
      const errorData = error.response?.data;
      const errorMsg = errorData?.message || errorData?.error || error.message;
      showMessage('发送失败: ' + errorMsg, 'error');
      console.error('邮件发送错误:', errorData);
    } finally {
      setLoading(false);
    }
  };

  const saveScheduleSettings = async () => {
    try {
      setLoading(true);
      await api.put('/user/schedule', scheduleSettings);
      await refreshUser();
      showMessage('推送计划已保存');
    } catch (error) {
      showMessage('保存失败: ' + (error.response?.data?.error || error.message), 'error');
    } finally {
      setLoading(false);
    }
  };

  // 添加推送邮箱
  const addPushEmail = async (e) => {
    e.preventDefault();
    if (!newPushEmail.email.trim()) {
      showMessage('请输入邮箱地址', 'error');
      return;
    }

    try {
      setLoading(true);
      await api.post('/user/push-emails', newPushEmail);
      await loadPushEmails();
      setNewPushEmail({ email: '', name: '' });
      setShowAddPushEmail(false);
      showMessage('推送邮箱添加成功');
    } catch (error) {
      showMessage('添加失败: ' + (error.response?.data?.error || error.message), 'error');
    } finally {
      setLoading(false);
    }
  };

  // 删除推送邮箱
  const deletePushEmail = async (id) => {
    if (!confirm('确定要删除这个推送邮箱吗？')) return;

    try {
      setLoading(true);
      await api.delete(`/user/push-emails/${id}`);
      await loadPushEmails();
      showMessage('推送邮箱已删除');
    } catch (error) {
      showMessage('删除失败: ' + (error.response?.data?.error || error.message), 'error');
    } finally {
      setLoading(false);
    }
  };

  // 切换推送邮箱状态
  const togglePushEmailStatus = async (id, currentStatus) => {
    try {
      await api.put(`/user/push-emails/${id}`, { isActive: !currentStatus });
      await loadPushEmails();
    } catch {
      showMessage('更新状态失败', 'error');
    }
  };

  const tabs = [
    { id: 'preferences', label: '新闻偏好', icon: Tag },
    { id: 'email', label: '邮箱设置', icon: Mail },
    { id: 'schedule', label: '推送计划', icon: Bell },
  ];

  // 判断邮箱设置是否已配置
  const isEmailConfigured = user?.emailSettings?.smtpHost && user?.emailSettings?.smtpUser;

  return (
    <div className="max-w-6xl mx-auto">
      <h1 className="text-2xl font-bold text-[#171717] mb-6">设置</h1>

      {message && (
        <div className={`mb-6 p-4 rounded-xl flex items-center space-x-3 ${
          message.type === 'error' 
            ? 'bg-red-50 border border-red-100 text-red-700' 
            : 'bg-green-50 border border-green-100 text-green-700'
        }`}>
          {message.type === 'error' ? (
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
          ) : (
            <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
          )}
          <span className="font-medium">{message.text}</span>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
        {/* 标签页 */}
        <div className="border-b border-gray-100">
          <div className="flex">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center space-x-2 px-6 py-4 text-sm font-medium border-b-2 transition-all ${
                    activeTab === tab.id
                      ? 'border-[#171717] text-[#171717]'
                      : 'border-transparent text-gray-500 hover:text-gray-700'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="p-6">
          {/* 新闻偏好 */}
          {activeTab === 'preferences' && (
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-3">
                  感兴趣的分类
                </label>
                <div className="flex flex-wrap gap-2">
                  {categories.map((cat) => (
                    <button
                      key={cat.value}
                      onClick={() => {
                        if (preferences.categories.includes(cat.value)) {
                          setPreferences({
                            ...preferences,
                            categories: preferences.categories.filter((c) => c !== cat.value),
                          });
                        } else {
                          setPreferences({
                            ...preferences,
                            categories: [...preferences.categories, cat.value],
                          });
                        }
                      }}
                      className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                        preferences.categories.includes(cat.value)
                          ? 'bg-[#171717] text-white'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  关键词过滤
                </label>
                <p className="text-xs text-gray-500 mb-2">用逗号分隔多个关键词</p>
                <textarea
                  value={preferences.keywords}
                  onChange={(e) => setPreferences({ ...preferences, keywords: e.target.value })}
                  placeholder="例如：人工智能, 股票, 科技"
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg focus:bg-white focus:border-[#171717] focus:ring-2 focus:ring-gray-100 transition-all"
                  rows={3}
                />
              </div>

              <button
                onClick={savePreferences}
                disabled={loading}
                className="flex items-center space-x-2 px-6 py-3 bg-[#171717] hover:bg-[#404040] text-white font-medium rounded-lg disabled:opacity-50 transition-all"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                <span>保存设置</span>
              </button>
            </div>
          )}

          {/* 邮箱设置 - 新布局 */}
          {activeTab === 'email' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* 左侧：推送邮箱列表 */}
              <div className="lg:col-span-2 space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">推送邮箱</h3>
                    <p className="text-sm text-gray-500 mt-1">设置接收新闻推送的目标邮箱地址</p>
                  </div>
                  <button
                    onClick={() => setShowAddPushEmail(true)}
                    className="flex items-center space-x-2 px-4 py-2 bg-[#171717] hover:bg-[#404040] text-white text-sm font-medium rounded-lg transition-all"
                  >
                    <Plus className="w-4 h-4" />
                    <span>添加邮箱</span>
                  </button>
                </div>

                {/* 添加新邮箱表单 */}
                {showAddPushEmail && (
                  <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
                    <div className="flex items-center justify-between mb-4">
                      <h4 className="font-medium text-gray-900">添加推送邮箱</h4>
                      <button
                        onClick={() => setShowAddPushEmail(false)}
                        className="text-gray-400 hover:text-gray-600"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                    <form onSubmit={addPushEmail} className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            邮箱地址 <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="email"
                            value={newPushEmail.email}
                            onChange={(e) => setNewPushEmail({ ...newPushEmail, email: e.target.value })}
                            placeholder="example@email.com"
                            className="w-full px-4 py-2 bg-white border border-gray-200 rounded-lg focus:border-[#171717] focus:ring-2 focus:ring-gray-100 transition-all"
                            required
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            备注名称
                          </label>
                          <input
                            type="text"
                            value={newPushEmail.name}
                            onChange={(e) => setNewPushEmail({ ...newPushEmail, name: e.target.value })}
                            placeholder="例如：工作邮箱"
                            className="w-full px-4 py-2 bg-white border border-gray-200 rounded-lg focus:border-[#171717] focus:ring-2 focus:ring-gray-100 transition-all"
                          />
                        </div>
                      </div>
                      <div className="flex gap-3">
                        <button
                          type="submit"
                          disabled={loading}
                          className="flex items-center space-x-2 px-4 py-2 bg-[#171717] hover:bg-[#404040] text-white text-sm font-medium rounded-lg disabled:opacity-50 transition-all"
                        >
                          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                          <span>保存</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowAddPushEmail(false)}
                          className="px-4 py-2 border border-gray-200 text-gray-600 text-sm font-medium rounded-lg hover:bg-gray-100 transition-all"
                        >
                          取消
                        </button>
                      </div>
                    </form>
                  </div>
                )}

                {/* 推送邮箱列表 */}
                <div className="space-y-4">
                  {/* 发送邮箱（固定展示） */}
                  {user?.emailSettings?.smtpUser && (
                    <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-xl overflow-hidden">
                      <div className="px-4 py-2 bg-blue-100/50 border-b border-blue-200">
                        <span className="text-xs font-semibold text-blue-700 uppercase tracking-wide">发件邮箱</span>
                      </div>
                      <div className="p-4 flex items-center justify-between">
                        <div className="flex items-center space-x-4">
                          <div className="w-12 h-12 rounded-full flex items-center justify-center bg-blue-500 text-white shadow-md">
                            <Mail className="w-6 h-6" />
                          </div>
                          <div>
                            <div className="flex items-center space-x-2">
                              <span className="font-semibold text-gray-900 text-lg">{user.emailSettings.smtpUser}</span>
                              <span className="px-2 py-0.5 bg-blue-500 text-white text-xs rounded-full font-medium">发送方</span>
                            </div>
                            <p className="text-sm text-gray-600 mt-0.5">用于发送新闻推送的登录邮箱</p>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          {user?.emailSettings?.isVerified ? (
                            <span className="flex items-center space-x-1 text-green-600 text-sm font-medium bg-green-50 px-3 py-1.5 rounded-lg">
                              <CheckCircle2 className="w-4 h-4" />
                              <span>已验证</span>
                            </span>
                          ) : (
                            <span className="flex items-center space-x-1 text-amber-600 text-sm font-medium bg-amber-50 px-3 py-1.5 rounded-lg">
                              <AlertCircle className="w-4 h-4" />
                              <span>未验证</span>
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* 箭头分隔 */}
                  {user?.emailSettings?.smtpUser && pushEmails.length > 0 && (
                    <div className="flex justify-center py-2">
                      <div className="flex flex-col items-center text-gray-400">
                        <span className="text-xs mt-1">推送至</span>
                        <ChevronRight className="w-6 h-6 rotate-90" />
                      </div>
                    </div>
                  )}

                  {/* 目的邮箱标题 */}
                  {(pushEmails.length > 0 || !loadingPushEmails) && (
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">收件邮箱</span>
                        <span className="px-2 py-0.5 bg-gray-100 text-gray-600 text-xs rounded-full">{pushEmails.length}个</span>
                      </div>
                    </div>
                  )}

                  {loadingPushEmails ? (
                    <div className="flex items-center justify-center py-8">
                      <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
                    </div>
                  ) : pushEmails.length === 0 ? (
                    <div className="text-center py-12 bg-gradient-to-b from-gray-50 to-white rounded-xl border border-dashed border-gray-300">
                      <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gray-100 flex items-center justify-center">
                        <Mail className="w-8 h-8 text-gray-400" />
                      </div>
                      <p className="text-gray-600 font-medium">暂无推送邮箱</p>
                      <p className="text-sm text-gray-400 mt-2">点击上方"添加邮箱"按钮添加接收推送的目标邮箱</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {pushEmails.map((item) => (
                        <div
                          key={item._id}
                          className="flex items-center justify-between p-4 bg-white border border-gray-200 rounded-xl hover:border-gray-300 hover:shadow-sm transition-all"
                        >
                          <div className="flex items-center space-x-4">
                            <div className={`w-11 h-11 rounded-full flex items-center justify-center ${
                              item.isActive 
                                ? 'bg-gradient-to-br from-green-400 to-green-500 text-white' 
                                : 'bg-gray-100 text-gray-400'
                            }`}>
                              <Mail className="w-5 h-5" />
                            </div>
                            <div>
                              <div className="flex items-center space-x-2">
                                <span className="font-medium text-gray-900">{item.email}</span>
                                {item.isActive ? (
                                  <span className="px-2 py-0.5 bg-green-100 text-green-700 text-xs rounded-full font-medium">接收中</span>
                                ) : (
                                  <span className="px-2 py-0.5 bg-gray-100 text-gray-500 text-xs rounded-full">已停用</span>
                                )}
                              </div>
                              {item.name ? (
                                <p className="text-sm text-gray-500 mt-0.5">{item.name}</p>
                              ) : (
                                <p className="text-sm text-gray-400 mt-0.5">目标邮箱</p>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center space-x-2">
                            <button
                              onClick={() => togglePushEmailStatus(item._id, item.isActive)}
                              className={`px-3 py-1.5 text-sm font-medium rounded-lg transition-all ${
                                item.isActive
                                  ? 'text-amber-600 hover:bg-amber-50'
                                  : 'text-green-600 hover:bg-green-50'
                              }`}
                            >
                              {item.isActive ? '停用' : '启用'}
                            </button>
                            <button
                              onClick={() => deletePushEmail(item._id)}
                              className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* 测试发送按钮 */}
                {isEmailConfigured && pushEmails.length > 0 && (
                  <div className="pt-4 border-t border-gray-100 space-y-3">
                    <div className="flex items-center space-x-3">
                      <select
                        value={testEmailTarget}
                        onChange={(e) => setTestEmailTarget(e.target.value)}
                        className="flex-1 px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:border-[#171717] focus:ring-2 focus:ring-gray-100"
                      >
                        <option value="">发送到第一个活跃邮箱</option>
                        {pushEmails.filter(pe => pe.isActive).map((pe) => (
                          <option key={pe._id} value={pe.email}>
                            {pe.email} {pe.name ? `(${pe.name})` : ''}
                          </option>
                        ))}
                      </select>
                      <button
                        onClick={() => sendTestEmail(testEmailTarget || undefined)}
                        disabled={loading || !pushEmails.some(pe => pe.isActive)}
                        className="flex items-center space-x-2 px-4 py-2 bg-[#171717] hover:bg-[#404040] text-white text-sm font-medium rounded-lg disabled:opacity-50 transition-all"
                      >
                        {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                        <span>发送测试</span>
                      </button>
                    </div>
                    {pushEmails.filter(pe => pe.isActive).length === 0 && (
                      <p className="text-xs text-amber-600">请至少启用一个推送邮箱</p>
                    )}
                  </div>
                )}
              </div>

              {/* 右侧：邮箱服务器设置卡片 */}
              <div className="lg:col-span-1">
                <div className="bg-gray-50 rounded-xl border border-gray-200 overflow-hidden">
                  {/* 卡片头部 */}
                  <button
                    onClick={() => setShowServerSettings(!showServerSettings)}
                    className="w-full flex items-center justify-between p-4 hover:bg-gray-100 transition-all"
                  >
                    <div className="flex items-center space-x-3">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                        isEmailConfigured ? 'bg-blue-100 text-blue-600' : 'bg-gray-200 text-gray-400'
                      }`}>
                        <Settings2 className="w-5 h-5" />
                      </div>
                      <div className="text-left">
                        <h4 className="font-medium text-gray-900">邮箱服务器</h4>
                        <p className="text-xs text-gray-500">
                          {isEmailConfigured ? '已配置' : '未配置'}
                        </p>
                      </div>
                    </div>
                    {showServerSettings ? (
                      <ChevronDown className="w-5 h-5 text-gray-400" />
                    ) : (
                      <ChevronRight className="w-5 h-5 text-gray-400" />
                    )}
                  </button>

                  {/* 展开的设置表单 */}
                  {showServerSettings && (
                    <div className="p-4 pt-0 border-t border-gray-200 space-y-4">
                      {/* 选择邮箱服务商 */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          选择邮箱服务商
                        </label>
                        <select
                          value={selectedProvider}
                          onChange={(e) => {
                            const provider = emailProviders.find(p => p.value === e.target.value);
                            setSelectedProvider(e.target.value);
                            if (provider && provider.value) {
                              setEmailSettings({
                                ...emailSettings,
                                smtpHost: provider.smtpHost,
                                smtpPort: provider.smtpPort,
                              });
                            }
                          }}
                          className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg focus:border-[#171717] focus:ring-2 focus:ring-gray-100 transition-all text-sm"
                        >
                          {emailProviders.map((provider) => (
                            <option key={provider.value} value={provider.value}>
                              {provider.label}
                            </option>
                          ))}
                        </select>
                        {selectedProvider && emailProviders.find(p => p.value === selectedProvider)?.helpText && (
                          <p className="mt-2 text-xs text-amber-600">
                            <span className="font-medium">提示：</span>
                            {emailProviders.find(p => p.value === selectedProvider)?.helpText}
                          </p>
                        )}
                      </div>

                      {/* 邮箱账号 */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          邮箱账号
                        </label>
                        <div className="flex">
                          <input
                            type="text"
                            value={emailUsername}
                            onChange={(e) => {
                              const username = e.target.value;
                              setEmailUsername(username);
                              const provider = emailProviders.find(p => p.value === selectedProvider);
                              if (provider && provider.domain) {
                                setEmailSettings({
                                  ...emailSettings,
                                  smtpUser: username ? `${username}@${provider.domain}` : '',
                                });
                              } else {
                                setEmailSettings({
                                  ...emailSettings,
                                  smtpUser: username,
                                });
                              }
                            }}
                            placeholder={selectedProvider && emailProviders.find(p => p.value === selectedProvider)?.domain 
                              ? `用户名`
                              : "完整邮箱地址"
                            }
                            className="flex-1 px-3 py-2 bg-white border border-gray-200 rounded-l-lg focus:border-[#171717] focus:ring-2 focus:ring-gray-100 transition-all text-sm"
                          />
                          {selectedProvider && emailProviders.find(p => p.value === selectedProvider)?.domain && (
                            <span className="px-3 py-2 bg-gray-100 border border-l-0 border-gray-200 rounded-r-lg text-gray-500 text-sm">
                              @{emailProviders.find(p => p.value === selectedProvider)?.domain}
                            </span>
                          )}
                        </div>
                        {emailSettings.smtpUser && (
                          <p className="mt-1 text-xs text-gray-500">
                            {emailSettings.smtpUser}
                          </p>
                        )}
                      </div>

                      {/* SMTP设置 */}
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            SMTP服务器
                          </label>
                          <input
                            type="text"
                            value={emailSettings.smtpHost}
                            onChange={(e) => setEmailSettings({ ...emailSettings, smtpHost: e.target.value })}
                            placeholder="smtp.gmail.com"
                            className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg focus:border-[#171717] focus:ring-2 focus:ring-gray-100 transition-all text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            端口
                          </label>
                          <input
                            type="number"
                            value={emailSettings.smtpPort}
                            onChange={(e) => setEmailSettings({ ...emailSettings, smtpPort: parseInt(e.target.value) })}
                            className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg focus:border-[#171717] focus:ring-2 focus:ring-gray-100 transition-all text-sm"
                          />
                        </div>
                      </div>

                      {/* 密码和发件人名称 */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          密码 / 授权码
                        </label>
                        <input
                          type="password"
                          value={emailSettings.smtpPass}
                          onChange={(e) => setEmailSettings({ ...emailSettings, smtpPass: e.target.value })}
                          placeholder="••••••••"
                          className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg focus:border-[#171717] focus:ring-2 focus:ring-gray-100 transition-all text-sm"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          发件人名称
                        </label>
                        <input
                          type="text"
                          value={emailSettings.fromName}
                          onChange={(e) => setEmailSettings({ ...emailSettings, fromName: e.target.value })}
                          placeholder="Daily News"
                          className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg focus:border-[#171717] focus:ring-2 focus:ring-gray-100 transition-all text-sm"
                        />
                      </div>

                      <button
                        onClick={saveEmailSettings}
                        disabled={loading}
                        className="w-full flex items-center justify-center space-x-2 px-4 py-2.5 bg-[#171717] hover:bg-[#404040] text-white font-medium rounded-lg disabled:opacity-50 transition-all"
                      >
                        {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                        <span>保存设置</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* 验证状态提示 */}
                {isEmailConfigured && (
                  <div className={`mt-4 p-4 rounded-xl ${
                    user?.emailSettings?.isVerified 
                      ? 'bg-green-50 border border-green-100' 
                      : 'bg-amber-50 border border-amber-100'
                  }`}>
                    <div className="flex items-start space-x-3">
                      {user?.emailSettings?.isVerified ? (
                        <>
                          <CheckCircle2 className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                          <div>
                            <p className="text-sm font-medium text-green-800">邮箱已验证</p>
                            <p className="text-xs text-green-600 mt-1">可以正常发送邮件</p>
                          </div>
                        </>
                      ) : (
                        <>
                          <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                          <div>
                            <p className="text-sm font-medium text-amber-800">邮箱未验证</p>
                            <p className="text-xs text-amber-600 mt-1">请发送测试邮件进行验证</p>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 推送计划 */}
          {activeTab === 'schedule' && (
            <div className="space-y-6">
              {!isEmailConfigured && (
                <div className="bg-amber-50 border border-amber-100 rounded-xl p-4 text-amber-800 text-sm">
                  请先完成邮箱设置并验证，才能启用自动推送。
                </div>
              )}

              <div className="flex items-center space-x-3">
                <input
                  type="checkbox"
                  checked={scheduleSettings.enabled}
                  onChange={(e) => setScheduleSettings({ ...scheduleSettings, enabled: e.target.checked })}
                  disabled={!isEmailConfigured}
                  className="w-5 h-5 rounded border-gray-300 text-[#171717] focus:ring-[#171717]"
                />
                <label className="text-sm font-medium text-gray-700">
                  启用每日自动推送
                </label>
              </div>

              {scheduleSettings.enabled && (
                <div className="bg-gray-50 rounded-xl p-5 space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-3">推送时间</label>
                    <div className="flex items-center space-x-3">
                      <Clock className="w-5 h-5 text-gray-400" />
                      <input
                        type="number"
                        min="0"
                        max="23"
                        value={scheduleSettings.hour}
                        onChange={(e) => setScheduleSettings({ ...scheduleSettings, hour: parseInt(e.target.value) || 0 })}
                        className="w-20 px-3 py-2 bg-white border border-gray-200 rounded-lg text-center font-medium"
                      />
                      <span className="text-gray-500">:</span>
                      <input
                        type="number"
                        min="0"
                        max="59"
                        value={scheduleSettings.minute}
                        onChange={(e) => setScheduleSettings({ ...scheduleSettings, minute: parseInt(e.target.value) || 0 })}
                        className="w-20 px-3 py-2 bg-white border border-gray-200 rounded-lg text-center font-medium"
                      />
                    </div>
                    <p className="text-xs text-gray-500 mt-2">
                      每天 {String(scheduleSettings.hour).padStart(2, '0')}:{String(scheduleSettings.minute).padStart(2, '0')} 自动发送
                    </p>
                  </div>
                </div>
              )}

              <button
                onClick={saveScheduleSettings}
                disabled={loading || !isEmailConfigured}
                className="flex items-center space-x-2 px-6 py-3 bg-[#171717] hover:bg-[#404040] text-white font-medium rounded-lg disabled:opacity-50 transition-all"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                <span>保存计划</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Settings;
