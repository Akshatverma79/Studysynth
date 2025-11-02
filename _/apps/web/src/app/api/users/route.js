import sql from "@/app/api/utils/sql";

// Create a new user
export async function POST(request) {
  try {
    const { name, email, password } = await request.json();

    if (!name || !email) {
      return Response.json(
        { error: "Name and email are required" },
        { status: 400 },
      );
    }

    // Check if user already exists
    const existingUser = await sql`
      SELECT id FROM users WHERE email = ${email}
    `;

    if (existingUser.length > 0) {
      return Response.json(
        { error: "User with this email already exists" },
        { status: 400 },
      );
    }

    // Create new user
    const result = await sql`
      INSERT INTO users (name, email, password_hash)
      VALUES (${name}, ${email}, ${password || null})
      RETURNING id, name, email, learning_progress, current_level, created_at
    `;

    return Response.json({ user: result[0] }, { status: 201 });
  } catch (error) {
    console.error("Error creating user:", error);
    return Response.json({ error: "Failed to create user" }, { status: 500 });
  }
}

// Get user by ID
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");

    if (!userId) {
      return Response.json({ error: "User ID is required" }, { status: 400 });
    }

    const user = await sql`
      SELECT id, name, email, learning_progress, current_level, created_at, updated_at
      FROM users 
      WHERE id = ${userId}
    `;

    if (user.length === 0) {
      return Response.json({ error: "User not found" }, { status: 404 });
    }

    // Get user stats
    const stats = await sql`
      SELECT 
        COUNT(DISTINCT up.lesson_id) as lessons_attempted,
        COUNT(CASE WHEN up.completion_percentage >= 100 THEN 1 END) as lessons_completed,
        AVG(up.performance_score) as avg_performance,
        SUM(up.time_spent) as total_time_spent,
        COUNT(DISTINCT el.id) as emotion_logs_count
      FROM users u
      LEFT JOIN user_progress up ON u.id = up.user_id
      LEFT JOIN emotion_logs el ON u.id = el.user_id
      WHERE u.id = ${userId}
      GROUP BY u.id
    `;

    return Response.json({
      user: user[0],
      stats: stats[0] || {},
    });
  } catch (error) {
    console.error("Error fetching user:", error);
    return Response.json({ error: "Failed to fetch user" }, { status: 500 });
  }
}
