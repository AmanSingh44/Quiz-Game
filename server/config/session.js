import session from "express-session";

import pgSession from "connect-pg-simple";
import dotenv from "dotenv";

dotenv.config();

const PgSession = pgSession(session);
import pool from "../db/index.js";

export const sessionMiddleware = session({
  store: new PgSession({
    pool,
    tableName: "user_sessions",
  }),
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    maxAge: 24 * 60 * 60 * 1000, // 1 day
    httpOnly: true,
    secure: false, // true in production with HTTPS
  },
});
