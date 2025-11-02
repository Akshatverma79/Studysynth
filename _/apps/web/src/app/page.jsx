"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  Camera,
  Brain,
  BookOpen,
  BarChart3,
  MessageCircle,
  Play,
  Pause,
} from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

export default function StudySynthHome() {
  const [isLearning, setIsLearning] = useState(false);
  const [currentEmotion, setCurrentEmotion] = useState("neutral");
  const [emotionConfidence, setEmotionConfidence] = useState(0);
  const [currentLesson, setCurrentLesson] = useState(null);
  const [showTutor, setShowTutor] = useState(false);
  const [userId] = useState(1); // Demo user ID - in real app, get from auth

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const emotionIntervalRef = useRef(null);
  const queryClient = useQueryClient();

  // Fetch lessons
  const { data: lessonsData } = useQuery({
    queryKey: ["lessons", userId],
    queryFn: async () => {
      const response = await fetch(`/api/lessons?userId=${userId}`);
      if (!response.ok) throw new Error("Failed to fetch lessons");
      return response.json();
    },
  });

  // Emotion detection mutation
  const emotionMutation = useMutation({
    mutationFn: async (emotionData) => {
      const response = await fetch("/api/emotion", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(emotionData),
      });
      if (!response.ok) throw new Error("Failed to process emotion");
      return response.json();
    },
    onSuccess: (data) => {
      if (data.suggestedLessons && data.suggestedLessons.length > 0) {
        setCurrentLesson(data.suggestedLessons[0]);
      }
    },
  });

  // Start webcam
  const startWebcam = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480 },
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (error) {
      console.error("Error accessing webcam:", error);
      alert(
        "Unable to access webcam. Please ensure you have granted camera permissions.",
      );
    }
  }, []);

  // Stop webcam
  const stopWebcam = useCallback(() => {
    if (videoRef.current && videoRef.current.srcObject) {
      const tracks = videoRef.current.srcObject.getTracks();
      tracks.forEach((track) => track.stop());
      videoRef.current.srcObject = null;
    }
  }, []);

  // Mock emotion detection (in real app, use TensorFlow.js or face-api.js)
  const detectEmotion = useCallback(() => {
    // Simulate emotion detection
    const emotions = [
      "happy",
      "sad",
      "confused",
      "bored",
      "excited",
      "neutral",
    ];
    const randomEmotion = emotions[Math.floor(Math.random() * emotions.length)];
    const confidence = Math.random() * 0.4 + 0.6; // 60-100% confidence

    setCurrentEmotion(randomEmotion);
    setEmotionConfidence(confidence);

    // Send emotion data to backend
    emotionMutation.mutate({
      userId,
      emotion: randomEmotion,
      confidence,
      lessonId: currentLesson?.id,
      performance: 75, // Mock performance score
    });
  }, [userId, currentLesson?.id, emotionMutation]);

  // Start learning session
  const startLearning = useCallback(async () => {
    setIsLearning(true);
    await startWebcam();

    // Start emotion detection every 10 seconds
    emotionIntervalRef.current = setInterval(detectEmotion, 10000);

    // Initial emotion detection
    setTimeout(detectEmotion, 2000);
  }, [startWebcam, detectEmotion]);

  // Stop learning session
  const stopLearning = useCallback(() => {
    setIsLearning(false);
    stopWebcam();

    if (emotionIntervalRef.current) {
      clearInterval(emotionIntervalRef.current);
      emotionIntervalRef.current = null;
    }
  }, [stopWebcam]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopLearning();
    };
  }, [stopLearning]);

  const getEmotionColor = (emotion) => {
    const colors = {
      happy: "text-green-500",
      sad: "text-blue-500",
      confused: "text-yellow-500",
      bored: "text-gray-500",
      excited: "text-purple-500",
      neutral: "text-gray-400",
    };
    return colors[emotion] || "text-gray-400";
  };

  const getEmotionEmoji = (emotion) => {
    const emojis = {
      happy: "😊",
      sad: "😢",
      confused: "😕",
      bored: "😐",
      excited: "🤩",
      neutral: "😌",
    };
    return emojis[emotion] || "😌";
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Brain className="h-8 w-8 text-indigo-600" />
              <h1 className="text-2xl font-bold text-gray-900">StudySynth</h1>
              <span className="text-sm text-gray-500">
                Emotion-Aware Learning
              </span>
            </div>

            <div className="flex items-center space-x-4">
              <button
                onClick={() => setShowTutor(!showTutor)}
                className="flex items-center space-x-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
              >
                <MessageCircle className="h-4 w-4" />
                <span>AI Tutor</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Learning Area */}
          <div className="lg:col-span-2 space-y-6">
            {/* Webcam and Emotion Detection */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold text-gray-900">
                  Emotion Detection
                </h2>
                <div className="flex items-center space-x-3">
                  <span
                    className={`text-2xl ${getEmotionColor(currentEmotion)}`}
                  >
                    {getEmotionEmoji(currentEmotion)}
                  </span>
                  <div className="text-right">
                    <div
                      className={`font-medium ${getEmotionColor(currentEmotion)}`}
                    >
                      {currentEmotion}
                    </div>
                    <div className="text-sm text-gray-500">
                      {Math.round(emotionConfidence * 100)}% confidence
                    </div>
                  </div>
                </div>
              </div>

              <div className="relative bg-gray-900 rounded-lg overflow-hidden">
                <video
                  ref={videoRef}
                  autoPlay
                  muted
                  className="w-full h-64 object-cover"
                  style={{ transform: "scaleX(-1)" }} // Mirror effect
                />
                <canvas
                  ref={canvasRef}
                  className="absolute top-0 left-0 w-full h-full"
                  style={{ display: "none" }}
                />

                {!isLearning && (
                  <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center">
                    <div className="text-center text-white">
                      <Camera className="h-12 w-12 mx-auto mb-2 opacity-50" />
                      <p>Camera will activate when learning starts</p>
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-4 flex justify-center">
                {!isLearning ? (
                  <button
                    onClick={startLearning}
                    className="flex items-center space-x-2 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                  >
                    <Play className="h-5 w-5" />
                    <span>Start Learning Session</span>
                  </button>
                ) : (
                  <button
                    onClick={stopLearning}
                    className="flex items-center space-x-2 px-6 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                  >
                    <Pause className="h-5 w-5" />
                    <span>Stop Learning Session</span>
                  </button>
                )}
              </div>
            </div>

            {/* Current Lesson */}
            {currentLesson && (
              <div className="bg-white rounded-xl shadow-lg p-6">
                <div className="flex items-center space-x-3 mb-4">
                  <BookOpen className="h-6 w-6 text-indigo-600" />
                  <h2 className="text-xl font-semibold text-gray-900">
                    Current Lesson
                  </h2>
                  <span
                    className={`px-2 py-1 rounded-full text-xs font-medium ${
                      currentLesson.difficulty === "easy"
                        ? "bg-green-100 text-green-800"
                        : currentLesson.difficulty === "medium"
                          ? "bg-yellow-100 text-yellow-800"
                          : "bg-red-100 text-red-800"
                    }`}
                  >
                    {currentLesson.difficulty}
                  </span>
                </div>

                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  {currentLesson.title}
                </h3>

                <div className="bg-gray-50 rounded-lg p-4">
                  <p className="text-gray-700">{currentLesson.content}</p>
                </div>

                <div className="mt-4 flex items-center justify-between">
                  <div className="flex items-center space-x-4 text-sm text-gray-500">
                    <span>Subject: {currentLesson.subject}</span>
                    <span>Type: {currentLesson.content_type}</span>
                  </div>

                  <button className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors">
                    Continue Lesson
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Emotion Status */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Learning Status
              </h3>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-gray-600">Current Mood</span>
                  <span
                    className={`font-medium ${getEmotionColor(currentEmotion)}`}
                  >
                    {currentEmotion} {getEmotionEmoji(currentEmotion)}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-gray-600">Session Active</span>
                  <span
                    className={`font-medium ${isLearning ? "text-green-600" : "text-gray-400"}`}
                  >
                    {isLearning ? "Yes" : "No"}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-gray-600">Lessons Available</span>
                  <span className="font-medium text-gray-900">
                    {lessonsData?.lessons?.length || 0}
                  </span>
                </div>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Quick Actions
              </h3>

              <div className="space-y-3">
                <button className="w-full flex items-center space-x-3 px-4 py-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                  <BookOpen className="h-5 w-5 text-gray-600" />
                  <span className="text-gray-700">Browse Lessons</span>
                </button>

                <a
                  href="/dashboard"
                  className="w-full flex items-center space-x-3 px-4 py-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  <BarChart3 className="h-5 w-5 text-gray-600" />
                  <span className="text-gray-700">View Analytics</span>
                </a>

                <button
                  onClick={() => setShowTutor(true)}
                  className="w-full flex items-center space-x-3 px-4 py-3 bg-indigo-50 rounded-lg hover:bg-indigo-100 transition-colors"
                >
                  <MessageCircle className="h-5 w-5 text-indigo-600" />
                  <span className="text-indigo-700">Ask AI Tutor</span>
                </button>
              </div>
            </div>

            {/* Adaptive Learning Info */}
            {emotionMutation.data && (
              <div className="bg-white rounded-xl shadow-lg p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  AI Recommendation
                </h3>
                <div className="bg-blue-50 rounded-lg p-4">
                  <p className="text-blue-800 text-sm">
                    {emotionMutation.data.message}
                  </p>
                  {emotionMutation.data.adaptiveLogic && (
                    <div className="mt-2 text-xs text-blue-600">
                      Suggested: {emotionMutation.data.adaptiveLogic.difficulty}{" "}
                      difficulty,{" "}
                      {emotionMutation.data.adaptiveLogic.contentType} content
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* AI Tutor Modal */}
      {showTutor && (
        <TutorModal
          userId={userId}
          currentEmotion={currentEmotion}
          currentLesson={currentLesson}
          onClose={() => setShowTutor(false)}
        />
      )}
    </div>
  );
}

// AI Tutor Modal Component
function TutorModal({ userId, currentEmotion, currentLesson, onClose }) {
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content: `Hello! I'm your AI tutor. I can see you're feeling ${currentEmotion}. How can I help you with your learning today?`,
    },
  ]);
  const [inputMessage, setInputMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const sendMessage = async () => {
    if (!inputMessage.trim() || isLoading) return;

    const userMessage = { role: "user", content: inputMessage };
    setMessages((prev) => [...prev, userMessage]);
    setInputMessage("");
    setIsLoading(true);

    try {
      const response = await fetch("/api/tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId,
          message: inputMessage,
          emotion: currentEmotion,
          lessonContext: currentLesson,
          conversationHistory: messages,
        }),
      });

      if (!response.ok) throw new Error("Failed to get tutor response");

      const data = await response.json();
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: data.message },
      ]);
    } catch (error) {
      console.error("Error sending message:", error);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "Sorry, I encountered an error. Please try again.",
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl h-96 flex flex-col">
        <div className="flex items-center justify-between p-4 border-b">
          <h3 className="text-lg font-semibold text-gray-900">AI Tutor</h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            ✕
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((message, index) => (
            <div
              key={index}
              className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                  message.role === "user"
                    ? "bg-indigo-600 text-white"
                    : "bg-gray-100 text-gray-900"
                }`}
              >
                {message.content}
              </div>
            </div>
          ))}
          {isLoading && (
            <div className="flex justify-start">
              <div className="bg-gray-100 text-gray-900 px-4 py-2 rounded-lg">
                Thinking...
              </div>
            </div>
          )}
        </div>

        <div className="p-4 border-t">
          <div className="flex space-x-2">
            <input
              type="text"
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyPress={(e) => e.key === "Enter" && sendMessage()}
              placeholder="Ask me anything about your learning..."
              className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              disabled={isLoading}
            />
            <button
              onClick={sendMessage}
              disabled={!inputMessage.trim() || isLoading}
              className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Send
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
