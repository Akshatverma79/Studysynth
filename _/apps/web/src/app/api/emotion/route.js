import sql from "@/app/api/utils/sql";

// Log emotion and return adaptive lesson suggestion
export async function POST(request) {
  try {
    const { userId, emotion, confidence, lessonId, performance } =
      await request.json();

    if (!userId || !emotion) {
      return Response.json(
        { error: "User ID and emotion are required" },
        { status: 400 },
      );
    }

    // Log the emotion
    await sql`
      INSERT INTO emotion_logs (user_id, emotion, confidence, lesson_id)
      VALUES (${userId}, ${emotion}, ${confidence || null}, ${lessonId || null})
    `;

    // Get adaptive lesson suggestion based on emotion and performance
    const adaptiveLogic = getAdaptiveLogic(emotion, performance);

    // Find suitable lessons based on adaptive logic
    const suggestedLessons = await sql`
      SELECT * FROM lessons 
      WHERE difficulty = ${adaptiveLogic.difficulty} 
      AND content_type = ${adaptiveLogic.contentType}
      ORDER BY RANDOM()
      LIMIT 3
    `;

    return Response.json({
      success: true,
      emotion,
      adaptiveLogic,
      suggestedLessons,
      message: getEmotionMessage(emotion),
    });
  } catch (error) {
    console.error("Error processing emotion:", error);
    return Response.json(
      { error: "Failed to process emotion data" },
      { status: 500 },
    );
  }
}

// Get emotion analytics for a user
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");
    const days = parseInt(searchParams.get("days")) || 7;

    if (!userId) {
      return Response.json({ error: "User ID is required" }, { status: 400 });
    }

    // Get emotion distribution over the last N days
    const emotionStats = await sql`
      SELECT 
        emotion,
        COUNT(*) as count,
        AVG(confidence) as avg_confidence
      FROM emotion_logs 
      WHERE user_id = ${userId} 
      AND timestamp >= NOW() - INTERVAL '${days} days'
      GROUP BY emotion
      ORDER BY count DESC
    `;

    // Get emotion timeline
    const emotionTimeline = await sql`
      SELECT 
        DATE(timestamp) as date,
        emotion,
        COUNT(*) as count
      FROM emotion_logs 
      WHERE user_id = ${userId} 
      AND timestamp >= NOW() - INTERVAL '${days} days'
      GROUP BY DATE(timestamp), emotion
      ORDER BY date DESC
    `;

    return Response.json({
      emotionStats,
      emotionTimeline,
      totalLogs: emotionStats.reduce(
        (sum, stat) => sum + parseInt(stat.count),
        0,
      ),
    });
  } catch (error) {
    console.error("Error fetching emotion analytics:", error);
    return Response.json(
      { error: "Failed to fetch emotion analytics" },
      { status: 500 },
    );
  }
}

// Adaptive learning logic
function getAdaptiveLogic(emotion, performance = 50) {
  const logic = {
    difficulty: "medium",
    contentType: "text",
    message: "",
  };

  switch (emotion.toLowerCase()) {
    case "confused":
    case "sad":
      logic.difficulty = "easy";
      logic.contentType = "video";
      logic.message =
        "Let's take it step by step with some visual explanations!";
      break;

    case "bored":
      if (performance > 70) {
        logic.difficulty = "hard";
        logic.contentType = "interactive";
        logic.message =
          "You're doing great! Let's challenge you with something more engaging.";
      } else {
        logic.contentType = "quiz";
        logic.message =
          "Let's make this more interactive with some practice questions!";
      }
      break;

    case "happy":
    case "excited":
      if (performance > 80) {
        logic.difficulty = "hard";
        logic.contentType = "quiz";
        logic.message = "You're on fire! Ready for a challenge?";
      } else {
        logic.message = "Great energy! Let's keep this momentum going.";
      }
      break;

    case "neutral":
    default:
      logic.message = "Let's continue with your learning journey.";
      break;
  }

  return logic;
}

function getEmotionMessage(emotion) {
  const messages = {
    happy: "Great to see you're enjoying the learning! 😊",
    sad: "Don't worry, we'll work through this together. 💪",
    confused: "Let me help clarify things for you. 🤔",
    bored: "Let's spice things up with something more engaging! 🚀",
    excited: "Love your enthusiasm! Let's channel that energy! ⚡",
    neutral: "Ready to learn? Let's dive in! 📚",
  };

  return (
    messages[emotion.toLowerCase()] || "Let's continue learning together! 🎓"
  );
}
