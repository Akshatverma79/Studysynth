import sql from "@/app/api/utils/sql";

// Seed demo data
export async function POST(request) {
  try {
    // Create demo user
    const demoUser = await sql`
      INSERT INTO users (name, email, learning_progress, current_level)
      VALUES ('Demo Student', 'demo@studysynth.com', 45, 'intermediate')
      ON CONFLICT (email) DO UPDATE SET
        name = EXCLUDED.name,
        learning_progress = EXCLUDED.learning_progress,
        current_level = EXCLUDED.current_level
      RETURNING id
    `;

    const userId = demoUser[0].id;

    // Add some sample emotion logs
    const emotions = [
      "happy",
      "confused",
      "bored",
      "excited",
      "neutral",
      "sad",
    ];
    const emotionLogs = [];

    for (let i = 0; i < 20; i++) {
      const randomEmotion =
        emotions[Math.floor(Math.random() * emotions.length)];
      const randomConfidence = Math.random() * 0.4 + 0.6; // 60-100%
      const randomDaysAgo = Math.floor(Math.random() * 7); // Last 7 days

      emotionLogs.push({
        userId,
        emotion: randomEmotion,
        confidence: randomConfidence,
        timestamp: new Date(Date.now() - randomDaysAgo * 24 * 60 * 60 * 1000),
      });
    }

    // Insert emotion logs
    for (const log of emotionLogs) {
      await sql`
        INSERT INTO emotion_logs (user_id, emotion, confidence, timestamp)
        VALUES (${log.userId}, ${log.emotion}, ${log.confidence}, ${log.timestamp})
      `;
    }

    // Get lesson IDs for progress tracking
    const lessons = await sql`SELECT id FROM lessons LIMIT 5`;

    // Add sample progress data
    for (const lesson of lessons) {
      const completion = Math.floor(Math.random() * 101); // 0-100%
      const performance = Math.floor(Math.random() * 41) + 60; // 60-100%
      const timeSpent = Math.floor(Math.random() * 1800) + 300; // 5-35 minutes

      await sql`
        INSERT INTO user_progress (user_id, lesson_id, completion_percentage, performance_score, time_spent, completed_at)
        VALUES (
          ${userId}, 
          ${lesson.id}, 
          ${completion}, 
          ${performance}, 
          ${timeSpent},
          ${completion >= 100 ? new Date() : null}
        )
        ON CONFLICT (user_id, lesson_id) DO UPDATE SET
          completion_percentage = EXCLUDED.completion_percentage,
          performance_score = EXCLUDED.performance_score,
          time_spent = EXCLUDED.time_spent,
          completed_at = EXCLUDED.completed_at
      `;
    }

    // Update user's overall progress
    const overallProgress = await sql`
      SELECT 
        COUNT(*) as total_lessons,
        COUNT(CASE WHEN completion_percentage >= 100 THEN 1 END) as completed_lessons
      FROM user_progress 
      WHERE user_id = ${userId}
    `;

    const progressPercentage = Math.round(
      (overallProgress[0].completed_lessons /
        overallProgress[0].total_lessons) *
        100,
    );

    await sql`
      UPDATE users 
      SET learning_progress = ${progressPercentage}
      WHERE id = ${userId}
    `;

    return Response.json({
      success: true,
      message: "Demo data seeded successfully",
      userId,
      stats: {
        emotionLogs: emotionLogs.length,
        progressRecords: lessons.length,
        overallProgress: progressPercentage,
      },
    });
  } catch (error) {
    console.error("Error seeding demo data:", error);
    return Response.json(
      { error: "Failed to seed demo data" },
      { status: 500 },
    );
  }
}

// Get seeding status
export async function GET(request) {
  try {
    const userCount = await sql`SELECT COUNT(*) as count FROM users`;
    const emotionCount = await sql`SELECT COUNT(*) as count FROM emotion_logs`;
    const progressCount =
      await sql`SELECT COUNT(*) as count FROM user_progress`;
    const lessonCount = await sql`SELECT COUNT(*) as count FROM lessons`;

    return Response.json({
      status: "ready",
      counts: {
        users: parseInt(userCount[0].count),
        emotions: parseInt(emotionCount[0].count),
        progress: parseInt(progressCount[0].count),
        lessons: parseInt(lessonCount[0].count),
      },
    });
  } catch (error) {
    console.error("Error checking seed status:", error);
    return Response.json(
      { error: "Failed to check seed status" },
      { status: 500 },
    );
  }
}
