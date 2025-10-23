import React, { useState, useMemo } from 'react';
import { Clock, ZoomIn, ZoomOut, RotateCcw, Filter, X } from 'lucide-react';
import type { RouteEvent } from '../types';

interface TimelineProps {
  events: RouteEvent[];
}

const Timeline: React.FC<TimelineProps> = ({ events }) => {
  const [scale, setScale] = useState(1);
  const [hoveredEvent, setHoveredEvent] = useState<string | null>(null);
  const [timeRangeFilter, setTimeRangeFilter] = useState<{ start: number; end: number } | null>(null);
  const [selectionStart, setSelectionStart] = useState<number | null>(null);

  // Generate consistent color for each route
  const getRouteColor = useMemo(() => {
    const strategyColorMap = new Map<string, any>();
    // 纯数字策略使用暖色调
    const warmColors = [
      { bg: 'bg-orange-600', text: 'text-orange-600', border: 'border-orange-600' },       // 橙色
      { bg: 'bg-amber-600', text: 'text-amber-600', border: 'border-amber-600' },         // 琥珀色
      { bg: 'bg-yellow-600', text: 'text-yellow-600', border: 'border-yellow-600' },       // 黄色
      { bg: 'bg-rose-600', text: 'text-rose-600', border: 'border-rose-600' },             // 玫瑰色
      { bg: 'bg-pink-600', text: 'text-pink-600', border: 'border-pink-600' },             // 粉色
      { bg: 'bg-orange-700', text: 'text-orange-700', border: 'border-orange-700' },       // 深橙
      { bg: 'bg-amber-700', text: 'text-amber-700', border: 'border-amber-700' },         // 深琥珀
    ];
    
    // 包含英文字母的策略使用不同的冷色调
    const coolColors = [
      { bg: 'bg-blue-600', text: 'text-blue-600', border: 'border-blue-600' },       // 蓝色
      { bg: 'bg-cyan-600', text: 'text-cyan-600', border: 'border-cyan-600' },       // 青色
      { bg: 'bg-sky-600', text: 'text-sky-600', border: 'border-sky-600' },         // 天蓝
      { bg: 'bg-indigo-600', text: 'text-indigo-600', border: 'border-indigo-600' }, // 靛蓝
      { bg: 'bg-violet-600', text: 'text-violet-600', border: 'border-violet-600' }, // 紫罗兰
      { bg: 'bg-purple-600', text: 'text-purple-600', border: 'border-purple-600' }, // 紫色
      { bg: 'bg-teal-600', text: 'text-teal-600', border: 'border-teal-600' },       // 蓝绿
    ];
    
    return (route: string) => {
      // 提取策略ID (格式如: "策略ID: 1026")
      const strategyIdMatch = route.match(/策略ID:\s*(\w+)/);
      const strategyId = strategyIdMatch ? strategyIdMatch[1] : route;
      
      // 1026, 1030, 1029 使用红色
      if (['1026', '1030', '1029'].includes(strategyId)) {
        return { bg: 'bg-red-600', text: 'text-red-600', border: 'border-red-600' };
      }
      
      // 包含字母的策略使用不同的冷色调
      if (/[a-zA-Z]/.test(strategyId)) {
        if (!strategyColorMap.has(strategyId)) {
          let hash = 0;
          for (let i = 0; i < strategyId.length; i++) {
            hash = strategyId.charCodeAt(i) + ((hash << 5) - hash);
          }
          const colorIndex = Math.abs(hash) % coolColors.length;
          const color = coolColors[colorIndex];
          // 添加标识表示这是英文策略
          strategyColorMap.set(strategyId, { ...color, isEnglish: true });
        }
        return strategyColorMap.get(strategyId)!;
      }
      
      // 其他纯数字策略根据ID哈希分配暖色调
      if (!strategyColorMap.has(strategyId)) {
        let hash = 0;
        for (let i = 0; i < strategyId.length; i++) {
          hash = strategyId.charCodeAt(i) + ((hash << 5) - hash);
        }
        const colorIndex = Math.abs(hash) % warmColors.length;
        strategyColorMap.set(strategyId, warmColors[colorIndex]);
      }
      
      return strategyColorMap.get(strategyId)!;
    };
  }, []);

  // Sort events by timestamp and filter by time range
  const sortedEvents = useMemo(() => {
    let filtered = [...events].sort((a, b) => a.timestamp - b.timestamp);
    
    // Apply time range filter if set
    if (timeRangeFilter) {
      filtered = filtered.filter(
        e => e.timestamp >= timeRangeFilter.start && e.timestamp <= timeRangeFilter.end
      );
    }
    
    return filtered;
  }, [events, timeRangeFilter]);

  // Calculate time range and scale
  const timeRange = useMemo(() => {
    if (sortedEvents.length === 0) return { start: 0, end: 0, duration: 0 };
    
    const start = sortedEvents[0].timestamp;
    const end = sortedEvents[sortedEvents.length - 1].timestamp;
    const duration = end - start;
    
    return { start, end, duration };
  }, [sortedEvents]);

  // Convert timestamp to position (percentage)
  const getPosition = (timestamp: number) => {
    if (timeRange.duration === 0) return 50; // Center single event
    // Add padding: map 0-100% to 10-90%
    const normalizedPosition = ((timestamp - timeRange.start) / timeRange.duration);
    return 10 + normalizedPosition * 80;
  };

  // Format time difference
  const formatTimeDiff = (milliseconds: number) => {
    const seconds = Math.floor(milliseconds / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    
    if (hours > 0) {
      return `${hours}h ${minutes % 60}m`;
    } else if (minutes > 0) {
      return `${minutes}m ${seconds % 60}s`;
    } else if (seconds > 0) {
      return `${seconds}s`;
    } else {
      return `${milliseconds}ms`;
    }
  };

  // Generate time scale markers
  const getTimeMarkers = () => {
    if (sortedEvents.length === 0) return [];
    
    const markers = [];
    const markerCount = 10;
    
    for (let i = 0; i <= markerCount; i++) {
      // Map to 10-90% range to match event positions
      const normalizedPosition = i / markerCount;
      const position = 10 + normalizedPosition * 80;
      const timestamp = timeRange.start + (timeRange.duration * i / markerCount);
      const date = new Date(timestamp);
      
      markers.push({
        position,
        label: date.toLocaleString('zh-CN', { 
          month: '2-digit',
          day: '2-digit',
          hour: '2-digit', 
          minute: '2-digit',
          second: '2-digit'
        }).replace(/\//g, '-')
      });
    }
    
    return markers;
  };

  const timeMarkers = getTimeMarkers();

  if (events.length === 0) {
    return (
      <div className="text-center py-20">
        <div className="text-gray-400 text-xl font-semibold">暂无数据</div>
        <div className="text-gray-300 text-base mt-2">请添加行为路径记录</div>
      </div>
    );
  }

  return (
    <div className="w-full px-4 py-8">
      {/* Zoom controls */}
      <div className="flex justify-between items-center mb-6 max-w-full mx-auto">
        <div className="flex items-center gap-3">
          <Clock className="w-6 h-6 text-indigo-600" />
          <span className="text-lg font-semibold text-gray-800">
            时间跨度: {formatTimeDiff(timeRange.duration)}
          </span>
          <span className="text-sm text-gray-500">
            ({sortedEvents.length} 个事件)
          </span>
          {timeRangeFilter && (
            <div className="flex items-center gap-2 ml-4">
              <Filter className="w-4 h-4 text-orange-600" />
              <span className="text-sm text-orange-600 font-medium">时间范围已筛选</span>
              <button
                onClick={() => setTimeRangeFilter(null)}
                className="p-1 bg-orange-100 text-orange-600 rounded hover:bg-orange-200 transition-all"
                title="重置时间范围"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setScale(Math.max(0.5, scale - 0.5))}
            className="p-2 bg-white border-2 border-gray-300 rounded-lg hover:bg-gray-50 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            title="缩小"
            disabled={scale <= 0.5}
          >
            <ZoomOut className="w-5 h-5 text-gray-600" />
          </button>
          <span className="text-sm font-medium text-gray-600 min-w-16 text-center">
            {Math.round(scale * 100)}%
          </span>
          <button
            onClick={() => setScale(Math.min(5, scale + 0.5))}
            className="p-2 bg-white border-2 border-gray-300 rounded-lg hover:bg-gray-50 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            title="放大"
            disabled={scale >= 5}
          >
            <ZoomIn className="w-5 h-5 text-gray-600" />
          </button>
          <button
            onClick={() => setScale(1)}
            className="p-2 bg-white border-2 border-indigo-300 text-indigo-600 rounded-lg hover:bg-indigo-50 transition-all"
            title="重置缩放"
          >
            <RotateCcw className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Horizontal Timeline Container */}
      <div className="bg-white rounded-xl shadow-xl p-8 border-2 border-indigo-200 overflow-x-auto">
        <div style={{ width: `${800 * scale}px`, minWidth: '100%' }} className="relative">
          {/* Timeline axis */}
          <div className="relative h-80 mb-16">
            {/* Main horizontal line */}
            <div className="absolute left-0 right-0 h-0.5 bg-gray-400 rounded-full shadow-sm" style={{ top: '75%' }}></div>

            {/* Time markers */}
            {timeMarkers.map((marker, index) => (
              <div
                key={index}
                className="absolute transform -translate-x-1/2"
                style={{ left: `${marker.position}%`, top: '75%' }}
              >
                {/* Marker line */}
                <div className="absolute w-0.5 h-6 bg-gray-400 top-0 left-1/2 transform -translate-x-1/2 -translate-y-full"></div>
                {/* Marker label */}
                <div className="absolute top-8 left-1/2 transform -translate-x-1/2 whitespace-nowrap">
                  <span className="text-xs text-gray-500 font-mono">{marker.label}</span>
                </div>
              </div>
            ))}

            {/* Events */}
            {sortedEvents.map((event, index) => {
              const position = getPosition(event.timestamp);
              const colors = getRouteColor(event.route);
              const prevEvent = index > 0 ? sortedEvents[index - 1] : null;
              const timeDiff = prevEvent ? event.timestamp - prevEvent.timestamp : 0;
              const isHovered = hoveredEvent === event.id;

              return (
                <div key={event.id}>
                  {/* Time gap label */}
                  {prevEvent && timeDiff > 0 && (
                    <div
                      className="absolute transform -translate-y-1/2"
                      style={{
                        left: `${(getPosition(prevEvent.timestamp) + position) / 2}%`,
                        top: '75%'
                      }}
                    >
                      <div className="absolute -top-12 left-1/2 transform -translate-x-1/2 whitespace-nowrap">
                        <div className="px-2 py-1 bg-amber-100 border border-amber-300 rounded-md text-xs font-semibold text-amber-700">
                          ⏱ {formatTimeDiff(timeDiff)}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Event node */}
                  <div
                    className="absolute transform -translate-x-1/2 -translate-y-1/2 cursor-pointer transition-all duration-200"
                    style={{ left: `${position}%`, top: '75%' }}
                    onMouseEnter={() => setHoveredEvent(event.id)}
                    onMouseLeave={() => setHoveredEvent(null)}
                    onClick={() => {
                      if (!selectionStart) {
                        // 第一次点击：设置起点
                        setSelectionStart(event.timestamp);
                      } else {
                        // 第二次点击：设置时间范围
                        const start = Math.min(selectionStart, event.timestamp);
                        const end = Math.max(selectionStart, event.timestamp);
                        setTimeRangeFilter({ start, end });
                        setSelectionStart(null);
                      }
                    }}
                  >
                    {/* Event bubble */}
                    <div
                      className={`w-12 h-12 rounded-full ${colors.bg} shadow-xl ring-4 ring-white border-4 ${
                        selectionStart === event.timestamp ? 'border-orange-400' : 'border-white'
                      } flex items-center justify-center transition-all duration-200 ${
                        isHovered ? 'scale-150 z-50' : 'scale-100 hover:scale-125'
                      }`}
                    >
                      <span className="text-white font-bold text-xs">{index + 1}</span>
                    </div>

                    {/* Event info card */}
                    <div
                      className={`absolute left-1/2 transform -translate-x-1/2 transition-all duration-200 ${
                        isHovered ? 'opacity-100 scale-100' : 'opacity-0 scale-75 pointer-events-none'
                      }`}
                      style={{ bottom: '100%', marginBottom: '1rem' }}
                    >
                      <div className={`bg-white rounded-lg shadow-2xl p-4 border-3 ${colors.border} min-w-64 max-w-sm z-50`}>
                        <div className="space-y-2">
                          <div className={`px-3 py-1.5 ${colors.bg} text-white rounded-md font-bold text-center break-words`}>
                            {event.route}
                          </div>
                          <div className="text-sm space-y-1 break-words">
                            <div className="flex items-center gap-2">
                              <Clock className="w-4 h-4 text-gray-500" />
                              <span className="font-semibold text-gray-700">{event.date} {event.time}</span>
                            </div>
                            {event.description && (
                              <div className="text-gray-600 text-xs pt-1 border-t">
                                {event.description}
                              </div>
                            )}
                            {event.category && (
                              <div className="pt-1">
                                <span className="px-2 py-0.5 bg-gray-100 text-gray-600 rounded text-xs">
                                  {event.category}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                      {/* Arrow */}
                      <div className={`absolute left-1/2 top-full transform -translate-x-1/2 -mt-1 w-0 h-0 border-l-8 border-r-8 border-t-8 border-transparent ${colors.border.replace('border-', 'border-t-')}`}></div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Event list below timeline */}
          <div className="mt-8 space-y-2">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-gray-800">事件列表</h3>
              {!timeRangeFilter && sortedEvents.length > 1 && (
                <div className="flex items-center gap-2 text-sm">
                  {selectionStart ? (
                    <>
                      <span className="text-orange-600 font-medium">
                        🎯 已选择第一个事件，请点击第二个事件完成范围选择
                      </span>
                      <button
                        onClick={() => setSelectionStart(null)}
                        className="px-2 py-1 bg-gray-200 text-gray-700 rounded hover:bg-gray-300 transition-all text-xs"
                      >
                        取消
                      </button>
                    </>
                  ) : (
                    <span className="text-gray-500">
                      💡 提示: 点击时间轴节点或事件列表中的任意两个事件可以筛选时间范围
                    </span>
                  )}
                </div>
              )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
              {sortedEvents.map((event, index) => {
                const colors = getRouteColor(event.route);
                const isSelected = selectionStart === event.timestamp;
                return (
                  <div
                    key={event.id}
                    className={`flex items-center gap-2 p-2 bg-gray-50 rounded-lg border-2 transition-all cursor-pointer ${
                      isSelected ? 'border-orange-400 bg-orange-50' :
                      hoveredEvent === event.id ? `${colors.border} bg-indigo-50` : 'border-gray-200'
                    }`}
                    onMouseEnter={() => setHoveredEvent(event.id)}
                    onMouseLeave={() => setHoveredEvent(null)}
                    onClick={() => {
                      if (!selectionStart) {
                        // 第一次点击：设置起点
                        setSelectionStart(event.timestamp);
                      } else {
                        // 第二次点击：设置时间范围
                        const start = Math.min(selectionStart, event.timestamp);
                        const end = Math.max(selectionStart, event.timestamp);
                        setTimeRangeFilter({ start, end });
                        setSelectionStart(null);
                      }
                    }}
                  >
                    <div className={`w-6 h-6 rounded-full ${colors.bg} shadow-sm flex items-center justify-center text-white font-bold text-xs flex-shrink-0`}>
                      {index + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-sm text-gray-800 truncate">{event.route}</div>
                      <div className="text-xs text-gray-500">{event.date.slice(5)} {event.time}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Timeline;
