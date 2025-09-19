// db.js
import pkg from "pg";
const { Client } = pkg;

import dotenv from "dotenv";

dotenv.config();

const conn = new Client({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  port: process.env.DB_PORT,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
});

// Connect to Postgres
conn
  .connect()
  .then(() => console.log("Database successfully connected"))
  .catch((err) => {
    console.error("Database connection failed ", err.stack);
    process.exit(1);
  });

export default conn;
