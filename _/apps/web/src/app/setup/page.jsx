"use client";

import React, { useState } from "react";
import { Database, CheckCircle, AlertCircle, ArrowLeft } from "lucide-react";

export default function Setup() {
  const [isSeeding, setIsSeeding] = useState(false);
  const [seedResult, setSeedResult] = useState(null);
  const [error, setError] = useState(null);

  const seedDemoData = async () => {
    setIsSeeding(true);
    setError(null);
    setSeedResult(null);

    try {
      const response = await fetch("/api/seed", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });

      if (!response.ok) {
        throw new Error("Failed to seed data");
      }

      const data = await response.json();
      setSeedResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsSeeding(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center space-x-3">
            <a href="/" className="text-gray-400 hover:text-gray-600">
              <ArrowLeft className="h-6 w-6" />
            </a>
            <Database className="h-8 w-8 text-indigo-600" />
            <h1 className="text-2xl font-bold text-gray-900">
              StudySynth Setup
            </h1>
          </div>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="bg-white rounded-xl shadow-lg p-8">
          <div className="text-center mb-8">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              Welcome to StudySynth! 🧠
            </h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              Your Emotion-Aware Adaptive Learning Platform is ready to go.
              Let's set up some demo data so you can explore all the features.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
            <div className="bg-blue-50 rounded-lg p-6">
              <h3 className="text-lg font-semibold text-blue-900 mb-3">
                🎯 What StudySynth Does
              </h3>
              <ul className="space-y-2 text-blue-800">
                <li>• Detects your emotions via webcam</li>
                <li>• Adapts lesson difficulty in real-time</li>
                <li>• Provides AI tutoring based on your mood</li>
                <li>• Tracks learning progress and analytics</li>
              </ul>
            </div>

            <div className="bg-green-50 rounded-lg p-6">
              <h3 className="text-lg font-semibold text-green-900 mb-3">
                📊 Demo Data Includes
              </h3>
              <ul className="space-y-2 text-green-800">
                <li>• Sample user with learning history</li>
                <li>• 20+ emotion detection logs</li>
                <li>• 5 lessons with progress tracking</li>
                <li>• Analytics and performance data</li>
              </ul>
            </div>
          </div>

          <div className="text-center">
            {!seedResult && !error && (
              <button
                onClick={seedDemoData}
                disabled={isSeeding}
                className="inline-flex items-center space-x-3 px-8 py-4 bg-indigo-600 text-white text-lg font-medium rounded-lg hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <Database className="h-6 w-6" />
                <span>
                  {isSeeding ? "Setting up demo data..." : "Set Up Demo Data"}
                </span>
              </button>
            )}

            {isSeeding && (
              <div className="flex items-center justify-center space-x-3 text-indigo-600">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-indigo-600"></div>
                <span>Creating your demo environment...</span>
              </div>
            )}

            {seedResult && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-6">
                <div className="flex items-center justify-center space-x-3 mb-4">
                  <CheckCircle className="h-8 w-8 text-green-600" />
                  <h3 className="text-xl font-semibold text-green-900">
                    Demo Data Created Successfully!
                  </h3>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-green-600">
                      {seedResult.stats.emotionLogs}
                    </div>
                    <div className="text-sm text-green-700">Emotion Logs</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-green-600">
                      {seedResult.stats.progressRecords}
                    </div>
                    <div className="text-sm text-green-700">Lessons</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-green-600">
                      {seedResult.stats.overallProgress}%
                    </div>
                    <div className="text-sm text-green-700">Progress</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-green-600">1</div>
                    <div className="text-sm text-green-700">Demo User</div>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-4 justify-center">
                  <a
                    href="/"
                    className="inline-flex items-center justify-center px-6 py-3 bg-indigo-600 text-white font-medium rounded-lg hover:bg-indigo-700 transition-colors"
                  >
                    Start Learning Session
                  </a>
                  <a
                    href="/dashboard"
                    className="inline-flex items-center justify-center px-6 py-3 bg-gray-600 text-white font-medium rounded-lg hover:bg-gray-700 transition-colors"
                  >
                    View Analytics Dashboard
                  </a>
                </div>
              </div>
            )}

            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-6">
                <div className="flex items-center justify-center space-x-3 mb-4">
                  <AlertCircle className="h-8 w-8 text-red-600" />
                  <h3 className="text-xl font-semibold text-red-900">
                    Setup Failed
                  </h3>
                </div>
                <p className="text-red-700 mb-4">{error}</p>
                <button
                  onClick={seedDemoData}
                  className="px-6 py-3 bg-red-600 text-white font-medium rounded-lg hover:bg-red-700 transition-colors"
                >
                  Try Again
                </button>
              </div>
            )}
          </div>

          <div className="mt-12 border-t pt-8">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              🚀 Next Steps
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="text-center">
                <div className="bg-indigo-100 rounded-full w-12 h-12 flex items-center justify-center mx-auto mb-3">
                  <span className="text-xl">📹</span>
                </div>
                <h4 className="font-medium text-gray-900 mb-2">
                  Start Learning
                </h4>
                <p className="text-sm text-gray-600">
                  Allow camera access and begin your first emotion-aware
                  learning session
                </p>
              </div>

              <div className="text-center">
                <div className="bg-indigo-100 rounded-full w-12 h-12 flex items-center justify-center mx-auto mb-3">
                  <span className="text-xl">🤖</span>
                </div>
                <h4 className="font-medium text-gray-900 mb-2">
                  Chat with AI Tutor
                </h4>
                <p className="text-sm text-gray-600">
                  Ask questions and get personalized help based on your
                  emotional state
                </p>
              </div>

              <div className="text-center">
                <div className="bg-indigo-100 rounded-full w-12 h-12 flex items-center justify-center mx-auto mb-3">
                  <span className="text-xl">📊</span>
                </div>
                <h4 className="font-medium text-gray-900 mb-2">
                  View Analytics
                </h4>
                <p className="text-sm text-gray-600">
                  Explore your emotion patterns and learning progress over time
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
