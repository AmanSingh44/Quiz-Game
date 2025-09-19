import conn from "../db/index.js";

export const startGame = async (req, res) => {
  const { difficulty } = req.body;
  const userId = req.session.user.id;

  try {
    // Initialize lives based on difficulty
    let lives = 0;
    if (difficulty === "easy") lives = 3;
    else if (difficulty === "medium") lives = 2;
    else if (difficulty === "hard") lives = 0;

    // Insert a new game session into Score table
    const result = await conn.query(
      `INSERT INTO score (user_id, difficulty, lives_remaining, score, total_questions_answered, question_ids_answered, created_at)
       VALUES ($1, $2, $3, 0, 0, '{}', NOW())
       RETURNING *`,
      [userId, difficulty, lives]
    );

    const newScore = result.rows[0]; // <- This fixes the ReferenceError

    // Save session info
    req.session.game = {
      scoreId: newScore.id,
      difficulty: newScore.difficulty,
    };

    res.json({
      message: "Game started",
      game: req.session.game,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to start game" });
  }
};

export const fetchQuestion = async (req, res) => {
  try {
    // Get game session from user session
    const game = req.session.game;
    if (!game) return res.status(400).json({ error: "No active game session" });

    const { scoreId } = game;

    // Fetch already asked questions from Score table
    const sessionResult = await conn.query(
      `SELECT question_ids_answered FROM score WHERE id = $1`,
      [scoreId]
    );
    const session = sessionResult.rows[0];
    const usedIds = session.question_ids_answered || [];

    // Prepare query to fetch a random unused question
    let query;
    const params = [];

    if (usedIds.length > 0) {
      query = `
        SELECT * FROM questions 
        WHERE id != ALL($1::int[]) 
        ORDER BY RANDOM() 
        LIMIT 1
      `;
      params.push(usedIds);
    } else {
      query = `
        SELECT * FROM questions
        ORDER BY RANDOM()
        LIMIT 1
      `;
    }

    const questionResult = await conn.query(query, params);

    if (questionResult.rows.length === 0) {
      return res.json({ message: "No more questions available" });
    }

    const question = questionResult.rows[0];

    res.json({ sessionId: scoreId, question });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch question" });
  }
};

export const submitAnswer = async (req, res) => {
  const { sessionId, questionId, selectedOption } = req.body;

  try {
    // Get session
    const sessionResult = await conn.query(`SELECT * FROM score WHERE id=$1`, [
      sessionId,
    ]);
    const session = sessionResult.rows[0];
    if (!session)
      return res.status(404).json({ error: "Game session not found" });

    // Get question
    const questionResult = await conn.query(
      `SELECT * FROM questions WHERE id=$1`,
      [questionId]
    );
    const question = questionResult.rows[0];
    if (!question) return res.status(404).json({ error: "Question not found" });

    // Determine points
    const difficultyMultiplier = { easy: 1, medium: 1.5, hard: 2 }[
      session.difficulty
    ];
    const pointsPerQuestion = 10;

    let score = session.score;
    let lives = session.lives_remaining;

    if (parseInt(selectedOption) === question.correct_option) {
      score += pointsPerQuestion * difficultyMultiplier;
    } else {
      if (session.difficulty !== "hard") lives -= 1;
    }

    // Update question_ids_answered array
    const questionIds = session.question_ids_answered || [];
    questionIds.push(question.id);

    const totalAnswered = session.total_questions_answered + 1;

    // Update session
    await conn.query(
      `UPDATE score SET score=$1, lives_remaining=$2, total_questions_answered=$3, question_ids_answered=$4 WHERE id=$5`,
      [score, lives, totalAnswered, questionIds, sessionId]
    );

    res.json({ score, lives, totalAnswered });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to submit answer" });
  }
};

export const endGame = async (req, res) => {
  const { sessionId } = req.body;

  try {
    const sessionResult = await conn.query(`SELECT * FROM score WHERE id=$1`, [
      sessionId,
    ]);
    const session = sessionResult.rows[0];
    if (!session) return res.status(404).json({ error: "Session not found" });

    // Get user
    const userResult = await conn.query(`SELECT * FROM users WHERE id=$1`, [
      session.user_id,
    ]);
    const user = userResult.rows[0];

    // Update high score if necessary
    if (session.score > user.high_score) {
      await conn.query(`UPDATE users SET high_score=$1 WHERE id=$2`, [
        session.score,
        user.id,
      ]);
    }

    res.json({
      message: "Game ended",
      finalScore: session.score,
      totalAnswered: session.total_questions_answered,
      remainingLives: session.lives_remaining,
      difficulty: session.difficulty,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to end game" });
  }
};
