import sql from "@/app/api/utils/sql";

// AI Tutor endpoint - provides emotion-aware tutoring
export async function POST(request) {
  try {
    const { userId, message, emotion, lessonContext, conversationHistory } =
      await request.json();

    if (!userId || !message) {
      return Response.json(
        { error: "User ID and message are required" },
        { status: 400 },
      );
    }

    // Get user's recent emotion history for context
    const recentEmotions = await sql`
      SELECT emotion, COUNT(*) as count
      FROM emotion_logs 
      WHERE user_id = ${userId} 
      AND timestamp >= NOW() - INTERVAL '1 hour'
      GROUP BY emotion
      ORDER BY count DESC
      LIMIT 3
    `;

    // Get user's learning progress for context
    const userProgress = await sql`
      SELECT u.name, u.current_level, u.learning_progress,
             COUNT(up.id) as lessons_attempted,
             AVG(up.performance_score) as avg_performance
      FROM users u
      LEFT JOIN user_progress up ON u.id = up.user_id
      WHERE u.id = ${userId}
      GROUP BY u.id, u.name, u.current_level, u.learning_progress
    `;

    const user = userProgress[0];
    const dominantEmotion = emotion || recentEmotions[0]?.emotion || "neutral";

    // Build context-aware system prompt
    const systemPrompt = buildTutorSystemPrompt(
      dominantEmotion,
      user,
      lessonContext,
    );

    // Prepare conversation messages
    const messages = [
      { role: "system", content: systemPrompt },
      ...(conversationHistory || []),
      { role: "user", content: message },
    ];

    // Call ChatGPT API
    const response = await fetch("/integrations/chat-gpt/conversationgpt4", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        messages,
        stream: false,
      }),
    });

    if (!response.ok) {
      throw new Error("Failed to get AI response");
    }

    const aiResponse = await response.json();
    const tutorMessage = aiResponse.choices[0].message.content;

    // Log the interaction for analytics
    await sql`
      INSERT INTO emotion_logs (user_id, emotion, lesson_id, timestamp)
      VALUES (${userId}, ${"tutor_interaction"}, ${lessonContext?.lessonId || null}, CURRENT_TIMESTAMP)
    `;

    return Response.json({
      message: tutorMessage,
      emotion: dominantEmotion,
      context: {
        userLevel: user?.current_level,
        avgPerformance: user?.avg_performance,
        recentEmotions: recentEmotions.map((e) => e.emotion),
      },
    });
  } catch (error) {
    console.error("Error in AI tutor:", error);
    return Response.json(
      { error: "Failed to get tutor response" },
      { status: 500 },
    );
  }
}

function buildTutorSystemPrompt(emotion, user, lessonContext) {
  const emotionGuidance = {
    confused:
      "The student is feeling confused. Be extra patient, break down concepts into smaller steps, use simple language, and provide clear examples. Ask if they need clarification.",
    sad: "The student seems sad or discouraged. Be encouraging and supportive. Acknowledge their feelings and remind them that learning takes time. Focus on their progress and strengths.",
    bored:
      "The student appears bored. Make your explanations more engaging, use interesting examples, ask thought-provoking questions, and suggest interactive activities.",
    happy:
      "The student is in a positive mood! Maintain their enthusiasm, celebrate their progress, and feel free to introduce slightly more challenging concepts.",
    excited:
      "The student is excited to learn! Channel their energy positively, provide engaging content, and help them dive deeper into topics they're interested in.",
    neutral:
      "The student seems focused and ready to learn. Provide clear, structured explanations and adapt based on their responses.",
  };

  const basePrompt = `You are StudySynth AI Tutor, an empathetic and adaptive learning assistant. Your role is to help students learn effectively while being sensitive to their emotional state.

CURRENT STUDENT CONTEXT:
- Name: ${user?.name || "Student"}
- Learning Level: ${user?.current_level || "beginner"}
- Overall Progress: ${user?.learning_progress || 0}%
- Average Performance: ${user?.avg_performance || "N/A"}
- Current Emotion: ${emotion}

EMOTIONAL GUIDANCE:
${emotionGuidance[emotion] || emotionGuidance.neutral}

LESSON CONTEXT:
${lessonContext ? `Currently working on: ${lessonContext.title} (${lessonContext.difficulty} level, ${lessonContext.subject})` : "General learning support"}

INSTRUCTIONS:
1. Always acknowledge the student's emotional state appropriately
2. Adapt your teaching style to their current emotion and learning level
3. Provide clear, helpful explanations
4. Encourage questions and active learning
5. Be supportive and patient
6. Use examples relevant to their level
7. Keep responses concise but thorough
8. End with an encouraging note or question to keep them engaged

Remember: You're not just teaching content, you're supporting a human learner with feelings and individual needs.`;

  return basePrompt;
}
