import conn from "../db/index.js";

// CREATE question
export const createQuestion = async (req, res) => {
  try {
    const {
      question_text,
      option1,
      option2,
      option3,
      option4,
      correct_option,
    } = req.body;

    if (
      !question_text ||
      !option1 ||
      !option2 ||
      !option3 ||
      !option4 ||
      !correct_option
    ) {
      return res.status(400).json({ error: "All fields are required" });
    }

    const result = await conn.query(
      `INSERT INTO questions (question_text, option1, option2, option3, option4, correct_option)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [question_text, option1, option2, option3, option4, correct_option]
    );

    res
      .status(201)
      .json({ message: "Question created", question: result.rows[0] });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Server error" });
  }
};

// READ all questions
export const getQuestions = async (req, res) => {
  try {
    const result = await conn.query(
      "SELECT * FROM questions ORDER BY created_at DESC"
    );
    res.json({ questions: result.rows });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Server error" });
  }
};

// READ single question by ID
export const getQuestionById = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await conn.query("SELECT * FROM questions WHERE id = $1", [
      id,
    ]);

    if (result.rows.length === 0)
      return res.status(404).json({ error: "Question not found" });

    res.json({ question: result.rows[0] });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Server error" });
  }
};

// UPDATE question
export const updateQuestion = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      question_text,
      option1,
      option2,
      option3,
      option4,
      correct_option,
    } = req.body;

    const result = await conn.query(
      `UPDATE questions 
       SET question_text=$1, option1=$2, option2=$3, option3=$4, option4=$5, correct_option=$6, updated_at=CURRENT_TIMESTAMP
       WHERE id=$7 RETURNING *`,
      [question_text, option1, option2, option3, option4, correct_option, id]
    );

    if (result.rows.length === 0)
      return res.status(404).json({ error: "Question not found" });

    res.json({ message: "Question updated", question: result.rows[0] });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Server error" });
  }
};

// DELETE question
export const deleteQuestion = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await conn.query(
      "DELETE FROM questions WHERE id=$1 RETURNING *",
      [id]
    );

    if (result.rows.length === 0)
      return res.status(404).json({ error: "Question not found" });

    res.json({ message: "Question deleted", question: result.rows[0] });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Server error" });
  }
};
