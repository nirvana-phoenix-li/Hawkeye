import React, { useState } from 'react';
import Timeline from './components/Timeline';
import { Plus, Download, Upload, Eye, Search, ChevronDown, ChevronUp } from 'lucide-react';
import type { RouteEvent } from './types';

function App() {
  const [events, setEvents] = useState<RouteEvent[]>([]);
  const [loading, setLoading] = useState(false);
  const [showQueryForm, setShowQueryForm] = useState(true);
  const [queryParams, setQueryParams] = useState({
    mobile: '18459871202',
    memberId: '',
    startTime: '2025-10-22 11:00:00',
    endTime: '2025-10-22 11:41:00'
  });
  const [showAddForm, setShowAddForm] = useState(false);
  const [newEvent, setNewEvent] = useState({
    route: '',
    date: new Date().toISOString().split('T')[0],
    time: new Date().toTimeString().split(' ')[0],
    category: 'default',
    description: ''
  });

  // 格式化日期时间
  const formatDateTime = (date: Date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hour = String(date.getHours()).padStart(2, '0');
    const minute = String(date.getMinutes()).padStart(2, '0');
    const second = String(date.getSeconds()).padStart(2, '0');
    return `${year}-${month}-${day} ${hour}:${minute}:${second}`;
  };

  // 设置当前时间为结束时间
  const setCurrentEndTime = () => {
    setQueryParams({
      ...queryParams,
      endTime: formatDateTime(new Date())
    });
  };

  // 快速设置时间范围
  const handleQuickTimeRange = (hours: number) => {
    if (!queryParams.endTime) {
      alert('请先选择结束时间');
      return;
    }
    
    try {
      const endDate = new Date(queryParams.endTime);
      const startDate = new Date(endDate.getTime() - hours * 60 * 60 * 1000);
      
      setQueryParams({
        ...queryParams,
        startTime: formatDateTime(startDate)
      });
    } catch (error) {
      alert('结束时间格式不正确，请使用格式：yyyy-MM-dd HH:mm:ss');
    }
  };

  // 快速设置从现在往前推的时间范围
  const handleQuickTimeRangeFromNow = (hours: number) => {
    const endDate = new Date();
    const startDate = new Date(endDate.getTime() - hours * 60 * 60 * 1000);
    
    setQueryParams({
      ...queryParams,
      endTime: formatDateTime(endDate),
      startTime: formatDateTime(startDate)
    });
  };

  // 查询数据
  const handleQuery = async () => {
    if ((!queryParams.mobile && !queryParams.memberId) || !queryParams.startTime || !queryParams.endTime) {
      alert('请至少填写手机号或会员ID，以及时间范围');
      return;
    }

    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (queryParams.mobile) params.append('mobile', queryParams.mobile);
      if (queryParams.memberId) params.append('memberId', queryParams.memberId);
      
      // 确保时间格式包含秒数
      const startTime = queryParams.startTime.length === 16 ? `${queryParams.startTime}:00` : queryParams.startTime;
      const endTime = queryParams.endTime.length === 16 ? `${queryParams.endTime}:00` : queryParams.endTime;
      
      params.append('startTime', startTime);
      params.append('endTime', endTime);

      console.log('查询参数:', { startTime, endTime });
      
      const response = await fetch(`/api/queryMemberTrace?${params.toString()}`);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      
      // 将API数据转换为RouteEvent格式
      const formattedEvents: RouteEvent[] = (Array.isArray(data) ? data : (data.data || [])).map((item: any, index: number) => {
        const timestamp = new Date(item.requestTime || item.timestamp || item.time).getTime();
        const date = new Date(timestamp);
        
        // 格式化时间，包含毫秒
        const hours = String(date.getHours()).padStart(2, '0');
        const minutes = String(date.getMinutes()).padStart(2, '0');
        const seconds = String(date.getSeconds()).padStart(2, '0');
        const milliseconds = String(date.getMilliseconds()).padStart(3, '0');
        const timeWithMs = `${hours}:${minutes}:${seconds}.${milliseconds}`;
        
        return {
          id: item.id || `${index}`,
          route: `策略ID: ${item.strategyId || '未知'}`,
          date: date.toISOString().split('T')[0],
          time: timeWithMs,
          timestamp: timestamp,
          category: 'strategy',
          description: `会员ID: ${item.memberId || '未知'} | 手机号: ${item.mobile || '未知'}`
        };
      });

      setEvents(formattedEvents);
      console.log(`成功获取 ${formattedEvents.length} 条记录`);
    } catch (error) {
      console.error('查询失败:', error);
      alert(`查询失败: ${error instanceof Error ? error.message : '未知错误'}`);
    } finally {
      setLoading(false);
    }
  };

  const handleAddEvent = () => {
    if (!newEvent.route) {
      alert('请输入路由名称');
      return;
    }

    const event: RouteEvent = {
      id: Date.now().toString(),
      route: newEvent.route,
      date: newEvent.date,
      time: newEvent.time,
      timestamp: new Date(`${newEvent.date}T${newEvent.time}`).getTime(),
      category: newEvent.category,
      description: newEvent.description
    };

    setEvents([event, ...events]);
    setShowAddForm(false);
    setNewEvent({
      route: '',
      date: new Date().toISOString().split('T')[0],
      time: new Date().toTimeString().split(' ')[0],
      category: 'default',
      description: ''
    });
  };

  const handleExport = () => {
    const dataStr = JSON.stringify(events, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `hawkeye-timeline-${Date.now()}.json`;
    link.click();
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target?.result as string);
        setEvents(data);
        alert('导入成功！');
      } catch (error) {
        alert('导入失败，请确保文件格式正确');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50">
      {/* Header */}
      <header className="bg-white shadow-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-indigo-600 to-purple-600 rounded-lg flex items-center justify-center shadow-lg">
                <Eye className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                  Hawkeye
                </h1>
                <p className="text-sm text-gray-500">行为路径时间线</p>
              </div>
            </div>
            
            <div className="flex gap-3">
              <button
                onClick={() => setShowQueryForm(!showQueryForm)}
                className="flex items-center gap-2 px-4 py-2 bg-white border-2 border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-all duration-200"
                title={showQueryForm ? '隐藏查询参数' : '显示查询参数'}
              >
                {showQueryForm ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                参数
              </button>
              <button
                onClick={handleQuery}
                disabled={loading}
                className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-green-600 to-teal-600 text-white rounded-lg hover:shadow-lg transition-all duration-200 hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Search className="w-5 h-5" />
                {loading ? '查询中...' : '查询数据'}
              </button>
              <button
                onClick={() => setShowAddForm(!showAddForm)}
                className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-lg hover:shadow-lg transition-all duration-200 hover:scale-105"
              >
                <Plus className="w-5 h-5" />
                添加记录
              </button>
              
              <button
                onClick={handleExport}
                className="flex items-center gap-2 px-4 py-2 bg-white border-2 border-indigo-200 text-indigo-600 rounded-lg hover:bg-indigo-50 transition-all duration-200"
              >
                <Download className="w-5 h-5" />
                导出
              </button>
              
              <label className="flex items-center gap-2 px-4 py-2 bg-white border-2 border-purple-200 text-purple-600 rounded-lg hover:bg-purple-50 transition-all duration-200 cursor-pointer">
                <Upload className="w-5 h-5" />
                导入
                <input
                  type="file"
                  accept=".json"
                  onChange={handleImport}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          {/* Query form */}
          {showQueryForm && (
            <div className="mt-6 p-6 bg-gradient-to-br from-green-50 to-teal-50 rounded-lg border-2 border-green-200 animate-slide-in">
              <h3 className="text-lg font-semibold mb-4 text-gray-800">
                查询参数 
                <span className="text-sm font-normal text-gray-600"> （手机号和会员ID至少填写一项，点击时间框可选择日期时间）</span>
              </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  手机号
                </label>
                <input
                  type="text"
                  value={queryParams.mobile}
                  onChange={(e) => setQueryParams({ ...queryParams, mobile: e.target.value })}
                  placeholder="例如: 18459871202"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  会员ID
                </label>
                <input
                  type="text"
                  value={queryParams.memberId}
                  onChange={(e) => setQueryParams({ ...queryParams, memberId: e.target.value })}
                  placeholder="例如: 441391842669624643"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  开始时间 *
                </label>
                <input
                  type="datetime-local"
                  value={queryParams.startTime ? queryParams.startTime.replace(' ', 'T').slice(0, 19) : ''}
                  onChange={(e) => {
                    const value = e.target.value ? e.target.value.replace('T', ' ') : '';
                    setQueryParams({ ...queryParams, startTime: value });
                  }}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  step="1"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  结束时间 *
                </label>
                <div className="flex gap-2">
                  <input
                    type="datetime-local"
                    value={queryParams.endTime ? queryParams.endTime.replace(' ', 'T').slice(0, 19) : ''}
                    onChange={(e) => {
                      const value = e.target.value ? e.target.value.replace('T', ' ') : '';
                      setQueryParams({ ...queryParams, endTime: value });
                    }}
                    className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    step="1"
                  />
                  <button
                    onClick={setCurrentEndTime}
                    className="px-3 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-all whitespace-nowrap text-sm font-medium"
                    title="设置为当前时间"
                  >
                    现在
                  </button>
                </div>
              </div>
            </div>
            
            {/* Quick time range selection */}
            <div className="mt-4 pt-4 border-t border-green-300 space-y-3">
              <div>
                <div className="flex items-center gap-3 flex-wrap">
                  <span className="text-sm font-medium text-gray-700">根据结束时间推算：</span>
                  <button
                    onClick={() => handleQuickTimeRange(1)}
                    className="px-3 py-1.5 bg-white border-2 border-green-300 text-green-700 rounded-lg hover:bg-green-100 transition-all text-sm font-medium"
                  >
                    1小时
                  </button>
                  <button
                    onClick={() => handleQuickTimeRange(3)}
                    className="px-3 py-1.5 bg-white border-2 border-green-300 text-green-700 rounded-lg hover:bg-green-100 transition-all text-sm font-medium"
                  >
                    3小时
                  </button>
                  <button
                    onClick={() => handleQuickTimeRange(6)}
                    className="px-3 py-1.5 bg-white border-2 border-green-300 text-green-700 rounded-lg hover:bg-green-100 transition-all text-sm font-medium"
                  >
                    6小时
                  </button>
                  <button
                    onClick={() => handleQuickTimeRange(12)}
                    className="px-3 py-1.5 bg-white border-2 border-green-300 text-green-700 rounded-lg hover:bg-green-100 transition-all text-sm font-medium"
                  >
                    12小时
                  </button>
                  <button
                    onClick={() => handleQuickTimeRange(24)}
                    className="px-3 py-1.5 bg-white border-2 border-green-300 text-green-700 rounded-lg hover:bg-green-100 transition-all text-sm font-medium"
                  >
                    24小时
                  </button>
                </div>
                <div className="mt-1 text-xs text-gray-500">
                  💡 先选择或填写结束时间，点击按钮自动计算开始时间
                </div>
              </div>

              <div>
                <div className="flex items-center gap-3 flex-wrap">
                  <span className="text-sm font-medium text-gray-700">从现在往前推：</span>
                  <button
                    onClick={() => handleQuickTimeRangeFromNow(1)}
                    className="px-3 py-1.5 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-all text-sm font-medium"
                  >
                    最近1小时
                  </button>
                  <button
                    onClick={() => handleQuickTimeRangeFromNow(3)}
                    className="px-3 py-1.5 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-all text-sm font-medium"
                  >
                    最近3小时
                  </button>
                  <button
                    onClick={() => handleQuickTimeRangeFromNow(6)}
                    className="px-3 py-1.5 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-all text-sm font-medium"
                  >
                    最近6小时
                  </button>
                  <button
                    onClick={() => handleQuickTimeRangeFromNow(24)}
                    className="px-3 py-1.5 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-all text-sm font-medium"
                  >
                    最近24小时
                  </button>
                  <button
                    onClick={() => handleQuickTimeRangeFromNow(72)}
                    className="px-3 py-1.5 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-all text-sm font-medium"
                  >
                    最近3天
                  </button>
                  <button
                    onClick={() => handleQuickTimeRangeFromNow(168)}
                    className="px-3 py-1.5 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-all text-sm font-medium"
                  >
                    最近7天
                  </button>
                </div>
                <div className="mt-1 text-xs text-gray-500">
                  ⚡ 一键设置结束时间为现在，并自动计算开始时间
                </div>
              </div>
            </div>
            </div>
          )}

          {/* Add form */}
          {showAddForm && (
            <div className="mt-6 p-6 bg-gray-50 rounded-lg border-2 border-indigo-100 animate-slide-in">
              <h3 className="text-lg font-semibold mb-4 text-gray-800">添加新记录</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    路由名称 *
                  </label>
                  <input
                    type="text"
                    value={newEvent.route}
                    onChange={(e) => setNewEvent({ ...newEvent, route: e.target.value })}
                    placeholder="例如: order, payment, user/profile"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    分类
                  </label>
                  <select
                    value={newEvent.category}
                    onChange={(e) => setNewEvent({ ...newEvent, category: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  >
                    <option value="default">默认</option>
                    <option value="order">订单</option>
                    <option value="payment">支付</option>
                    <option value="user">用户</option>
                    <option value="system">系统</option>
                    <option value="error">错误</option>
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    日期
                  </label>
                  <input
                    type="date"
                    value={newEvent.date}
                    onChange={(e) => setNewEvent({ ...newEvent, date: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    时间
                  </label>
                  <input
                    type="time"
                    step="1"
                    value={newEvent.time}
                    onChange={(e) => setNewEvent({ ...newEvent, time: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  />
                </div>
                
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    描述
                  </label>
                  <textarea
                    value={newEvent.description}
                    onChange={(e) => setNewEvent({ ...newEvent, description: e.target.value })}
                    placeholder="添加描述信息（可选）"
                    rows={3}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  />
                </div>
              </div>
              
              <div className="flex gap-3 mt-4">
                <button
                  onClick={handleAddEvent}
                  className="px-6 py-2 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-lg hover:shadow-lg transition-all duration-200"
                >
                  确认添加
                </button>
                <button
                  onClick={() => setShowAddForm(false)}
                  className="px-6 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-all duration-200"
                >
                  取消
                </button>
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Main content */}
      <main className="py-8">
        <Timeline events={events} />
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-200 mt-16">
        <div className="max-w-7xl mx-auto px-4 py-6 text-center text-gray-600 text-sm">
          <p>Hawkeye Timeline - 优雅地追踪和展示行为路径</p>
        </div>
      </footer>
    </div>
  );
}

export default App;

