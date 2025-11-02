import sql from "@/app/api/utils/sql";

// Get lessons with optional filtering
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const difficulty = searchParams.get("difficulty");
    const contentType = searchParams.get("contentType");
    const subject = searchParams.get("subject");
    const userId = searchParams.get("userId");

    let query = "SELECT * FROM lessons WHERE 1=1";
    const params = [];
    let paramCount = 0;

    if (difficulty) {
      paramCount++;
      query += ` AND difficulty = $${paramCount}`;
      params.push(difficulty);
    }

    if (contentType) {
      paramCount++;
      query += ` AND content_type = $${paramCount}`;
      params.push(contentType);
    }

    if (subject) {
      paramCount++;
      query += ` AND subject = $${paramCount}`;
      params.push(subject);
    }

    query += " ORDER BY created_at DESC";

    const lessons = await sql(query, params);

    // If userId provided, include progress information
    if (userId) {
      for (let lesson of lessons) {
        const progress = await sql`
          SELECT completion_percentage, performance_score, completed_at
          FROM user_progress 
          WHERE user_id = ${userId} AND lesson_id = ${lesson.id}
        `;
        lesson.userProgress = progress[0] || null;
      }
    }

    return Response.json({ lessons });
  } catch (error) {
    console.error("Error fetching lessons:", error);
    return Response.json({ error: "Failed to fetch lessons" }, { status: 500 });
  }
}

// Create a new lesson
export async function POST(request) {
  try {
    const { title, difficulty, contentType, content, subject, prerequisites } =
      await request.json();

    if (!title || !difficulty || !contentType || !content) {
      return Response.json(
        {
          error: "Title, difficulty, content type, and content are required",
        },
        { status: 400 },
      );
    }

    const validDifficulties = ["easy", "medium", "hard"];
    const validContentTypes = ["video", "text", "quiz", "interactive"];

    if (!validDifficulties.includes(difficulty)) {
      return Response.json(
        {
          error: "Difficulty must be easy, medium, or hard",
        },
        { status: 400 },
      );
    }

    if (!validContentTypes.includes(contentType)) {
      return Response.json(
        {
          error: "Content type must be video, text, quiz, or interactive",
        },
        { status: 400 },
      );
    }

    const result = await sql`
      INSERT INTO lessons (title, difficulty, content_type, content, subject, prerequisites)
      VALUES (${title}, ${difficulty}, ${contentType}, ${content}, ${subject || null}, ${prerequisites || null})
      RETURNING *
    `;

    return Response.json({ lesson: result[0] }, { status: 201 });
  } catch (error) {
    console.error("Error creating lesson:", error);
    return Response.json({ error: "Failed to create lesson" }, { status: 500 });
  }
}
