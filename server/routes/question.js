import express from "express";
import { isAuth, isAdmin } from "../middlewares/auth.js";
import {
  createQuestion,
  getQuestions,
  getQuestionById,
  updateQuestion,
  deleteQuestion,
} from "../controllers/question-controller.js";

const router = express.Router();

// CRUD routes
router.post("/", isAuth, isAdmin, createQuestion);
router.get("/", getQuestions);
router.get("/:id", getQuestionById);
router.put("/:id", isAuth, isAdmin, updateQuestion);
router.delete("/:id", isAuth, isAdmin, deleteQuestion);

export default router;
