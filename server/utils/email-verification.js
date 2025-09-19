import bcrypt from "bcrypt";
import conn from "../db/index.js";

// Save hashed OTP in the database
export async function saveVerificationToken(userId, otp) {
  try {
    const hashedOTP = await bcrypt.hash(otp, 10);

    await conn.query(
      `INSERT INTO email_verification_tokens (owner, token) 
       VALUES ($1, $2)`,
      [userId, hashedOTP]
    );

    return true;
  } catch (err) {
    console.error("Error saving verification token:", err.message);
    throw err;
  }
}
