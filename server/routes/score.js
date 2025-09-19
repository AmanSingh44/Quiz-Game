import express from "express";
import {
  startGame,
  fetchQuestion,
  submitAnswer,
  endGame,
} from "../controllers/score-controller.js";
import { isAuth } from "../middlewares/auth.js";

const router = express.Router();

router.post("/start", isAuth, startGame);
router.post("/question", isAuth, fetchQuestion);
router.post("/answer", isAuth, submitAnswer);
router.post("/end", isAuth, endGame);

export default router;
