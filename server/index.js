import express from "express";
import dotenv from "dotenv";
import swaggerUi from "swagger-ui-express";
import userRouter from "./routes/user.js";
import questionRouter from "./routes/question.js";
import scoreRouter from "./routes/score.js";
import { sessionMiddleware } from "./config/session.js";
import conn from "./db/index.js";

import fs from "fs";
import path from "path";
import morgan from "morgan";

const swaggerDocument = JSON.parse(
  fs.readFileSync("./swagger-output.json", "utf-8")
);

dotenv.config();

const app = express();

const __dirname = path.resolve();
const logStream = fs.createWriteStream(path.join(__dirname, "access.log"), {
  flags: "a", // append mode
});

// Log to console (dev format)
app.use(morgan("dev"));
// Log to file (combined format)
app.use(morgan("combined", { stream: logStream }));

app.use(express.json());
app.use(sessionMiddleware);
app.use("/api/user", userRouter);
app.use("/api/question", questionRouter);
app.use("/api/score", scoreRouter);

app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerDocument));

const PORT = process.env.PORT;

app.listen(PORT, () => {
  console.log(`Sucessfully running at port ${PORT}`);
});
