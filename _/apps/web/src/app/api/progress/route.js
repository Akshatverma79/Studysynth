import sql from "@/app/api/utils/sql";

// Update user progress for a lesson
export async function POST(request) {
  try {
    const {
      userId,
      lessonId,
      completionPercentage,
      performanceScore,
      timeSpent,
    } = await request.json();

    if (!userId || !lessonId) {
      return Response.json(
        { error: "User ID and lesson ID are required" },
        { status: 400 },
      );
    }

    // Check if progress record exists
    const existingProgress = await sql`
      SELECT id FROM user_progress 
      WHERE user_id = ${userId} AND lesson_id = ${lessonId}
    `;

    let result;

    if (existingProgress.length > 0) {
      // Update existing progress
      result = await sql`
        UPDATE user_progress 
        SET 
          completion_percentage = COALESCE(${completionPercentage}, completion_percentage),
          performance_score = COALESCE(${performanceScore}, performance_score),
          time_spent = COALESCE(${timeSpent}, time_spent),
          completed_at = CASE 
            WHEN ${completionPercentage} >= 100 THEN CURRENT_TIMESTAMP 
            ELSE completed_at 
          END
        WHERE user_id = ${userId} AND lesson_id = ${lessonId}
        RETURNING *
      `;
    } else {
      // Create new progress record
      result = await sql`
        INSERT INTO user_progress (user_id, lesson_id, completion_percentage, performance_score, time_spent, completed_at)
        VALUES (
          ${userId}, 
          ${lessonId}, 
          ${completionPercentage || 0}, 
          ${performanceScore || null}, 
          ${timeSpent || 0},
          ${completionPercentage >= 100 ? new Date() : null}
        )
        RETURNING *
      `;
    }

    // Update user's overall learning progress
    const overallProgress = await sql`
      SELECT 
        COUNT(*) as total_lessons,
        COUNT(CASE WHEN completion_percentage >= 100 THEN 1 END) as completed_lessons,
        AVG(performance_score) as avg_performance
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
      progress: result[0],
      overallProgress: {
        percentage: progressPercentage,
        completedLessons: parseInt(overallProgress[0].completed_lessons),
        totalLessons: parseInt(overallProgress[0].total_lessons),
        avgPerformance: parseFloat(overallProgress[0].avg_performance) || 0,
      },
    });
  } catch (error) {
    console.error("Error updating progress:", error);
    return Response.json(
      { error: "Failed to update progress" },
      { status: 500 },
    );
  }
}

// Get user progress
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");
    const lessonId = searchParams.get("lessonId");

    if (!userId) {
      return Response.json({ error: "User ID is required" }, { status: 400 });
    }

    if (lessonId) {
      // Get progress for specific lesson
      const progress = await sql`
        SELECT up.*, l.title, l.difficulty, l.subject
        FROM user_progress up
        JOIN lessons l ON up.lesson_id = l.id
        WHERE up.user_id = ${userId} AND up.lesson_id = ${lessonId}
      `;

      return Response.json({ progress: progress[0] || null });
    } else {
      // Get all progress for user
      const allProgress = await sql`
        SELECT up.*, l.title, l.difficulty, l.subject, l.content_type
        FROM user_progress up
        JOIN lessons l ON up.lesson_id = l.id
        WHERE up.user_id = ${userId}
        ORDER BY up.created_at DESC
      `;

      // Get overall stats
      const stats = await sql`
        SELECT 
          COUNT(*) as total_lessons,
          COUNT(CASE WHEN completion_percentage >= 100 THEN 1 END) as completed_lessons,
          AVG(performance_score) as avg_performance,
          SUM(time_spent) as total_time_spent
        FROM user_progress 
        WHERE user_id = ${userId}
      `;

      return Response.json({
        progress: allProgress,
        stats: stats[0],
      });
    }
  } catch (error) {
    console.error("Error fetching progress:", error);
    return Response.json(
      { error: "Failed to fetch progress" },
      { status: 500 },
    );
  }
}
