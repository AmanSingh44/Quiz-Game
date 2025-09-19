import express from "express";

import {
  login,
  logout,
  register,
  verifyEmail,
  forgetPassword,
  resetPassword,
  changeName,
  changeProfileImage,
  makeAdmin,
  getHighScore,
} from "../controllers/user-controller.js";
import { uploadImage } from "../middlewares/multer.js";
import { isAuth, isVerified } from "../middlewares/auth.js";

import { userValidation, loginValidation } from "../middlewares/validate.js";

const router = express.Router();

router.post("/register", userValidation, register);
router.post("/login", loginValidation, login);
router.post("/logout", logout);
router.post("/verify-email", verifyEmail);
router.post("/forgot-password", forgetPassword);
router.post("/reset-password", resetPassword);
router.post("/change-name", isAuth, changeName);
router.post(
  "/change-profile-image",
  isAuth,
  uploadImage.single("profile"),
  changeProfileImage
);
router.post("/make-admin", makeAdmin);
router.get("/is-auth", isAuth, (req, res) => {
  // user is stored in session
  const user = req.session.user;

  res.json({
    user: {
      id: user.id,
      name: user.username,
      email: user.email,
      role: user.role,
      isVerified: user.isVerified,
    },
  });
});

router.get("/high-score", isAuth, getHighScore);

export default router;
