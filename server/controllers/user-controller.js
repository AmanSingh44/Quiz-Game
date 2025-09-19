import bcrypt from "bcrypt";

import conn from "../db/index.js";
import generateOTP from "../utils/otp.js";
import nodemailer from "nodemailer";
import { saveVerificationToken } from "../utils/email-verification.js";
import dotenv from "dotenv";

dotenv.config();

import cloudinary from "cloudinary";

cloudinary.config({
  cloud_name: process.env.CLOUD_NAME,
  api_key: process.env.CLOUD_API_KEY,
  api_secret: process.env.CLOUD_API_SECRET,
  secure: true,
});

export const register = async (req, res) => {
  try {
    const { username, email, password } = req.body;

    const existingUser = await conn.query(
      "SELECT * FROM users WHERE email = $1",
      [email]
    );
    if (existingUser.rows.length > 0) {
      return res.status(401).json({ error: "This email is already in use" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const userQuery = `
      INSERT INTO users (username, email, password) 
      VALUES ($1, $2, $3) 
      RETURNING *;
    `;
    const userValues = [username, email, hashedPassword];
    const result = await conn.query(userQuery, userValues);
    const newUser = result.rows[0];

    const OTP = generateOTP();

    await saveVerificationToken(newUser.id, OTP);

    console.log(newUser.email);

    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: "travelharbor076@gmail.com",
        pass: "ejojzmlkgqjusbet",
      },
    });

    await transporter.sendMail({
      from: "travelharbor076@gmail.com",
      to: email,
      subject: "Email Verification",
      html: `
        <p>Your Verification OTP</p>
        <h1>${OTP}</h1>
      `,
    });

    res.status(201).json({
      user: {
        id: newUser.id,
        username: newUser.username,
        email: newUser.email,
      },
      message:
        "User registered successfully. OTP has been sent to your email for verification.",
    });
  } catch (err) {
    console.error("Register Error:", err.message);
    res.status(500).json({ error: "Server error" });
  }
};

export const verifyEmail = async (req, res) => {
  const { userId, OTP } = req.body;

  try {
    const userResult = await conn.query("SELECT * FROM users WHERE id = $1", [
      userId,
    ]);
    const user = userResult.rows[0];

    if (!user) return res.status(404).json({ error: "User not found" });
    if (user.is_verified)
      return res.json({ error: "User is already verified" });

    const tokenResult = await conn.query(
      "SELECT * FROM email_verification_tokens WHERE owner = $1 ORDER BY created_at DESC LIMIT 1",
      [userId]
    );
    const tokenRow = tokenResult.rows[0];
    if (!tokenRow) return res.status(404).json({ error: "Token not found" });

    const isMatched = await bcrypt.compare(OTP, tokenRow.token);
    if (!isMatched) {
      return res.status(400).json({ error: "Please submit a valid OTP" });
    }

    await conn.query("UPDATE users SET is_verified = true WHERE id = $1", [
      userId,
    ]);

    await conn.query("DELETE FROM email_verification_tokens WHERE id = $1", [
      tokenRow.id,
    ]);

    req.session.user = {
      id: user.id,
      email: user.email,
      role: user.role,
    };

    res.json({
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        isVerified: true,
        role: user.role,
      },
      message: "Your email has been verified and you are now logged in!",
    });
  } catch (err) {
    console.error("Verify Email Error:", err);
    res.status(500).json({ error: "Server error" });
  }
};

export const login = async (req, res) => {
  const { email, password } = req.body;

  try {
    const result = await conn.query("SELECT * FROM users WHERE email = $1", [
      email,
    ]);
    const user = result.rows[0];

    if (!user) {
      return res.status(400).json({ error: "User not found" });
    }

    if (!user.is_verified) {
      return res
        .status(400)
        .json({ error: "Please verify your email before logging in" });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ error: "Invalid password" });
    }

    req.session.user = {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
      isVerified: user.isVerified,
    };

    res.json({
      message: "Login successful",
      user: req.session.user,
    });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ error: "Server error during login" });
  }
};

export const logout = (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      console.error("Logout error:", err);
      return res.status(500).json({ error: "Failed to log out" });
    }

    res.clearCookie("connect.sid", {
      path: "/",
    });

    res.json({ message: "Logged out successfully" });
  });
};

export const forgetPassword = async (req, res) => {
  const { email } = req.body;

  if (!email) {
    return res.json({ error: "Email is missing" });
  }

  try {
    // check if user exists
    const result = await conn.query("SELECT * FROM users WHERE email = $1", [
      email,
    ]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "User not found" });
    }

    const user = result.rows[0];

    // generate reset link with user id (you could also use a token table for extra security)
    const resetPasswordUrl = `http://localhost:5173/reset-password?token=id=${user.id}`;

    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: "travelharbor076@gmail.com",
        pass: "ejojzmlkgqjusbet",
      },
    });

    await transporter.sendMail({
      from: "travelharbor076@gmail.com",
      to: user.email,
      subject: "Reset Password Link",
      html: `
        <p>Click here to reset your password:</p>
        <a href="${resetPasswordUrl}">Change Password</a>
      `,
    });

    res.json({ message: "Link sent to your email" });
  } catch (err) {
    console.error("Forget Password error:", err.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const resetPassword = async (req, res) => {
  const { newPassword, userId } = req.body;

  if (!userId || !newPassword) {
    return res.status(400).json({ error: "Missing userId or new password" });
  }

  try {
    // get the user by id
    const result = await conn.query("SELECT * FROM users WHERE id = $1", [
      userId,
    ]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "User not found" });
    }

    const user = result.rows[0];

    // check if new password is same as old one
    const isSame = await bcrypt.compare(newPassword, user.password);
    if (isSame) {
      return res.json({
        error: "The new password must be different from the old one",
      });
    }

    // hash the new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // update in database
    await conn.query("UPDATE users SET password = $1 WHERE id = $2", [
      hashedPassword,
      userId,
    ]);

    res.json({ message: "Password changed successfully" });
  } catch (err) {
    console.error("Reset password error:", err.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const changeName = async (req, res) => {
  const { userId, newName } = req.body;

  if (!userId || !newName) {
    return res.status(400).json({ error: "Missing userId or newName" });
  }

  try {
    // check if user exists
    const result = await conn.query("SELECT * FROM users WHERE id = $1", [
      userId,
    ]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "User not found" });
    }

    // update the username
    await conn.query("UPDATE users SET username = $1 WHERE id = $2", [
      newName,
      userId,
    ]);

    res.json({ message: "Username updated successfully" });
  } catch (err) {
    console.error("Change name error:", err.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const changeProfileImage = async (req, res) => {
  try {
    // multer puts the file in req.file (since we’ll use single upload)
    if (!req.file) {
      return res.status(400).json({ error: "No image file provided" });
    }

    // upload to cloudinary
    const uploadResult = await cloudinary.v2.uploader.upload(req.file.path, {
      folder: "profile_pictures",
    });

    // update user in DB (userId from session)
    const userId = req.session.user.id;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    await conn.query("UPDATE users SET profile_picture = $1 WHERE id = $2", [
      uploadResult.secure_url,
      userId,
    ]);

    res.json({
      message: "Profile picture updated successfully",
      profile_picture: uploadResult.secure_url,
    });
  } catch (err) {
    console.error("Profile image update error:", err.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const makeAdmin = async (req, res) => {
  try {
    const { userId } = req.body; // expect { userId: 5 }

    if (!userId) {
      return res.status(400).json({ error: "User ID is required" });
    }

    // Update role in DB
    const result = await conn.query(
      "UPDATE users SET role = $1 WHERE id = $2 RETURNING id, username, email, role",
      ["admin", userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "User not found" });
    }

    res.json({
      message: "User promoted to admin successfully",
      user: result.rows[0],
    });
  } catch (error) {
    console.error("Error making admin:", error.message);
    res.status(500).json({ error: "Server error while updating role" });
  }
};

export const getHighScore = async (req, res) => {
  try {
    // Ensure user is logged in
    if (!req.session.user) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const userId = req.session.user.id; // Assuming you store user info in session

    const result = await conn.query(
      `SELECT high_score FROM users WHERE id = $1`,
      [userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "User not found" });
    }

    res.json({
      userId,
      highScore: result.rows[0].high_score,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch high score" });
  }
};
