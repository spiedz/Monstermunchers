/**
 * Statistics Charts Component
 * Beautiful data visualizations for server analytics
 */

import React from 'react';
import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { NginxStats } from '../services/nginxStatsService';

interface StatisticsChartsProps {
  stats: NginxStats | null;
}

// * Color palette for charts
const COLORS = {
  primary: '#FF1744',
  secondary: '#00E676',
  tertiary: '#00B0FF',
  quaternary: '#FFD600',
  success: '#4CAF50',
  warning: '#FF9800',
  error: '#F44336',
  info: '#2196F3',
  purple: '#9C27B0',
  pink: '#E91E63',
  cyan: '#00BCD4',
  teal: '#009688',
  lime: '#CDDC39',
  amber: '#FFC107',
};

const PIE_COLORS = [COLORS.primary, COLORS.secondary, COLORS.tertiary, COLORS.quaternary, COLORS.purple];

const StatisticsCharts: React.FC<StatisticsChartsProps> = ({ stats }) => {
  // * Safety check - return loading if stats is null or undefined
  if (!stats) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-gray-400">Loading charts...</p>
        </div>
      </div>
    );
  }

  // * Additional safety check - ensure all required arrays exist
  const safeStats = {
    ...stats,
    hourlyBreakdown: stats.hourlyBreakdown || [],
    topPages: stats.topPages || [],
    responseCodes: stats.responseCodes || [],
    searchQueriesList: stats.searchQueriesList || [],
    topVisitors: stats.topVisitors || [],
  };

  // * Format numbers for tooltips
  const formatNumber = (num: number): string => {
    return new Intl.NumberFormat().format(num);
  };

  // * Custom tooltip styling
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-gray-900 border border-white/20 rounded-lg p-3 shadow-xl">
          <p className="text-white font-semibold mb-1">{label}</p>
          {payload.map((entry: any, index: number) => (
            <p key={index} className="text-sm" style={{ color: entry.color }}>
              {entry.name}: <span className="font-bold">{formatNumber(entry.value)}</span>
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  // * Prepare data for hourly trend chart
  const hourlyData = safeStats.hourlyBreakdown.map((hour) => ({
    time: hour.hour,
    requests: hour.requests,
  }));

  // * Prepare data for top pages bar chart
  const topPagesData = safeStats.topPages.slice(0, 10).map((page) => ({
    page: page.path.length > 20 ? page.path.substring(0, 20) + '...' : page.path,
    fullPage: page.path,
    views: page.views,
  }));

  // * Prepare data for response codes pie chart
  const responseCodesData = safeStats.responseCodes.map((code) => ({
    name: `HTTP ${code.code}`,
    value: code.count,
    code: code.code,
  }));

  // * Prepare data for content breakdown
  const contentBreakdownData = [
    { name: 'Movies', value: safeStats.moviePages, color: COLORS.quaternary },
    { name: 'Series', value: safeStats.seriesPages, color: COLORS.pink },
    { name: 'Homepage', value: safeStats.homepageViews, color: COLORS.cyan },
  ];

  // * Calculate peak hour
  const peakHour = hourlyData.length > 0 
    ? hourlyData.reduce((max, hour) => 
        hour.requests > max.requests ? hour : max
      , hourlyData[0])
    : { time: 'N/A', requests: 0 };

  return (
    <div className="space-y-6">
      {/* Key Insights */}
      <div className="bg-gradient-to-r from-primary/20 to-secondary/20 rounded-xl p-4 border border-white/10">
        <h3 className="text-white font-semibold mb-2 flex items-center gap-2">
          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
            <path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z"/>
            <path fillRule="evenodd" d="M4 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm3 4a1 1 0 000 2h.01a1 1 0 100-2H7zm3 0a1 1 0 000 2h3a1 1 0 100-2h-3zm-3 4a1 1 0 100 2h.01a1 1 0 100-2H7zm3 0a1 1 0 100 2h3a1 1 0 100-2h-3z" clipRule="evenodd"/>
          </svg>
          📊 Key Insights
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
          <div className="text-white">
            <span className="text-gray-400">Peak Hour:</span> <span className="font-bold text-primary">{peakHour.time}</span> with <span className="font-bold">{formatNumber(peakHour.requests)}</span> requests
          </div>
          <div className="text-white">
            <span className="text-gray-400">Success Rate:</span> <span className="font-bold text-green-400">{safeStats.totalRequests > 0 ? Math.round((safeStats.responseCodes.find(c => c.code === '200')?.count || 0) / safeStats.totalRequests * 100) : 0}%</span>
          </div>
          <div className="text-white">
            <span className="text-gray-400">Most Popular:</span> <span className="font-bold text-blue-400">{safeStats.topPages[0]?.path || 'N/A'}</span>
          </div>
        </div>
      </div>

      {/* Hourly Traffic Trend - Line Chart */}
      <div className="bg-white/5 rounded-xl p-6 border border-white/10">
        <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
          <svg className="w-5 h-5 text-primary" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M3 3a1 1 0 000 2v8a2 2 0 002 2h2.586l-1.293 1.293a1 1 0 101.414 1.414L10 15.414l2.293 2.293a1 1 0 001.414-1.414L12.414 15H15a2 2 0 002-2V5a1 1 0 100-2H3zm11.707 4.707a1 1 0 00-1.414-1.414L10 9.586 8.707 8.293a1 1 0 00-1.414 0l-2 2a1 1 0 101.414 1.414L8 10.414l1.293 1.293a1 1 0 001.414 0l4-4z" clipRule="evenodd"/>
          </svg>
          📈 Hourly Traffic Trend
        </h3>
        <ResponsiveContainer width="100%" height={300}>
          <AreaChart data={hourlyData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="colorRequests" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={COLORS.primary} stopOpacity={0.8}/>
                <stop offset="95%" stopColor={COLORS.primary} stopOpacity={0.1}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
            <XAxis 
              dataKey="time" 
              stroke="rgba(255,255,255,0.5)" 
              tick={{ fill: 'rgba(255,255,255,0.7)' }}
            />
            <YAxis 
              stroke="rgba(255,255,255,0.5)" 
              tick={{ fill: 'rgba(255,255,255,0.7)' }}
            />
            <Tooltip content={<CustomTooltip />} />
            <Area 
              type="monotone" 
              dataKey="requests" 
              stroke={COLORS.primary} 
              strokeWidth={2}
              fillOpacity={1} 
              fill="url(#colorRequests)" 
              name="Requests"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Pages Bar Chart */}
        <div className="bg-white/5 rounded-xl p-6 border border-white/10">
          <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
            <svg className="w-5 h-5 text-secondary" fill="currentColor" viewBox="0 0 20 20">
              <path d="M2 11a1 1 0 011-1h2a1 1 0 011 1v5a1 1 0 01-1 1H3a1 1 0 01-1-1v-5zM8 7a1 1 0 011-1h2a1 1 0 011 1v9a1 1 0 01-1 1H9a1 1 0 01-1-1V7zM14 4a1 1 0 011-1h2a1 1 0 011 1v12a1 1 0 01-1 1h-2a1 1 0 01-1-1V4z"/>
            </svg>
            🏆 Top Pages
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={topPagesData} margin={{ top: 10, right: 10, left: 0, bottom: 60 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
              <XAxis 
                dataKey="page" 
                angle={-45}
                textAnchor="end"
                height={100}
                stroke="rgba(255,255,255,0.5)" 
                tick={{ fill: 'rgba(255,255,255,0.7)', fontSize: 11 }}
              />
              <YAxis 
                stroke="rgba(255,255,255,0.5)" 
                tick={{ fill: 'rgba(255,255,255,0.7)' }}
              />
              <Tooltip 
                content={<CustomTooltip />}
                cursor={{ fill: 'rgba(255,255,255,0.1)' }}
              />
              <Bar dataKey="views" fill={COLORS.secondary} name="Views" radius={[8, 8, 0, 0]}>
                {topPagesData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Response Codes Pie Chart */}
        <div className="bg-white/5 rounded-xl p-6 border border-white/10">
          <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
            <svg className="w-5 h-5 text-tertiary" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd"/>
            </svg>
            📊 Response Codes
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={responseCodesData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }: any) => `${name}: ${(percent * 100).toFixed(0)}%`}
                outerRadius={100}
                fill="#8884d8"
                dataKey="value"
              >
                {responseCodesData.map((entry, index) => {
                  // * Color code based on HTTP status
                  let color = COLORS.info;
                  if (entry.code === '200') color = COLORS.success;
                  else if (entry.code === '304') color = COLORS.tertiary;
                  else if (entry.code.startsWith('4')) color = COLORS.warning;
                  else if (entry.code.startsWith('5')) color = COLORS.error;
                  
                  return <Cell key={`cell-${index}`} fill={color} />;
                })}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
              <Legend 
                wrapperStyle={{ color: 'white' }}
                formatter={(value, entry: any) => (
                  <span style={{ color: 'rgba(255,255,255,0.9)' }}>{value}</span>
                )}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Content Breakdown Pie Chart */}
        <div className="bg-white/5 rounded-xl p-6 border border-white/10">
          <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
            <svg className="w-5 h-5 text-purple-400" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M3 5a2 2 0 012-2h10a2 2 0 012 2v8a2 2 0 01-2 2h-2.22l.123.489.804.804A1 1 0 0113 18H7a1 1 0 01-.707-1.707l.804-.804L7.22 15H5a2 2 0 01-2-2V5zm5.771 7H5V5h10v7H8.771z" clipRule="evenodd"/>
            </svg>
            🎬 Content Breakdown
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={contentBreakdownData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }: any) => `${name}: ${(percent * 100).toFixed(0)}%`}
                outerRadius={100}
                fill="#8884d8"
                dataKey="value"
              >
                {contentBreakdownData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
              <Legend 
                wrapperStyle={{ color: 'white' }}
                formatter={(value, entry: any) => (
                  <span style={{ color: 'rgba(255,255,255,0.9)' }}>{value}</span>
                )}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Search Queries Bar Chart */}
        {safeStats.searchQueriesList.length > 0 && (
          <div className="bg-white/5 rounded-xl p-6 border border-white/10">
            <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
              <svg className="w-5 h-5 text-amber" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clipRule="evenodd"/>
              </svg>
              🔍 Top Searches
            </h3>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart 
                data={safeStats.searchQueriesList.map(q => ({ 
                  query: decodeURIComponent(q.query).substring(0, 15), 
                  count: q.count 
                }))} 
                margin={{ top: 10, right: 10, left: 0, bottom: 60 }}
                layout="horizontal"
              >
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                <XAxis 
                  dataKey="query" 
                  angle={-45}
                  textAnchor="end"
                  height={100}
                  stroke="rgba(255,255,255,0.5)" 
                  tick={{ fill: 'rgba(255,255,255,0.7)', fontSize: 11 }}
                />
                <YAxis 
                  stroke="rgba(255,255,255,0.5)" 
                  tick={{ fill: 'rgba(255,255,255,0.7)' }}
                />
                <Tooltip 
                  content={<CustomTooltip />}
                  cursor={{ fill: 'rgba(255,255,255,0.1)' }}
                />
                <Bar dataKey="count" fill={COLORS.purple} name="Searches" radius={[8, 8, 0, 0]}>
                  {safeStats.searchQueriesList.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-primary/20 to-primary/5 rounded-lg p-4 border border-primary/20">
          <div className="text-primary text-sm font-medium mb-1">Avg. Requests/Hour</div>
          <div className="text-2xl font-bold text-white">
            {formatNumber(Math.round(stats.totalRequests / 24))}
          </div>
        </div>
        <div className="bg-gradient-to-br from-secondary/20 to-secondary/5 rounded-lg p-4 border border-secondary/20">
          <div className="text-secondary text-sm font-medium mb-1">Pages per Visitor</div>
          <div className="text-2xl font-bold text-white">
            {(stats.pageViews / stats.uniqueVisitors).toFixed(1)}
          </div>
        </div>
        <div className="bg-gradient-to-br from-tertiary/20 to-tertiary/5 rounded-lg p-4 border border-tertiary/20">
          <div className="text-tertiary text-sm font-medium mb-1">Search Rate</div>
          <div className="text-2xl font-bold text-white">
            {((stats.searchQueries / stats.pageViews) * 100).toFixed(1)}%
          </div>
        </div>
        <div className="bg-gradient-to-br from-purple-400/20 to-purple-400/5 rounded-lg p-4 border border-purple-400/20">
          <div className="text-purple-400 text-sm font-medium mb-1">Content Views</div>
          <div className="text-2xl font-bold text-white">
            {formatNumber(stats.moviePages + stats.seriesPages)}
          </div>
        </div>
      </div>
    </div>
  );
};

export default StatisticsCharts;

