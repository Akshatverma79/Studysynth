"use client";

import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  BarChart3,
  Brain,
  TrendingUp,
  Clock,
  BookOpen,
  ArrowLeft,
} from "lucide-react";
import {
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  BarChart,
  Bar,
} from "recharts";

export default function Dashboard() {
  const [userId] = useState(1); // Demo user ID
  const [timeRange, setTimeRange] = useState(7); // Days

  // Fetch emotion analytics
  const { data: emotionData, isLoading: emotionLoading } = useQuery({
    queryKey: ["emotion-analytics", userId, timeRange],
    queryFn: async () => {
      const response = await fetch(
        `/api/emotion?userId=${userId}&days=${timeRange}`,
      );
      if (!response.ok) throw new Error("Failed to fetch emotion analytics");
      return response.json();
    },
  });

  // Fetch user progress
  const { data: progressData, isLoading: progressLoading } = useQuery({
    queryKey: ["user-progress", userId],
    queryFn: async () => {
      const response = await fetch(`/api/progress?userId=${userId}`);
      if (!response.ok) throw new Error("Failed to fetch progress");
      return response.json();
    },
  });

  const emotionColors = {
    happy: "#10B981",
    sad: "#3B82F6",
    confused: "#F59E0B",
    bored: "#6B7280",
    excited: "#8B5CF6",
    neutral: "#9CA3AF",
  };

  // Prepare pie chart data
  const pieData =
    emotionData?.emotionStats?.map((stat) => ({
      name: stat.emotion,
      value: parseInt(stat.count),
      color: emotionColors[stat.emotion] || "#9CA3AF",
    })) || [];

  // Prepare timeline data for line chart
  const timelineData =
    emotionData?.emotionTimeline?.reduce((acc, item) => {
      const date = item.date;
      const existingDate = acc.find((d) => d.date === date);

      if (existingDate) {
        existingDate[item.emotion] = parseInt(item.count);
      } else {
        acc.push({
          date,
          [item.emotion]: parseInt(item.count),
        });
      }

      return acc;
    }, []) || [];

  // Prepare progress data for bar chart
  const progressChartData =
    progressData?.progress?.map((item) => ({
      lesson:
        item.title.substring(0, 20) + (item.title.length > 20 ? "..." : ""),
      completion: item.completion_percentage,
      performance: item.performance_score || 0,
    })) || [];

  const isLoading = emotionLoading || progressLoading;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading analytics...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <a href="/" className="text-gray-400 hover:text-gray-600">
                <ArrowLeft className="h-6 w-6" />
              </a>
              <BarChart3 className="h-8 w-8 text-indigo-600" />
              <h1 className="text-2xl font-bold text-gray-900">
                Learning Analytics
              </h1>
            </div>

            <div className="flex items-center space-x-4">
              <select
                value={timeRange}
                onChange={(e) => setTimeRange(parseInt(e.target.value))}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value={7}>Last 7 days</option>
                <option value={14}>Last 14 days</option>
                <option value={30}>Last 30 days</option>
              </select>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-xl shadow-lg p-6">
            <div className="flex items-center">
              <Brain className="h-8 w-8 text-indigo-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">
                  Total Emotions
                </p>
                <p className="text-2xl font-bold text-gray-900">
                  {emotionData?.totalLogs || 0}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-lg p-6">
            <div className="flex items-center">
              <BookOpen className="h-8 w-8 text-green-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">
                  Lessons Attempted
                </p>
                <p className="text-2xl font-bold text-gray-900">
                  {progressData?.stats?.total_lessons || 0}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-lg p-6">
            <div className="flex items-center">
              <TrendingUp className="h-8 w-8 text-blue-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">
                  Avg Performance
                </p>
                <p className="text-2xl font-bold text-gray-900">
                  {Math.round(progressData?.stats?.avg_performance || 0)}%
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-lg p-6">
            <div className="flex items-center">
              <Clock className="h-8 w-8 text-purple-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Time Spent</p>
                <p className="text-2xl font-bold text-gray-900">
                  {Math.round(
                    (progressData?.stats?.total_time_spent || 0) / 60,
                  )}
                  m
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Emotion Distribution */}
          <div className="bg-white rounded-xl shadow-lg p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Emotion Distribution
            </h3>
            {pieData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) =>
                      `${name} ${(percent * 100).toFixed(0)}%`
                    }
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-64 flex items-center justify-center text-gray-500">
                No emotion data available for the selected period
              </div>
            )}
          </div>

          {/* Emotion Timeline */}
          <div className="bg-white rounded-xl shadow-lg p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Emotion Timeline
            </h3>
            {timelineData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={timelineData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  {Object.keys(emotionColors).map((emotion) => (
                    <Line
                      key={emotion}
                      type="monotone"
                      dataKey={emotion}
                      stroke={emotionColors[emotion]}
                      strokeWidth={2}
                      dot={{ r: 4 }}
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-64 flex items-center justify-center text-gray-500">
                No timeline data available for the selected period
              </div>
            )}
          </div>

          {/* Learning Progress */}
          <div className="bg-white rounded-xl shadow-lg p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Learning Progress
            </h3>
            {progressChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={progressChartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="lesson" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar
                    dataKey="completion"
                    fill="#10B981"
                    name="Completion %"
                  />
                  <Bar
                    dataKey="performance"
                    fill="#3B82F6"
                    name="Performance %"
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-64 flex items-center justify-center text-gray-500">
                No progress data available
              </div>
            )}
          </div>

          {/* Recent Activity */}
          <div className="bg-white rounded-xl shadow-lg p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Recent Activity
            </h3>
            <div className="space-y-4">
              {progressData?.progress?.slice(0, 5).map((item, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                >
                  <div>
                    <p className="font-medium text-gray-900">{item.title}</p>
                    <p className="text-sm text-gray-500">
                      {item.subject} • {item.difficulty}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-medium text-gray-900">
                      {item.completion_percentage}%
                    </p>
                    {item.performance_score && (
                      <p className="text-sm text-gray-500">
                        Score: {item.performance_score}%
                      </p>
                    )}
                  </div>
                </div>
              )) || (
                <div className="text-center text-gray-500 py-8">
                  No recent activity
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Insights */}
        <div className="mt-8 bg-white rounded-xl shadow-lg p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Learning Insights
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-blue-50 rounded-lg p-4">
              <h4 className="font-medium text-blue-900 mb-2">
                Most Common Emotion
              </h4>
              <p className="text-blue-700">
                {pieData.length > 0 ? (
                  <>
                    <span className="capitalize">{pieData[0].name}</span>
                    <span className="text-sm"> ({pieData[0].value} times)</span>
                  </>
                ) : (
                  "No data available"
                )}
              </p>
            </div>

            <div className="bg-green-50 rounded-lg p-4">
              <h4 className="font-medium text-green-900 mb-2">
                Completion Rate
              </h4>
              <p className="text-green-700">
                {progressData?.stats ? (
                  <>
                    {Math.round(
                      (progressData.stats.completed_lessons /
                        progressData.stats.total_lessons) *
                        100,
                    ) || 0}
                    %
                    <span className="text-sm">
                      {" "}
                      ({progressData.stats.completed_lessons} of{" "}
                      {progressData.stats.total_lessons})
                    </span>
                  </>
                ) : (
                  "No data available"
                )}
              </p>
            </div>

            <div className="bg-purple-50 rounded-lg p-4">
              <h4 className="font-medium text-purple-900 mb-2">Study Streak</h4>
              <p className="text-purple-700">
                {timelineData.length > 0
                  ? `${timelineData.length} days`
                  : "Start learning to build a streak!"}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
